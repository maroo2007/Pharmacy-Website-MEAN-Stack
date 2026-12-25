// One small interface over two databases: Supabase (PostgreSQL) when DATABASE_URL is set,
// and an embedded PostgreSQL for local work and tests when it is not.
//   db.query(sql, params) -> rows      db.tx(async (q) => ...) runs in one transaction
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const migrationsDir = fileURLToPath(new URL('../../supabase/migrations/', import.meta.url));

export async function connectDb({ DATABASE_URL: url, DATABASE_CA_FILE: caFile, DB_POOL: max }) {
  return url ? connectPg(url, caFile, max) : connectLocal(fileURLToPath(new URL('../.data', import.meta.url)));
}

async function connectPg(connectionString, caFile, max) {
  const { default: pg } = await import('pg');
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString);
  // Supabase signs its certificate with its own CA. Without that CA file the connection is
  // encrypted, but the server's identity is not checked.
  const ssl = caFile ? { ca: readFileSync(caFile, 'utf8') } : { rejectUnauthorized: false };
  const pool = new pg.Pool({ connectionString, max, ssl: local ? false : ssl });
  pool.on('error', (err) => console.error('Idle database connection failed:', err.message));
  return {
    query: async (sql, params) => (await pool.query(sql, params)).rows,
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const result = await fn(async (sql, params) => (await client.query(sql, params)).rows);
        await client.query('commit');
        return result;
      } catch (err) {
        await client.query('rollback').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

/** dir = undefined keeps everything in memory. */
export async function connectLocal(dir) {
  const { PGlite } = await import('@electric-sql/pglite');
  if (dir) mkdirSync(dir, { recursive: true });
  const lite = await PGlite.create(dir);
  const [{ ready }] = (await lite.query("select to_regclass('public.users') is not null as ready")).rows;
  if (!ready) {
    for (const file of readdirSync(migrationsDir).sort()) await lite.exec(readFileSync(migrationsDir + file, 'utf8'));
  }
  return {
    query: async (sql, params) => (await lite.query(sql, params)).rows,
    tx: (fn) => lite.transaction((t) => fn(async (sql, params) => (await t.query(sql, params)).rows)),
    close: () => lite.close(),
  };
}
