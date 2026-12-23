import { db } from '$lib/server/db';
import { meditationSessions, profiles } from '$lib/server/schema';
import { and, desc, eq, gt, isNotNull, sql } from 'drizzle-orm';
import { redirect, fail } from '@sveltejs/kit';

export async function load({ locals, url }) {
    if (!locals.user) {
        throw redirect(302, '/login');
    }

    const PAGE_SIZE = 40;
    const page = Math.max(0, Number(url.searchParams.get('page') || 0) || 0);

    const filter = and(
        eq(meditationSessions.userId, locals.user.id),
        gt(meditationSessions.durationMinutes, 0),
        isNotNull(meditationSessions.completedAt)
    );

    const [sessions, totalRows] = await Promise.all([
        db
            .select({
                id: meditationSessions.id,
                durationMinutes: meditationSessions.durationMinutes,
                notes: meditationSessions.notes,
                completedAt: meditationSessions.completedAt,
            })
            .from(meditationSessions)
            .where(filter)
            .orderBy(desc(meditationSessions.completedAt), desc(meditationSessions.id))
            .limit(PAGE_SIZE)
            .offset(page * PAGE_SIZE),
        db
            .select({ count: sql<number>`COUNT(*)` })
            .from(meditationSessions)
            .where(filter),
    ]);

    const totalSessions = Number(totalRows[0]?.count ?? 0);
    return {
        sessions,
        totalSessions,
        page,
        pageSize: PAGE_SIZE,
        hasMore: (page + 1) * PAGE_SIZE < totalSessions,
    };
}

export const actions = {
    delete: async ({ request, locals }) => {
        if (!locals.user) return fail(401, { error: 'Unauthorized' });
        const form = await request.formData();
        const id = Number(form.get('id'));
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
