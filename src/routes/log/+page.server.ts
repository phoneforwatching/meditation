import { env } from '$env/dynamic/private';
import { db } from '$lib/server/db';
import { meditationSessions, profiles } from '$lib/server/schema';
import { redirect, fail } from '@sveltejs/kit';
import { notifyYaMeditationLogged } from '$lib/server/telegram';
import { eq, sql, and, gt, isNotNull } from 'drizzle-orm';
import { evaluateAchievements } from '$lib/achievements';
import { getTreeStage } from '$lib/tree';
import { formatDateKey, currentStreak } from '$lib/server/streak';

function detectMilestones(
    before: { totalMinutes: number; totalSessions: number; streak: number },
    after: { totalMinutes: number; totalSessions: number; streak: number }
) {
    const beforeStage = getTreeStage(before.totalMinutes);
    const afterStage = getTreeStage(after.totalMinutes);
    const leveledUp = afterStage.id !== beforeStage.id;

    const beforeBadges = new Set(
        evaluateAchievements(before).filter((a) => a.achieved).map((a) => a.id)
    );
    const unlockedIds = evaluateAchievements(after)
        .filter((a) => a.achieved && !beforeBadges.has(a.id))
        .map((a) => a.id);

    return {
        leveledUp,
        beforeStageId: beforeStage.id,
        afterStageId: afterStage.id,
        afterStageSymbol: afterStage.symbol,
        unlockedIds,
    };
}

function normalizeDay(value: string | Date) {
    if (value instanceof Date) return formatDateKey(value);
    return value;
}

export const actions = {
    default: async ({ request, locals }) => {
        if (!locals.user) throw redirect(302, '/login');

        const data = await request.formData();
        const duration = Math.round(Number(data.get('duration')));
        const type = String(data.get('type') || 'Breath').trim() || 'Breath';
        const notes = String(data.get('notes') || '').trim();

        if (!Number.isFinite(duration) || duration <= 0 || duration > 600) {
            return fail(400, { error: 'กรุณาระบุจำนวนนาทีระหว่าง 1 ถึง 600' });
        }

        const completedFilter = and(
            eq(meditationSessions.userId, locals.user.id),
            gt(meditationSessions.durationMinutes, 0),
            isNotNull(meditationSessions.completedAt)
        );

        const [beforeAggRows, beforeDayRows] = await Promise.all([
            db
                .select({
                    totalMinutes: sql<number>`COALESCE(SUM(${meditationSessions.durationMinutes}), 0)`,
                    totalSessions: sql<number>`COUNT(*)`,
                })
                .from(meditationSessions)
                .where(completedFilter),
            db
                .select({ day: sql<string>`to_char((${meditationSessions.completedAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD')` })
                .from(meditationSessions)
                .where(completedFilter)
                .groupBy(sql`to_char((${meditationSessions.completedAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD')`),
        ]);

        const beforeStats = {
            totalMinutes: Number(beforeAggRows[0]?.totalMinutes ?? 0),
            totalSessions: Number(beforeAggRows[0]?.totalSessions ?? 0),
            streak: currentStreak(beforeDayRows.map((row) => normalizeDay(row.day)).filter(Boolean)),
        };

        await db.insert(meditationSessions).values({
            userId: locals.user.id,
            durationMinutes: duration,
            sessionType: type,
            moodRating: null,
            notes: notes || null,
            tags: null,
        });

        const [updated] = await db
            .update(profiles)
            .set({ totalMinutes: sql`COALESCE(${profiles.totalMinutes}, 0) + ${duration}` })
            .where(eq(profiles.userId, locals.user.id))
            .returning({ dailyGoalMinutes: profiles.dailyGoalMinutes });

        const dailyGoalMinutes = updated?.dailyGoalMinutes ?? 10;

        const [afterAggRows, afterDayRows, todayRows] = await Promise.all([
            db
                .select({ totalSessions: sql<number>`COUNT(*)` })
                .from(meditationSessions)
                .where(completedFilter),
            db
                .select({ day: sql<string>`to_char((${meditationSessions.completedAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD')` })
                .from(meditationSessions)
                .where(completedFilter)
                .groupBy(sql`to_char((${meditationSessions.completedAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD')`),
            db
                .select({
                    todayMinutes: sql<number>`COALESCE(SUM(${meditationSessions.durationMinutes}), 0)`,
                })
                .from(meditationSessions)
                .where(
                    and(
                        completedFilter,
                        sql`to_char((${meditationSessions.completedAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD') = to_char(NOW() AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD')`
                    )
                ),
        ]);

        const todayMinutes = Number(todayRows[0]?.todayMinutes ?? duration);
        const afterStats = {
            totalMinutes: beforeStats.totalMinutes + duration,
            totalSessions: Number(afterAggRows[0]?.totalSessions ?? beforeStats.totalSessions + 1),
            streak: currentStreak(afterDayRows.map((row) => normalizeDay(row.day)).filter(Boolean)),
        };

        const { leveledUp, beforeStageId, afterStageId, afterStageSymbol, unlockedIds } =
            detectMilestones(beforeStats, afterStats);

        const yaUserId = Number(env.HERMES_DEFAULT_USER_ID || '20');
        if (locals.user.id === yaUserId) {
            void notifyYaMeditationLogged({
                durationMinutes: duration,
                todayMinutes,
                streakDays: afterStats.streak,
                dailyGoalMinutes,
            });
        }

        const redirectParams = new URLSearchParams({
            logged: '1',
            minutes: String(duration),
        });
        if (leveledUp) {
            redirectParams.set('leveledUp', '1');
            redirectParams.set('fromStage', beforeStageId);
            redirectParams.set('toStage', afterStageId);
            redirectParams.set('toSymbol', afterStageSymbol);
        }
        if (unlockedIds.length > 0) {
            redirectParams.set('unlocked', unlockedIds.join(','));
        }
        throw redirect(303, `/?${redirectParams.toString()}`);
    },
};
