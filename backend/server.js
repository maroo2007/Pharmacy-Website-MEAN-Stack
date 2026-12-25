import 'dotenv/config';
import { addCatalogue } from './catalogue.js';
import { createApp } from './src/app.js';
import { loadConfig } from './src/config.js';
import { connectDb } from './src/db.js';
import { createStorage } from './src/lib/storage.js';

const config = loadConfig();
const db = await connectDb(config);
// The local database always has the sample products. On Supabase the seeder adds them.
if (!config.DATABASE_URL) await addCatalogue(db);
const storage = await createStorage(config);

const server = createApp({ db, storage, config }).listen(config.PORT, (err) => {
  if (err) throw err;
  const where = config.DATABASE_URL ? 'Supabase' : 'local';
  console.log(`Mend API on http://localhost:${config.PORT}/api (${where} database)`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () =>
    server.close(async () => {
      await db.close();
      process.exit(0);
    }),
  );
}
