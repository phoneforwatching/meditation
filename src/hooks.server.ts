import { verifyToken } from '$lib/server/auth';
import { db } from '$lib/server/db';
import { users, profiles } from '$lib/server/schema';
import { eq } from 'drizzle-orm';
import type { Handle } from '@sveltejs/kit';

const SKIP_AUTH_PATHS = [
    '/favicon.ico',
    '/_app',
    '/manifest.json',
    '/robots.txt',
    '/healthz',
    '/images/',
    '/music/',
    '/bell.mp3',
    '/uploads/',
    '/api/hermes/',
    '/api/auth/sso',
];

export const handle: Handle = async ({ event, resolve }) => {
    if (SKIP_AUTH_PATHS.some((p) => event.url.pathname.startsWith(p))) {
        return resolve(event);
    }

    const token = event.cookies.get('session');
    if (token) {
        const payload = verifyToken(token);
        if (payload) {
            try {
                const [result] = await db
                    .select({ user: users, profile: profiles })
                    .from(users)
                    .leftJoin(profiles, eq(users.id, profiles.userId))
                    .where(eq(users.id, payload.userId));

                if (result) {
                    event.locals.user = {
                        id: result.user.id,
                        email: result.user.email,
                        displayName: result.profile?.displayName || null,
                        avatarUrl: result.profile?.avatarUrl || null,
                        role: (result.user.role ?? 'user') as 'user' | 'admin',
                    };
                } else {
                    event.locals.user = null;
                }
            } catch (e) {
                console.error(`[${event.url.pathname}] Auth error:`, e);
                event.locals.user = null;
            }
        } else {
            event.locals.user = null;
        }
    } else {
        event.locals.user = null;
    }

    return resolve(event);
};
