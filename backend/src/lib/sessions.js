// Access token: a 15-minute JWT the browser keeps in memory.
// Refresh token: random, 7 days, in an httpOnly cookie. Only its hash is stored, and each use replaces it.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { unauthorized } from './errors.js';

export const REFRESH_COOKIE = 'pharmaco_refresh';
const ACCESS_SECONDS = 15 * 60;
const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;
const hash = (token) => createHash('sha256').update(token).digest('hex');
const expired = () => unauthorized('Your session has expired, log in again', 'SESSION_EXPIRED');

export function createSessions({ db, config }) {
  const signAccess = (userId) =>
    jwt.sign({}, config.JWT_SECRET, { algorithm: 'HS256', subject: userId, expiresIn: ACCESS_SECONDS });

  async function issue(q, userId, familyId = randomUUID()) {
    const token = randomBytes(32).toString('base64url');
    await q('insert into refresh_tokens (user_id, family_id, token_hash, expires_at) values ($1, $2, $3, $4)', [
      userId, familyId, hash(token), new Date(Date.now() + REFRESH_MS),
    ]);
    return token;
  }

  return {
    readAccess(token) {
      try {
        return jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] }).sub;
      } catch {
        return null;
      }
    },

    async start(userId) {
      await db.query('delete from refresh_tokens where user_id = $1 and expires_at < now()', [userId]);
      return { accessToken: signAccess(userId), refreshToken: await issue(db.query, userId) };
    },

    async refresh(token) {
      const result = await db.tx(async (q) => {
        const [row] = await q(
          `select t.*, u.is_active, t.expires_at < now() as is_expired,
                  t.revoked_at > now() - interval '10 seconds' as just_revoked,
                  exists (select 1 from refresh_tokens f where f.family_id = t.family_id and f.revoked_at is null) as family_alive
             from refresh_tokens t join users u on u.id = t.user_id
            where t.token_hash = $1 for update of t`,
          [hash(token)],
        );
        if (!row || row.is_expired || !row.is_active) return null;
        if (row.revoked_at) {
          // Two tabs refreshing together send the same token twice. Any later reuse means it was stolen.
          if (!(row.replaced && row.just_revoked && row.family_alive)) {
            await q('update refresh_tokens set revoked_at = now() where family_id = $1 and revoked_at is null', [row.family_id]);
            return null;
          }
        } else {
          await q('update refresh_tokens set revoked_at = now(), replaced = true where id = $1', [row.id]);
        }
        return { userId: row.user_id, refreshToken: await issue(q, row.user_id, row.family_id) };
      });
      if (!result) throw expired();
      return { ...result, accessToken: signAccess(result.userId) };
    },

    async end(token) {
      await db.query(
        `update refresh_tokens set revoked_at = now()
          where revoked_at is null and family_id = (select family_id from refresh_tokens where token_hash = $1)`,
        [hash(token)],
      );
    },

    endAll: (userId, q = db.query) =>
      q('update refresh_tokens set revoked_at = now() where user_id = $1 and revoked_at is null', [userId]),

    cookieOptions: { httpOnly: true, secure: config.isProd, sameSite: 'lax', path: '/api/auth', maxAge: REFRESH_MS },
  };
}
