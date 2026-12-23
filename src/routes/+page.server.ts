import { evaluateAchievements } from '$lib/achievements';
import { TREE_STAGES } from '$lib/tree';
import { db } from '$lib/server/db';
import { meditationSessions, profiles } from '$lib/server/schema';
import { eq, asc, desc, and, sql, gt, gte, isNotNull } from 'drizzle-orm';
import { redirect, fail } from '@sveltejs/kit';
import { formatDateKey, currentStreak } from '$lib/server/streak';

const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
function toBangkokDateKey(date: Date): string {
    return new Date(date.getTime() + BANGKOK_OFFSET_MS).toISOString().slice(0, 10);
}

export async function load({ locals }) {
    if (!locals.user) {
        throw redirect(302, '/login');
    }

    const userId = locals.user.id;
    const completedSessionFilter = and(
        eq(meditationSessions.userId, userId),
        gt(meditationSessions.durationMinutes, 0),
        isNotNull(meditationSessions.completedAt)
    );

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [
        totals,
        dailyRows,
        typeRows,
        recentSessions,
        profileRows,
        weeklyMoodRows,
        chronologicalSessions
    ] = await Promise.all([
        db.select({
            totalMinutes: sql<number>`COALESCE(SUM(${meditationSessions.durationMinutes}), 0)`,
            totalSessions: sql<number>`COUNT(*)`,
        })
            .from(meditationSessions)
            .where(completedSessionFilter),
        db.select({
            day: sql<string>`DATE(${meditationSessions.completedAt})`,
            minutes: sql<number>`COALESCE(SUM(${meditationSessions.durationMinutes}), 0)`
        })
            .from(meditationSessions)
            .where(completedSessionFilter)
            .groupBy(sql`DATE(${meditationSessions.completedAt})`)
            .orderBy(sql`DATE(${meditationSessions.completedAt}) DESC`),
        db.select({
            sessionType: meditationSessions.sessionType,
            count: sql<number>`COUNT(*)`,
        })
            .from(meditationSessions)
            .where(completedSessionFilter)
            .groupBy(meditationSessions.sessionType),
        db.select()
            .from(meditationSessions)
            .where(completedSessionFilter)
            .orderBy(desc(meditationSessions.completedAt))
            .limit(5),
        db.select({
            dailyGoalMinutes: profiles.dailyGoalMinutes
        })
            .from(profiles)
            .where(eq(profiles.userId, userId))
            .limit(1),
        db.select({
            avgMood: sql<number>`ROUND(AVG(${meditationSessions.moodRating})::numeric, 1)`,
        })
            .from(meditationSessions)
            .where(and(
                completedSessionFilter,
                gte(meditationSessions.completedAt, sevenDaysAgo),
                isNotNull(meditationSessions.moodRating)
            )),
        db.select({
            durationMinutes: meditationSessions.durationMinutes,
            completedAt: meditationSessions.completedAt,
        })
            .from(meditationSessions)
            .where(completedSessionFilter)
            .orderBy(asc(meditationSessions.completedAt), asc(meditationSessions.id))
    ]);

    // Determine the exact Bangkok date each tree rank threshold was first crossed.
    const rankUnlockedAt: Record<string, string> = {};
    let runningMinutes = 0;
    let stageCursor = 0;
    for (const row of chronologicalSessions) {
        if (!row.completedAt) continue;
        runningMinutes += Number(row.durationMinutes ?? 0);
        const dateKey = toBangkokDateKey(row.completedAt);
        while (
            stageCursor < TREE_STAGES.length &&
            runningMinutes >= TREE_STAGES[stageCursor].minMinutes
        ) {
            rankUnlockedAt[TREE_STAGES[stageCursor].id] = dateKey;
            stageCursor++;
        }
        if (stageCursor >= TREE_STAGES.length) break;
    }

    const normalizeDay = (value: string | Date) => {
        if (typeof value === 'string') return value;
        return formatDateKey(value);
    };

    const totalMinutes = Number(totals[0]?.totalMinutes ?? 0);
    const totalSessions = Number(totals[0]?.totalSessions ?? 0);
    const dailyGoalMinutes = Math.max(1, Number(profileRows[0]?.dailyGoalMinutes ?? 10));

    const sessionDates = new Set(dailyRows.map(row => normalizeDay(row.day)));
    const streak = currentStreak(sessionDates);

    // Group by type
    const typeDistribution: Record<string, number> = {};
    typeRows.forEach(row => {
        if (!row.sessionType) return;
        typeDistribution[row.sessionType] = Number(row.count ?? 0);
    });

    // Group by day for all history
    const dailyMinutes: Record<string, number> = {};
    dailyRows.forEach(row => {
        const dayKey = normalizeDay(row.day);
        if (!dayKey) return;
        dailyMinutes[dayKey] = Number(row.minutes ?? 0);
    });

    return {
        user: locals.user,
        totalMinutes,
        totalSessions,
        streak,
        dailyGoalMinutes,
        recentSessions,
        typeDistribution,
        dailyMinutes,
        achievements: evaluateAchievements({
            totalMinutes,
            totalSessions,
            streak
        }),
        rankUnlockedAt,
        weeklyAvgMood: Number(weeklyMoodRows[0]?.avgMood ?? 0),
    };
}

export const actions = {
    delete: async ({ request, locals }) => {
        if (!locals.user) return fail(401, { error: 'Unauthorized' });

        const data = await request.formData();
        const id = Number(data.get('id'));

        if (!id) return fail(400, { error: 'Missing ID' });

        // Delete only the specific session that belongs to this user and keep totalMinutes in sync
        const [deleted] = await db.delete(meditationSessions)
            .where(
                and(
                    eq(meditationSessions.id, id),
                    eq(meditationSessions.userId, locals.user.id)
                )
            )
            .returning({ durationMinutes: meditationSessions.durationMinutes });

        if (deleted?.durationMinutes) {
            await db.update(profiles)
                .set({
                    totalMinutes: sql`GREATEST(0, COALESCE(${profiles.totalMinutes}, 0) - ${deleted.durationMinutes})`
                })
                .where(eq(profiles.userId, locals.user.id));
        }

        return { success: true };
    }
};
