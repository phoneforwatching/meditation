import { env } from '$env/dynamic/private';
import { db } from '$lib/server/db';
import { meditationSessions, profiles } from '$lib/server/schema';
import { redirect, fail } from '@sveltejs/kit';
import { broadcastNotification } from '$lib/server/notifications';
import { notifyYaMeditationLogged } from '$lib/server/telegram';
import { eq, sql, and, gt, isNotNull } from 'drizzle-orm';
import { evaluateAchievements } from '$lib/achievements';
import { getTreeStage } from '$lib/tree';
import { formatDateKey, currentStreak } from '$lib/server/streak';

// Milestone detection: compares tree stage + achievement set before vs after
// this log entry. Only the non-empty results are forwarded to the client so
// the dashboard can run a celebration sequence. All resolvers are pure
// functions over stats we already compute — no schema change needed.
function detectMilestones(before: { totalMinutes: number; totalSessions: number; streak: number; }, after: { totalMinutes: number; totalSessions: number; streak: number; }) {
    const beforeStage = getTreeStage(before.totalMinutes);
    const afterStage = getTreeStage(after.totalMinutes);
    const leveledUp = afterStage.id !== beforeStage.id;

    const beforeBadges = new Set(
        evaluateAchievements(before).filter((a) => a.achieved).map((a) => a.id)
    );
    const unlockedIds = evaluateAchievements(after)
        .filter((a) => a.achieved && !beforeBadges.has(a.id))
        .map((a) => a.id);

    return { leveledUp, beforeStageId: beforeStage.id, afterStageId: afterStage.id, afterStageSymbol: afterStage.symbol, unlockedIds };
}

function normalizeDay(value: string | Date) {
    if (value instanceof Date) return formatDateKey(value);
    return value;
}

export const actions = {
    default: async ({ request, locals }) => {
        if (!locals.user) throw redirect(302, '/login');

        const data = await request.formData();
        const duration = Number(data.get('duration'));
        const type = String(data.get('type'));
        const mood = Number(data.get('mood')) || null;
        const notes = String(data.get('notes') || '');
        const tags = String(data.get('tags') || '');

        if (!duration || duration <= 0) {
            return fail(400, { error: 'Duration must be positive' });
        }

        // Snapshot the user's "before" stats so we can diff tree stage + badges
        // against the post-insert state. Reading once here is cheap and makes
        // milestone detection exact (no subtraction heuristics).
        const completedFilter = and(
            eq(meditationSessions.userId, locals.user.id),
            gt(meditationSessions.durationMinutes, 0),
            isNotNull(meditationSessions.completedAt)
        );
        const [beforeAggRows, beforeDayRows] = await Promise.all([
            db.select({
                totalMinutes: sql<number>`COALESCE(SUM(${meditationSessions.durationMinutes}), 0)`,
                totalSessions: sql<number>`COUNT(*)`,
            })
                .from(meditationSessions)
                .where(completedFilter),
            db.select({
                day: sql<string | Date>`DATE(${meditationSessions.completedAt})`
            })
                .from(meditationSessions)
                .where(completedFilter)
                .groupBy(sql`DATE(${meditationSessions.completedAt})`)
        ]);
        const [beforeAgg] = beforeAggRows;

        const beforeStats = {
            totalMinutes: Number(beforeAgg?.totalMinutes ?? 0),
            totalSessions: Number(beforeAgg?.totalSessions ?? 0),
            streak: currentStreak(beforeDayRows.map((row) => normalizeDay(row.day)).filter(Boolean))
        };

        await db.insert(meditationSessions).values({
            userId: locals.user.id,
            durationMinutes: duration,
            sessionType: type,
            moodRating: mood,
            notes,
            tags: tags || null,
        });

        // Atomically increment total minutes (avoids a read-modify-write race
        // when sessions are logged concurrently) and read the display name in
        // the same statement.
        const [updated] = await db.update(profiles)
            .set({ totalMinutes: sql`${profiles.totalMinutes} + ${duration}` })
            .where(eq(profiles.userId, locals.user.id))
            .returning({
                displayName: profiles.displayName,
                dailyGoalMinutes: profiles.dailyGoalMinutes,
            });

        const userName = updated?.displayName || 'Someone';
        const dailyGoalMinutes = updated?.dailyGoalMinutes ?? 10;

        // Re-aggregate after the insert to get exact post-log streak + session
        // count. This is the same shape as the dashboard's load(), so the
        // celebration can't disagree with what the dashboard renders.
        const [afterAggRows, afterDayRows, todayRows] = await Promise.all([
            db.select({
                totalSessions: sql<number>`COUNT(*)`,
            })
                .from(meditationSessions)
                .where(completedFilter),
            db.select({
                day: sql<string | Date>`DATE(${meditationSessions.completedAt})`
            })
                .from(meditationSessions)
                .where(completedFilter)
                .groupBy(sql`DATE(${meditationSessions.completedAt})`),
            db.select({
                todayMinutes: sql<number>`COALESCE(SUM(${meditationSessions.durationMinutes}), 0)`
            })
                .from(meditationSessions)
                .where(and(
                    completedFilter,
                    sql`DATE(${meditationSessions.completedAt}) = CURRENT_DATE`
                ))
        ]);
        const [afterAgg] = afterAggRows;
        const todayMinutes = Number(todayRows[0]?.todayMinutes ?? duration);

        const afterStats = {
            totalMinutes: beforeStats.totalMinutes + duration,
            totalSessions: Number(afterAgg?.totalSessions ?? beforeStats.totalSessions + 1),
            streak: currentStreak(afterDayRows.map((row) => normalizeDay(row.day)).filter(Boolean))
        };

        const { leveledUp, beforeStageId, afterStageId, afterStageSymbol, unlockedIds } =
            detectMilestones(beforeStats, afterStats);

        // Fire-and-forget: don't block the redirect on a fan-out write.
        void broadcastNotification(
            locals.user.id,
            'activity',
            'Meditation Complete',
            `${userName} completed a ${duration} min meditation!`,
            '/'
        ).catch((e) => console.error('broadcastNotification failed:', e));

        // Fire-and-forget Telegram confirmation for Ya when logging via web app.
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
            minutes: String(duration)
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
    }
};
