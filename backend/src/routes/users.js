import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { conflict, notFound } from '../lib/errors.js';
import { toUser } from '../lib/shapes.js';
import { fields, like, parse, uuidParam } from '../middleware/validate.js';

const PAGE_SIZE = 20;
const role = z.enum(['customer', 'staff', 'admin'], 'Choose a role');
const listSchema = z.object({ q: z.string().trim().max(100).optional(), role: role.optional(), page: fields.page });
const createSchema = z.object({
  name: fields.line('a name'),
  email: fields.email,
  phone: fields.phone,
  password: fields.password,
  role,
});

export function userRoutes({ db, storage, sessions, auth, config }) {
  const router = Router();
  const dto = toUser(storage);
  router.use(auth.requireRole('admin'));

  router.get('/', async (req, res) => {
    const input = parse(listSchema, req.query);
    const where = ['true'];
    const params = [];
    if (input.role) where.push(`role = $${params.push(input.role)}`);
    if (input.q) {
      const n = params.push(like(input.q));
      where.push(`(name ilike $${n} or email ilike $${n})`);
    }
    const filter = `where ${where.join(' and ')}`;
    const [{ total }] = await db.query(`select count(*)::int as total from users ${filter}`, params);
    const rows = await db.query(
      `select * from users ${filter} order by created_at desc, id
        limit ${PAGE_SIZE} offset ${(input.page - 1) * PAGE_SIZE}`,
      params,
    );
    res.json({ items: await Promise.all(rows.map(dto)), total, page: input.page, pageSize: PAGE_SIZE });
  });

  router.post('/', async (req, res) => {
    const u = parse(createSchema, req.body);
    const [user] = await db.query(
      `insert into users (name, email, phone, password_hash, role) values ($1, $2, $3, $4, $5)
       on conflict (email) do nothing returning *`,
      [u.name, u.email, u.phone, await bcrypt.hash(u.password, config.BCRYPT_COST), u.role],
    );
    if (!user) throw conflict('An account with this email already exists', 'EMAIL_TAKEN');
    res.status(201).json({ user: await dto(user) });
  });

  // Both changes log the person out everywhere. Admins cannot change themselves, so one always remains.
  async function change(req, res, column, value) {
    const id = uuidParam(req);
    if (id === req.user.id) throw conflict("You can't change your own role or status", 'SELF_CHANGE');
    const user = await db.tx(async (q) => {
      const [row] = await q(`update users set ${column} = $2 where id = $1 returning *`, [id, value]);
      if (!row) throw notFound('User not found');
      await sessions.endAll(id, q);
      return row;
    });
    res.json({ user: await dto(user) });
  }

  router.patch('/:id/role', async (req, res) => {
    await change(req, res, 'role', parse(z.object({ role }), req.body).role);
  });

  router.patch('/:id/status', async (req, res) => {
    await change(req, res, 'is_active', parse(z.object({ isActive: z.boolean('Choose a status') }), req.body).isActive);
  });

  return router;
}
