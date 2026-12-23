import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '$env/dynamic/private';

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year

// Brute-force guard matching ya-dashboard (short family password).
const MAX_FAILS_PER_IP = 8;
const MAX_FAILS_GLOBAL = 40;
const FAIL_WINDOW_MS = 15 * 60 * 1000;
const failsByIp = new Map<string, number[]>();
const failsGlobal: number[] = [];

function pruneFails(list: number[], now: number): void {
    while (list.length > 0 && now - list[0] > FAIL_WINDOW_MS) {
        list.shift();
    }
}

export function isLoginBlocked(ip: string): boolean {
    const now = Date.now();
    pruneFails(failsGlobal, now);
    const list = failsByIp.get(ip);
    if (list) pruneFails(list, now);
    return (list?.length ?? 0) >= MAX_FAILS_PER_IP || failsGlobal.length >= MAX_FAILS_GLOBAL;
}

export function recordLoginFailure(ip: string): void {
    const now = Date.now();
    let list = failsByIp.get(ip);
    if (!list) {
        list = [];
        failsByIp.set(ip, list);
    }
    list.push(now);
    failsGlobal.push(now);
}

/**
 * Verifies a password against the shared Ya dashboard PBKDF2-SHA256 hash
 * format: "pbkdf2_sha256:<iterations>:<salt_hex>:<hash_hex>".
 */
export function verifyYaPassword(candidate: string): boolean {
    const rawHash = env.YA_PASSWORD_HASH;
    if (!rawHash || !candidate) return false;

    const parts = rawHash.split(':');
    if (parts.length !== 4) return false;
    const [algorithm, iterStr, saltHex, hashHex] = parts;
    if (algorithm !== 'pbkdf2_sha256') return false;

    const iterations = Number(iterStr);
    if (!Number.isInteger(iterations) || iterations < 1000) return false;

    const expected = Buffer.from(hashHex, 'hex');
    const derived = crypto.pbkdf2Sync(
        candidate,
        Buffer.from(saltHex, 'hex'),
        iterations,
        expected.length,
        'sha256'
    );
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function getJwtSecret(): string {
    if (!env.JWT_SECRET) {
        throw new Error('JWT_SECRET environment variable must be set');
    }
    return env.JWT_SECRET;
}

export const hashPassword = async (password: string) => {
    return await bcrypt.hash(password, 10);
};

export const comparePassword = async (password: string, hash: string) => {
    return await bcrypt.compare(password, hash);
};

export const createToken = (userId: number) => {
    return jwt.sign({ userId }, getJwtSecret(), { expiresIn: '365d' });
};

export const verifyToken = (token: string) => {
    try {
        return jwt.verify(token, getJwtSecret()) as { userId: number };
    } catch {
        return null;
    }
};

/**
 * Verifies a short-lived HMAC token minted by Ya's dashboard for 1-tap SSO.
 * Format: "<userId>.<expiresUnixSeconds>.<hmacHex>"
 */
export const verifySsoToken = (token: string): number | null => {
    const secret = env.MEDITATION_SSO_SECRET;
    if (!secret || !token) return null;

    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [userIdStr, expiresStr, sigHex] = parts;
    if (!/^\d+$/.test(userIdStr) || !/^\d+$/.test(expiresStr) || !/^[0-9a-f]{64}$/i.test(sigHex)) {
        return null;
    }

    const now = Math.floor(Date.now() / 1000);
    const expires = Number(expiresStr);
    if (expires < now || expires > now + 300) {
        return null;
    }

    const expected = crypto
        .createHmac('sha256', Buffer.from(secret, 'hex'))
        .update(`${userIdStr}.${expiresStr}`)
        .digest();
    const provided = Buffer.from(sigHex, 'hex');
    if (expected.length !== provided.length || !crypto.timingSafeEqual(expected, provided)) {
        return null;
    }

    return Number(userIdStr);
};
