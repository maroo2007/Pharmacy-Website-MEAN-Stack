import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { notFound } from './lib/errors.js';
import { createSessions } from './lib/sessions.js';
import { uploadsDir } from './lib/storage.js';
import { createAuth } from './middleware/auth.js';
import { errorHandler } from './middleware/errors.js';
import { createLimits } from './middleware/limits.js';
import { adminRoutes } from './routes/admin.js';
import { applicationRoutes } from './routes/applications.js';
import { authRoutes } from './routes/auth.js';
import { cartRoutes } from './routes/cart.js';
import { orderRoutes } from './routes/orders.js';
import { productRoutes } from './routes/products.js';
import { userRoutes } from './routes/users.js';

export function createApp({ db, storage, config }) {
  const sessions = createSessions({ db, config });
  const ctx = { db, storage, config, sessions, auth: createAuth({ db, sessions }), limits: createLimits() };

  const app = express();
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }), cookieParser());

  const api = express.Router();
  api.get('/health', async (_req, res) => {
    await db.query('select 1');
    res.json({ ok: true });
  });
  api.use('/auth', authRoutes(ctx));
  api.use('/products', productRoutes(ctx));
  api.use('/cart', cartRoutes(ctx));
  api.use('/orders', orderRoutes(ctx));
  api.use('/applications', applicationRoutes(ctx));
  api.use('/users', userRoutes(ctx));
  api.use('/admin', adminRoutes(ctx));
  if (storage.local) api.use('/uploads', express.static(uploadsDir));
  api.use(() => {
    throw notFound();
  });

  app.use('/api', api);
  app.use(errorHandler);
  return app;
}
