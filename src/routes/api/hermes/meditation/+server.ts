import crypto from 'node:crypto';
import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { db } from '$lib/server/db';
import { meditationSessions, profiles, users } from '$lib/server/schema';
import { bestStreak } from '$lib/server/streak';
import { and, desc, eq, gt, isNotNull, sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';

const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function authorizeHermes(request: Request): Response | null {
    const expected = env.HERMES_API_KEY;
    if (!expected) {
        return json({ error: 'HERMES_API_KEY not configured' }, { status: 503 });
    }

    const headerKey =
        request.headers.get('x-hermes-key') ||
        (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');

    const a = Buffer.from(headerKey, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return json({ error: 'Unauthorized' }, { status: 401 });
    }
    return null;
}

function bangkokDateKey(date: Date = new Date()): string {
    return new Date(date.getTime() + BANGKOK_OFFSET_MS).toISOString().slice(0, 10);
}

function addDays(dateKey: string, delta: number): string {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + delta));
    return dt.toISOString().slice(0, 10);
}

function streakFromBangkokKeys(dayKeys: Set<string>, todayBkk: string): number {
    if (dayKeys.size === 0) return 0;
    let cursor = todayBkk;
    if (!dayKeys.has(cursor)) {
        cursor = addDays(cursor, -1);
        if (!dayKeys.has(cursor)) return 0;
    }
    let count = 0;
    while (dayKeys.has(cursor)) {
        count++;
        cursor = addDays(cursor, -1);
    }
    return count;
}

async function buildSummary(userId: number, windowDays: number) {
    const today = bangkokDateKey();
    const startDay = addDays(today, -(windowDays - 1));

    const completedFilter = and(
        eq(meditationSessions.userId, userId),
        gt(meditationSessions.durationMinutes, 0),
        isNotNull(meditationSessions.completedAt)
    );

    const [profileRows, aggRows, dayRows, recentRows] = await Promise.all([
        db
            .select({
                displayName: profiles.displayName,
                dailyGoalMinutes: profiles.dailyGoalMinutes,
                totalMinutes: profiles.totalMinutes,
            })
            .from(profiles)
            .where(eq(profiles.userId, userId)),
        db
            .select({
                totalSessions: sql<number>`COUNT(*)::int`,
                totalMinutes: sql<number>`COALESCE(SUM(${meditationSessions.durationMinutes}), 0)::int`,
            })
            .from(meditationSessions)
            .where(completedFilter),
        db
            .select({
                day: sql<string>`to_char((${meditationSessions.completedAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD')`,
                minutes: sql<number>`COALESCE(SUM(${meditationSessions.durationMinutes}), 0)::int`,
                sessions: sql<number>`COUNT(*)::int`,
            })
            .from(meditationSessions)
            .where(completedFilter)
            .groupBy(
                sql`to_char((${meditationSessions.completedAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD')`
            ),
        db
            .select({
                id: meditationSessions.id,
                durationMinutes: meditationSessions.durationMinutes,
                sessionType: meditationSessions.sessionType,
                moodRating: meditationSessions.moodRating,
                notes: meditationSessions.notes,
                completedAt: meditationSessions.completedAt,
            })
            .from(meditationSessions)
            .where(completedFilter)
            .orderBy(desc(meditationSessions.completedAt), desc(meditationSessions.id))
            .limit(5),
    ]);

    const profile = profileRows[0];
    const agg = aggRows[0];

    const byDay = new Map<string, { minutes: number; sessions: number }>();
    for (const row of dayRows) {
        if (row.day) {
            byDay.set(row.day, {
                minutes: Number(row.minutes ?? 0),
                sessions: Number(row.sessions ?? 0),
            });
        }
    }

    const sortedDays = Array.from(byDay.keys()).sort();
    const daySet = new Set(sortedDays);
    const todayStat = byDay.get(today) ?? { minutes: 0, sessions: 0 };

    const days = [];
    for (let i = 0; i < windowDays; i++) {
        const key = addDays(startDay, i);
        const stat = byDay.get(key) ?? { minutes: 0, sessions: 0 };
        days.push({ date: key, minutes: stat.minutes, sessions: stat.sessions });
    }

    const recent = recentRows.map((row) => ({
        id: row.id,
        duration_minutes: row.durationMinutes,
        session_type: row.sessionType,
        mood_rating: row.moodRating,
        notes: row.notes,
        completed_at: row.completedAt ? row.completedAt.toISOString() : null,
        date_bkk: row.completedAt ? bangkokDateKey(row.completedAt) : null,
    }));

    return {
        user_id: userId,
        display_name: profile?.displayName ?? null,
        daily_goal_minutes: profile?.dailyGoalMinutes ?? 10,
        today,
        today_minutes: todayStat.minutes,
        today_sessions: todayStat.sessions,
        streak_days: streakFromBangkokKeys(daySet, today),
        best_streak_days: bestStreak(sortedDays),
        total_sessions: Number(agg?.totalSessions ?? 0),
        total_minutes: Number(agg?.totalMinutes ?? 0),
        last_session: recent[0] ?? null,
        days,
        recent_sessions: recent,
    };
}

function resolveUserId(raw: string | number | null | undefined): number {
    if (raw !== null && raw !== undefined && String(raw).trim() !== '') {
        const parsed = Number(raw);
        if (Number.isInteger(parsed) && parsed > 0) return parsed;
    }
    return Number(env.HERMES_DEFAULT_USER_ID || '20');
}

export const GET: RequestHandler = async ({ request, url }) => {
    const authErr = authorizeHermes(request);
    if (authErr) return authErr;

    const userId = resolveUserId(url.searchParams.get('user_id'));
    const rawDays = Number(url.searchParams.get('days') || '7');
    const windowDays = Number.isInteger(rawDays) ? Math.min(Math.max(rawDays, 1), 90) : 7;

    try {
        const summary = await buildSummary(userId, windowDays);
        return json(summary);
    } catch (e) {
        console.error('Hermes meditation GET failed:', e);
        return json({ error: 'Database query failed' }, { status: 500 });
    }
};

export const POST: RequestHandler = async ({ request }) => {
    const authErr = authorizeHermes(request);
    if (authErr) return authErr;

    let body: Record<string, unknown>;
    try {
        body = await request.json();
    } catch {
        return json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const userId = resolveUserId(body.user_id as string | number | undefined);
    const duration = Math.round(Number(body.duration_minutes));
    if (!Number.isFinite(duration) || duration <= 0 || duration > 600) {
        return json({ error: 'duration_minutes must be an integer between 1 and 600' }, { status: 400 });
    }

    const sessionType =
        typeof body.session_type === 'string' && body.session_type.trim()
            ? body.session_type.trim().slice(0, 60)
            : 'breathing';

    let moodRating: number | null = null;
    if (body.mood_rating !== undefined && body.mood_rating !== null && body.mood_rating !== '') {
        const parsedMood = Number(body.mood_rating);
        if (!Number.isInteger(parsedMood) || parsedMood < 1 || parsedMood > 5) {
            return json({ error: 'mood_rating must be an integer 1-5' }, { status: 400 });
        }
        moodRating = parsedMood;
    }

    const notes =
        typeof body.notes === 'string' && body.notes.trim()
            ? body.notes.trim().slice(0, 500)
            : null;

    let completedAt = new Date();
    if (typeof body.date === 'string' && body.date.trim()) {
        const dateStr = body.date.trim();
        if (!DATE_RE.test(dateStr)) {
            return json({ error: 'date must be YYYY-MM-DD' }, { status: 400 });
        }
        if (dateStr !== bangkokDateKey(completedAt)) {
            completedAt = new Date(`${dateStr}T12:00:00+07:00`);
        }
    }

    try {
        const [existingUser] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId));
        if (!existingUser) {
            return json({ error: `User ${userId} not found` }, { status: 404 });
        }

        const [created] = await db
            .insert(meditationSessions)
            .values({
                userId,
                durationMinutes: duration,
                sessionType,
                moodRating,
                notes,
                tags: 'hermes',
                createdAt: completedAt,
                completedAt,
            })
            .returning({
                id: meditationSessions.id,
                durationMinutes: meditationSessions.durationMinutes,
                sessionType: meditationSessions.sessionType,
                moodRating: meditationSessions.moodRating,
                notes: meditationSessions.notes,
                completedAt: meditationSessions.completedAt,
            });

        await db
            .update(profiles)
            .set({ totalMinutes: sql`COALESCE(${profiles.totalMinutes}, 0) + ${duration}` })
            .where(eq(profiles.userId, userId));

        const summary = await buildSummary(userId, 7);
        return json({
            ok: true,
            session: {
                id: created.id,
                duration_minutes: created.durationMinutes,
                session_type: created.sessionType,
                mood_rating: created.moodRating,
                notes: created.notes,
                completed_at: created.completedAt ? created.completedAt.toISOString() : null,
                date_bkk: created.completedAt ? bangkokDateKey(created.completedAt) : null,
            },
            summary,
        });
    } catch (e) {
        console.error('Hermes meditation POST failed:', e);
        return json({ error: 'Failed to log meditation session' }, { status: 500 });
    }
};
