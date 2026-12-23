import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { env } from '$env/dynamic/private';

import * as schema from './schema';

// Long-running Node server connected to local PostgreSQL on the VPS.
const pool = new pg.Pool({
    connectionString: env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});

// Log pool errors
pool.on('error', (err) => {
    console.error('Unexpected database pool error:', err);
});

export const db = drizzle(pool, { schema });
