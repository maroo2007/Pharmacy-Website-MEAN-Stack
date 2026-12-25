// The whole API as one Vercel function. vercel.json sends every /api request here.
import { randomBytes } from 'node:crypto';
import { addCatalogue } from '../backend/catalogue.js';
import { createApp } from '../backend/src/app.js';
import { loadConfig } from '../backend/src/config.js';
import { connectDb, connectLocal } from '../backend/src/db.js';
import { createStorage } from '../backend/src/lib/storage.js';

// Without DATABASE_URL the shop runs as a demo: the database lives in memory, so accounts and
// orders disappear when Vercel restarts the function. Its signing key is thrown away with it.
const demo = !process.env.DATABASE_URL;
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

const config = loadConfig({
  TRUST_PROXY: '1',
  DB_POOL: '2',
  ...(host && { CLIENT_URL: `https://${host}` }),
  ...process.env,
  NODE_ENV: 'production',
  ...(demo && { DEMO: '1', JWT_SECRET: randomBytes(32).toString('hex'), SUPABASE_URL: '', SUPABASE_SECRET_KEY: '' }),
});
const db = demo ? await connectLocal() : await connectDb(config);
if (demo) await addCatalogue(db);

export default createApp({ db, storage: await createStorage(config), config });
