import { evaluateAchievements } from '$lib/achievements';
import { TREE_STAGES } from '$lib/tree';
import { db } from '$lib/server/db';
import { meditationSessions } from '$lib/server/schema';
import { eq, asc, and, sql, gt, isNotNull } from 'drizzle-orm';
import { redirect } from '@sveltejs/kit';
import { formatDateKey, currentStreak, bestStreak } from '$lib/server/streak';

const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
function toBangkokDateKey(date: Date): string {
    return new Date(date.getTime() + BANGKOK_OFFSET_MS).toISOString().slice(0, 10);
}

export async function load({ locals }) {
    if (!locals.user) {
        throw redirect(302, '/login');
    }

    const userId = locals.user.id;
    const completedFilter = and(
        eq(meditationSessions.userId, userId),
        gt(meditationSessions.durationMinutes, 0),
        isNotNull(meditationSessions.completedAt)
    );

    const [totals, dailyRows, chronologicalSessions] = await Promise.all([
        db
            .select({
                totalMinutes: sql<number>`COALESCE(SUM(${meditationSessions.durationMinutes}), 0)`,
                totalSessions: sql<number>`COUNT(*)`,
            })
            .from(meditationSessions)
            .where(completedFilter),
        db
            .select({
                day: sql<string>`to_char((${meditationSessions.completedAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD')`,
            })
            .from(meditationSessions)
            .where(completedFilter)
            .groupBy(sql`to_char((${meditationSessions.completedAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD')`)
            .orderBy(sql`to_char((${meditationSessions.completedAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD') ASC`),
        db
            .select({
                durationMinutes: meditationSessions.durationMinutes,
                completedAt: meditationSessions.completedAt,
            })
            .from(meditationSessions)
            .where(completedFilter)
            .orderBy(asc(meditationSessions.completedAt), asc(meditationSessions.id)),
    ]);

    const sortedDays = dailyRows
        .map((r) => (typeof r.day === 'string' ? r.day : formatDateKey(r.day)))
        .filter(Boolean);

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

    const totalMinutes = Number(totals[0]?.totalMinutes ?? 0);
    const totalSessions = Number(totals[0]?.totalSessions ?? 0);
    const streak = currentStreak(sortedDays);
    const maxStreak = bestStreak(sortedDays);

    return {
        totalMinutes,
        totalSessions,
        streak,
        bestStreak: maxStreak,
        rankUnlockedAt,
        achievements: evaluateAchievements({
            totalMinutes,
            totalSessions,
            streak: Math.max(streak, maxStreak),
        }),
    };
}
