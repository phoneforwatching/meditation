import { json } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { db } from '$lib/server/db';
import { users, profiles } from '$lib/server/schema';
import {
    comparePassword,
    createToken,
    isLoginBlocked,
    recordLoginFailure,
    SESSION_MAX_AGE_SECONDS,
    verifyYaPassword,
} from '$lib/server/auth';
import { eq } from 'drizzle-orm';

function clientIp(request: Request, fallback: string): string {
    const forwarded = request.headers.get('x-forwarded-for') || '';
    const last = forwarded.split(',').pop()?.trim();
    return last || fallback || 'unknown';
}

export async function POST({ request, cookies, getClientAddress }) {
    const ip = clientIp(request, getClientAddress());
    if (isLoginBlocked(ip)) {
        return json(
            { error: 'ลองผิดหลายครั้งเกินไป รอ 15 นาทีแล้วลองใหม่นะ' },
            { status: 429 }
        );
    }

    let body: { email?: string; password?: string };
    try {
        body = await request.json();
    } catch {
        return json({ error: 'กรุณากรอกรหัสผ่าน' }, { status: 400 });
    }

    const email = (body.email || '').trim();
    const password = String(body.password || '');

    if (!password) {
        return json({ error: 'กรุณากรอกรหัสผ่าน' }, { status: 400 });
    }

    try {
        // Primary mode: simple single-password login shared with ya.johnsornjeeb.com
        if (!email) {
            if (!verifyYaPassword(password)) {
                recordLoginFailure(ip);
                return json({ error: 'รหัสผ่านไม่ถูกต้อง ลองใหม่อีกครั้งนะ' }, { status: 401 });
            }

            const defaultUserId = Number(env.HERMES_DEFAULT_USER_ID || '20');
            const [result] = await db
                .select({ user: users, profile: profiles })
                .from(users)
                .leftJoin(profiles, eq(users.id, profiles.userId))
                .where(eq(users.id, defaultUserId));

            if (!result?.user) {
                return json({ error: 'ไม่พบบัญชีผู้ใช้' }, { status: 500 });
            }

            const token = createToken(result.user.id);
            cookies.set('session', token, {
                path: '/',
                httpOnly: true,
                sameSite: 'lax',
                secure: !dev,
                maxAge: SESSION_MAX_AGE_SECONDS,
            });

            return json({
                user: {
                    id: result.user.id,
                    email: result.user.email,
                    displayName: result.profile?.displayName || null,
                },
            });
        }

        // Optional fallback: explicit email + password login
        const [result] = await db
            .select({ user: users, profile: profiles })
            .from(users)
            .leftJoin(profiles, eq(users.id, profiles.userId))
            .where(eq(users.email, email));

        if (!result?.user || !result.user.passwordHash) {
            recordLoginFailure(ip);
            return json({ error: 'รหัสผ่านไม่ถูกต้อง ลองใหม่อีกครั้งนะ' }, { status: 401 });
        }

        const valid = await comparePassword(password, result.user.passwordHash);
        if (!valid) {
            recordLoginFailure(ip);
            return json({ error: 'รหัสผ่านไม่ถูกต้อง ลองใหม่อีกครั้งนะ' }, { status: 401 });
        }

        const token = createToken(result.user.id);
        cookies.set('session', token, {
            path: '/',
            httpOnly: true,
            sameSite: 'lax',
            secure: !dev,
            maxAge: SESSION_MAX_AGE_SECONDS,
        });

        return json({
            user: {
                id: result.user.id,
                email: result.user.email,
                displayName: result.profile?.displayName || null,
            },
        });
    } catch (e) {
        console.error(e);
        return json({ error: 'เกิดข้อผิดพลาด ลองใหม่อีกครั้งนะ' }, { status: 500 });
    }
}
