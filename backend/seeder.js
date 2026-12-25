// Creates the first admin and sample products. Safe to run again: it never overwrites anything.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { addCatalogue } from './catalogue.js';
import { loadConfig } from './src/config.js';
import { connectDb } from './src/db.js';
import { createStorage } from './src/lib/storage.js';
import { fields } from './src/middleware/validate.js';

const config = loadConfig();
const env = z.object({ SEED_ADMIN_EMAIL: fields.email, SEED_ADMIN_PASSWORD: fields.password }).safeParse(process.env);
if (!env.success) throw new Error(`Check backend/.env\n${z.prettifyError(env.error)}`);

const db = await connectDb(config);
await (await createStorage(config)).setup();

async function addUser(name, email, role, password) {
  const rows = await db.query(
    `insert into users (name, email, phone, password_hash, role) values ($1, $2, '+20 100 000 0000', $3, $4)
     on conflict (email) do nothing returning id`,
    [name, email, await bcrypt.hash(password, config.BCRYPT_COST), role],
  );
  console.log(`${role} account: ${rows.length ? 'created' : 'already there'}`);
}

await addUser('Admin', env.data.SEED_ADMIN_EMAIL, 'admin', env.data.SEED_ADMIN_PASSWORD);
if (!config.isProd && process.env.SEED_DEMO_PASSWORD) {
  const password = fields.password.parse(process.env.SEED_DEMO_PASSWORD);
  await addUser('Demo Staff', 'staff@demo.test', 'staff', password);
  await addUser('Demo Customer', 'customer@demo.test', 'customer', password);
}

console.log(`products: ${await addCatalogue(db)} added`);
await db.close();
