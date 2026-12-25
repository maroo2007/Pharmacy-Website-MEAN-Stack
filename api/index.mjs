// The whole API as one Vercel function. vercel.json sends every /api request here.
import { createHash, randomBytes } from 'node:crypto';
import { addCatalogue } from '../backend/catalogue.js';
import { createApp } from '../backend/src/app.js';
import { loadConfig } from '../backend/src/config.js';
import { connectDb, connectLocal } from '../backend/src/db.js';
import { createStorage } from '../backend/src/lib/storage.js';

// Without DATABASE_URL the shop runs as a demo: every copy of the function has its own database in
// memory, so browsing works but accounts and orders do not last. Its signing key is thrown away too.
const { DATABASE_URL, SUPABASE_SECRET_KEY } = process.env;
const demo = !DATABASE_URL;
// The key that signs logins can be set with JWT_SECRET. If it isn't, it comes from the Supabase secret key.
const derived = SUPABASE_SECRET_KEY && createHash('sha256').update(`mend-jwt:${SUPABASE_SECRET_KEY}`).digest('hex');
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

const config = loadConfig({
  TRUST_PROXY: '1',
  DB_POOL: '2',
  ...(host && { CLIENT_URL: `https://${host}` }),
  ...(derived && { JWT_SECRET: derived }),
  ...process.env,
  NODE_ENV: 'production',
  ...(demo && { DEMO: '1', JWT_SECRET: randomBytes(32).toString('hex'), SUPABASE_URL: '', SUPABASE_SECRET_KEY: '' }),
});
const db = demo ? await connectLocal() : await connectDb(config);
if (demo) await addCatalogue(db);

export default createApp({ db, storage: await createStorage(config), config });
