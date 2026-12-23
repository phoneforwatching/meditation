import { db } from '$lib/server/db';
import { sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
    try {
        await db.execute(sql`SELECT 1`);
        return new Response('ok', {
            status: 200,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
    } catch (e) {
        console.error('Healthcheck DB failure:', e);
        return new Response('db unavailable', { status: 503 });
    }
};
