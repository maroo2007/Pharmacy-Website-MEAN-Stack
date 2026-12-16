// Creates the first admin and sample products. Safe to run again: it never overwrites anything.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { loadConfig } from './src/config.js';
import { connectDb } from './src/db.js';
import { createStorage } from './src/lib/storage.js';
import { fields } from './src/middleware/validate.js';

const products = [
  ['Paracetamol 500 mg', 'Pain Relief', 'Tablets for pain and fever. Pack of 20.', 2.5, 120],
  ['Ibuprofen 400 mg', 'Pain Relief', 'Anti-inflammatory tablets for pain and swelling. Pack of 20.', 3.75, 80],
  ['Vitamin C 1000 mg', 'Vitamins', 'Effervescent tablets with an orange taste. Tube of 20.', 5.9, 60],
  ['Vitamin D3 1000 IU', 'Vitamins', 'Daily softgel capsules. Bottle of 60.', 8.25, 45],
  ['Cetirizine 10 mg', 'Allergy', 'Tablets for hay fever and allergies. Pack of 10.', 4.2, 70],
  ['Saline Nasal Spray', 'Cold and Flu', 'Salt-water spray for a blocked nose. 30 ml.', 4.8, 35],
  ['Honey Throat Lozenges', 'Cold and Flu', 'Lozenges for a sore throat. Pack of 16.', 3.1, 90],
  ['Adhesive Bandages', 'First Aid', 'Assorted sizes for small cuts. Box of 40.', 2.95, 100],
  ['Digital Thermometer', 'Devices', 'Digital thermometer with a low-battery warning.', 7.5, 4],
  ['Gentle Face Cleanser', 'Skin Care', 'Fragrance-free cleanser for dry skin. 200 ml.', 9.4, 0],
];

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

const [{ count }] = await db.query('select count(*)::int as count from products');
if (!count) {
  for (const p of products) {
    await db.query(
      'insert into products (name, category, description, price, count_in_stock) values ($1, $2, $3, $4, $5)',
      p,
    );
  }
}
console.log(count ? `products: ${count} already there` : `products: ${products.length} created`);
await db.close();
