import { z } from 'zod';

const optional = z.string().trim().optional().transform((v) => v || undefined);

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: optional,
    DATABASE_CA_FILE: optional,
    SUPABASE_URL: optional,
    SUPABASE_SECRET_KEY: optional,
    JWT_SECRET: z.string().min(32, 'JWT_SECRET needs at least 32 characters'),
    CLIENT_URL: z.url().default('http://localhost:4200'),
    PORT: z.coerce.number().int().default(3000),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    DB_POOL: z.coerce.number().int().min(1).default(10),
    DEMO: z.literal('1').optional(),
    BCRYPT_COST: z.coerce.number().int().min(4).max(14).default(12),
  })
  .refine((c) => c.NODE_ENV !== 'production' || c.DEMO || (c.DATABASE_URL && c.SUPABASE_URL && c.SUPABASE_SECRET_KEY), {
    message: 'Production needs DATABASE_URL, SUPABASE_URL and SUPABASE_SECRET_KEY',
  });

export function loadConfig(env = process.env) {
  const result = schema.safeParse(env);
  if (!result.success) throw new Error(`Check backend/.env\n${z.prettifyError(result.error)}`);
  const c = result.data;
  return { ...c, CLIENT_URL: c.CLIENT_URL.replace(/\/$/, ''), isProd: c.NODE_ENV === 'production' };
}
