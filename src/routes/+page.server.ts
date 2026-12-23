import { db } from '$lib/server/db';
import { meditationSessions, profiles } from '$lib/server/schema';
import { eq, desc, and, sql, gt, isNotNull } from 'drizzle-orm';
import { redirect, fail } from '@sveltejs/kit';
import { formatDateKey, currentStreak } from '$lib/server/streak';

const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
function bangkokTodayKey(): string {
    return new Date(Date.now() + BANGKOK_OFFSET_MS).toISOString().slice(0, 10);
}

function addDays(dateKey: string, delta: number): string {
    const [y, m, d] = dateKey.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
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

    const [totals, dailyRows, recentSessions, profileRows] = await Promise.all([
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
                minutes: sql<number>`COALESCE(SUM(${meditationSessions.durationMinutes}), 0)`,
            })
            .from(meditationSessions)
            .where(completedFilter)
            .groupBy(sql`to_char((${meditationSessions.completedAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD')`)
            .orderBy(sql`to_char((${meditationSessions.completedAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD') DESC`),
        db
            .select({
                id: meditationSessions.id,
                durationMinutes: meditationSessions.durationMinutes,
                notes: meditationSessions.notes,
                completedAt: meditationSessions.completedAt,
            })
            .from(meditationSessions)
            .where(completedFilter)
            .orderBy(desc(meditationSessions.completedAt), desc(meditationSessions.id))
            .limit(5),
        db
            .select({ dailyGoalMinutes: profiles.dailyGoalMinutes })
            .from(profiles)
            .where(eq(profiles.userId, userId))
            .limit(1),
    ]);

    const normalizeDay = (value: string | Date) =>
        typeof value === 'string' ? value : formatDateKey(value);

    const dailyMinutes: Record<string, number> = {};
    for (const row of dailyRows) {
        const key = normalizeDay(row.day);
        if (key) dailyMinutes[key] = Number(row.minutes ?? 0);
    }

    const todayKey = bangkokTodayKey();
    const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = addDays(todayKey, i - 6);
        return { date, minutes: dailyMinutes[date] || 0 };
    });

    const totalMinutes = Number(totals[0]?.totalMinutes ?? 0);
    const totalSessions = Number(totals[0]?.totalSessions ?? 0);
    const dailyGoalMinutes = Math.max(1, Number(profileRows[0]?.dailyGoalMinutes ?? 10));
    const streak = currentStreak(Object.keys(dailyMinutes));

    return {
        user: locals.user,
        todayKey,
        todayMinutes: dailyMinutes[todayKey] || 0,
        dailyGoalMinutes,
        totalMinutes,
        totalSessions,
        streak,
        last7Days,
        dailyMinutes,
        recentSessions,
    };
}

export const actions = {
    delete: async ({ request, locals }) => {
        if (!locals.user) return fail(401, { error: 'Unauthorized' });

        const data = await request.formData();
        const id = Number(data.get('id'));
        if (!id) return fail(400, { error: 'Missing ID' });

        const [deleted] = await db
            .delete(meditationSessions)
            .where(
                and(
                    eq(meditationSessions.id, id),
                    eq(meditationSessions.userId, locals.user.id)
                )
            )
            .returning({ durationMinutes: meditationSessions.durationMinutes });

        if (deleted?.durationMinutes) {
            await db
                .update(profiles)
                .set({
                    totalMinutes: sql`GREATEST(0, COALESCE(${profiles.totalMinutes}, 0) - ${deleted.durationMinutes})`,
                })
                .where(eq(profiles.userId, locals.user.id));
        }

        return { success: true };
    },
};
