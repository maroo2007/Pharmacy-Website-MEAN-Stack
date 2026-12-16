import multer from 'multer';
import { z } from 'zod';
import { badRequest } from '../lib/errors.js';

/** Returns the checked value. Unknown fields, such as a role sent to signup, are dropped. */
export function parse(schema, value) {
  const result = schema.safeParse(value ?? {});
  if (result.success) return result.data;
  const fields = {};
  for (const issue of result.error.issues) fields[issue.path.join('.') || 'form'] ??= issue.message;
  throw badRequest('Check the highlighted fields', 'VALIDATION', fields);
}

const line = (label, max = 120) => z.string(`Enter ${label}`).trim().min(1, `Enter ${label}`).max(max, 'Too long');

export const fields = {
  line,
  email: z.string('Enter your email').trim().toLowerCase().max(200).pipe(z.email('Enter a valid email')),
  phone: z.string('Enter a phone number').trim().regex(/^\+?[0-9][0-9 -]{6,18}[0-9]$/, 'Enter a valid phone number'),
  // bcrypt ignores everything after 72 bytes, so longer passwords are refused.
  password: z.string('Enter a password').min(8, 'Use at least 8 characters')
    .refine((v) => Buffer.byteLength(v) <= 72, 'Use a shorter password'),
  page: z.coerce.number().int().min(1).max(100000).default(1),
};

export const uuidParam = (req, name = 'id') => parse(z.object({ [name]: z.uuid('Not found') }), req.params)[name];
export const orderIdParam = (req) =>
  parse(z.object({ id: z.coerce.number().int().min(1).max(2147483647) }), req.params).id;

/** For ILIKE: % and _ typed by a person are plain characters. */
export const like = (text) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

export const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024, files: 1 } });
