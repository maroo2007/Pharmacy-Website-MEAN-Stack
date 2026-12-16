import { forbidden, unauthorized } from '../lib/errors.js';

export function createAuth({ db, sessions }) {
  /** Loads the user on every request, so a role change or a deactivation works at once. */
  async function authenticate(req, _res, next) {
    const token = req.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
    const userId = token && sessions.readAccess(token);
    if (!userId) throw unauthorized();
    const [user] = await db.query('select * from users where id = $1', [userId]);
    if (!user) throw unauthorized();
    if (!user.is_active) throw unauthorized('This account is deactivated', 'DEACTIVATED');
    req.user = user;
    next();
  }

  const requireRole = (...roles) => [
    authenticate,
    (req, _res, next) => next(roles.includes(req.user.role) ? undefined : forbidden()),
  ];

  return { authenticate, requireRole };
}
