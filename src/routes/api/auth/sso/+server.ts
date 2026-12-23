import { redirect } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { db } from '$lib/server/db';
import { users } from '$lib/server/schema';
import { createToken, SESSION_MAX_AGE_SECONDS, verifySsoToken } from '$lib/server/auth';
import { eq } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, cookies }) => {
    const raw = url.searchParams.get('t') || '';
    const userId = verifySsoToken(raw);
    if (!userId) {
        throw redirect(302, '/login?error=Invalid+or+expired+sign-in+link');
    }

    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId));
    if (!user) {
        throw redirect(302, '/login?error=Account+not+found');
    }

    const sessionToken = createToken(user.id);
    cookies.set('session', sessionToken, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: !dev,
        maxAge: SESSION_MAX_AGE_SECONDS,
    });

    throw redirect(302, '/');
};
