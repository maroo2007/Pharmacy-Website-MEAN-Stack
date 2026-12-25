import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { badRequest, conflict, forbidden, unauthorized } from '../lib/errors.js';
import { REFRESH_COOKIE } from '../lib/sessions.js';
import { toUser } from '../lib/shapes.js';
import { fields, parse, upload } from '../middleware/validate.js';

const signupSchema = z.object({
  name: fields.line('your name'),
  email: fields.email,
  phone: fields.phone,
  password: fields.password,
});
const loginSchema = z.object({
  email: fields.email,
  password: z.string('Enter your password').min(1, 'Enter your password').max(200),
});
const profileSchema = z.object({ name: fields.line('your name').optional(), phone: fields.phone.optional() });
const passwordSchema = z.object({
  currentPassword: z.string('Enter your current password').min(1, 'Enter your current password').max(200),
  newPassword: fields.password,
});

export function authRoutes({ db, storage, sessions, limits, auth, config }) {
  const router = Router();
  const dto = toUser(storage);
  // Compared when the email is unknown, so both kinds of failed login take the same time.
  const dummyHash = bcrypt.hashSync('no-such-account', config.BCRYPT_COST);

  async function open(res, user, status = 200) {
    const { accessToken, refreshToken } = await sessions.start(user.id);
    res.cookie(REFRESH_COOKIE, refreshToken, sessions.cookieOptions);
    res.status(status).json({ accessToken, user: await dto(user) });
  }

  function clearCookie(res) {
    const { maxAge, ...options } = sessions.cookieOptions;
    res.clearCookie(REFRESH_COOKIE, options);
  }

  // These two act on a cookie the browser sends by itself, so they only answer our own site.
  function ownSite(req, _res, next) {
    const origin = req.get('origin');
    const ours = !origin || origin === config.CLIENT_URL || origin === `${req.protocol}://${req.get('host')}`;
    next(!ours ? forbidden('This request came from another site', 'BAD_ORIGIN') : undefined);
  }

  router.post('/signup', limits.signup, upload.single('photo'), async (req, res) => {
    const input = parse(signupSchema, req.body);
    const passwordHash = await bcrypt.hash(input.password, config.BCRYPT_COST);
    const [taken] = await db.query('select 1 from users where email = $1', [input.email]);
    if (taken) throw conflict('An account with this email already exists', 'EMAIL_TAKEN');
    const photo = req.file ? await storage.save('photos', req.file.buffer) : null;
    const [user] = await db.query(
      `insert into users (name, email, phone, password_hash, photo_path, role)
       values ($1, $2, $3, $4, $5, 'customer') on conflict (email) do nothing returning *`,
      [input.name, input.email, input.phone, passwordHash, photo],
    );
    if (!user) throw conflict('An account with this email already exists', 'EMAIL_TAKEN');
    await open(res, user, 201);
  });

  // One login for customers, staff and admins. The role saved on the account decides where Angular goes next.
  router.post('/login', limits.login, async (req, res) => {
    const input = parse(loginSchema, req.body);
    const [user] = await db.query('select * from users where email = $1', [input.email]);
    const ok = await bcrypt.compare(input.password, user?.password_hash ?? dummyHash);
    if (!user || !ok) throw unauthorized('Email or password is incorrect', 'BAD_LOGIN');
    if (!user.is_active) throw forbidden('This account is deactivated', 'DEACTIVATED');
    await open(res, user);
  });

  router.post('/refresh', ownSite, async (req, res) => {
    const token = req.cookies[REFRESH_COOKIE];
    if (!token) throw unauthorized();
    try {
      const session = await sessions.refresh(token);
      const [user] = await db.query('select * from users where id = $1', [session.userId]);
      res.cookie(REFRESH_COOKIE, session.refreshToken, sessions.cookieOptions);
      res.json({ accessToken: session.accessToken, user: await dto(user) });
    } catch (err) {
      if (err.status === 401) clearCookie(res);
      throw err;
    }
  });

  router.post('/logout', ownSite, async (req, res) => {
    const token = req.cookies[REFRESH_COOKIE];
    if (token) await sessions.end(token);
    clearCookie(res);
    res.status(204).end();
  });

  router.get('/me', auth.authenticate, async (req, res) => res.json({ user: await dto(req.user) }));

  router.patch('/me', auth.authenticate, upload.single('photo'), async (req, res) => {
    const input = parse(profileSchema, req.body);
    const photo = req.file ? await storage.save('photos', req.file.buffer) : null;
    const [user] = await db.query(
      `update users set name = coalesce($2, name), phone = coalesce($3, phone), photo_path = coalesce($4, photo_path)
        where id = $1 returning *`,
      [req.user.id, input.name ?? null, input.phone ?? null, photo],
    );
    if (photo) await storage.remove('photos', req.user.photo_path);
    res.json({ user: await dto(user) });
  });

  router.post('/change-password', auth.authenticate, async (req, res) => {
    const input = parse(passwordSchema, req.body);
    if (!(await bcrypt.compare(input.currentPassword, req.user.password_hash))) {
      throw badRequest('Check the highlighted fields', 'VALIDATION', { currentPassword: 'This is not your current password' });
    }
    const passwordHash = await bcrypt.hash(input.newPassword, config.BCRYPT_COST);
    await db.tx(async (q) => {
      await q('update users set password_hash = $2 where id = $1', [req.user.id, passwordHash]);
      await sessions.endAll(req.user.id, q);
    });
    await open(res, req.user);
  });

  return router;
}
