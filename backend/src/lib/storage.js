// Product images are public. Profile photos are private and get short-lived links.
// A name that starts with / is a picture that ships with the site, not an upload.
import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { badRequest } from './errors.js';

const PRODUCTS = 'products';
const PHOTOS = 'photos';
const shipped = (name) => name?.startsWith('/');
export const uploadsDir = fileURLToPath(new URL('../../uploads', import.meta.url));

/** Trusts the file's first bytes, never its name or the type the browser claims. */
export function imageType(buffer) {
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return { ext: 'jpg', mime: 'image/jpeg' };
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' };
  if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  throw badRequest('Use a JPG, PNG or WebP image', 'BAD_IMAGE');
}

export async function createStorage({ SUPABASE_URL, SUPABASE_SECRET_KEY, DEMO }) {
  const store = SUPABASE_URL ? await supabaseStorage(SUPABASE_URL, SUPABASE_SECRET_KEY) : localStorage();
  return {
    ...store,
    ...(DEMO && {
      save: async () => {
        throw badRequest('This demo does not store pictures', 'NO_UPLOADS');
      },
    }),
    remove: async (bucket, name) => (shipped(name) ? undefined : store.remove(bucket, name)),
    productUrl: (name) => (shipped(name) ? name : store.productUrl(name)),
  };
}

async function supabaseStorage(url, key) {
  const { createClient } = await import('@supabase/supabase-js');
  const { storage } = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const check = ({ data, error }) => {
    if (error) throw error;
    return data;
  };
  return {
    async setup() {
      const names = check(await storage.listBuckets()).map((b) => b.name);
      if (!names.includes(PRODUCTS)) check(await storage.createBucket(PRODUCTS, { public: true }));
      if (!names.includes(PHOTOS)) check(await storage.createBucket(PHOTOS, { public: false }));
    },
    async save(bucket, buffer) {
      const { ext, mime } = imageType(buffer);
      const name = `${randomUUID()}.${ext}`;
      check(await storage.from(bucket).upload(name, buffer, { contentType: mime, cacheControl: '31536000' }));
      return name;
    },
    async remove(bucket, name) {
      if (name) await storage.from(bucket).remove([name]);
    },
    productUrl: (name) => (name ? storage.from(PRODUCTS).getPublicUrl(name).data.publicUrl : null),
    photoUrl: async (name) => (name ? check(await storage.from(PHOTOS).createSignedUrl(name, 3600)).signedUrl : null),
  };
}

/** Development only: files in backend/uploads, served by app.js. */
function localStorage() {
  const link = (bucket, name) => (name ? `/api/uploads/${bucket}/${name}` : null);
  return {
    local: true,
    async setup() {},
    async save(bucket, buffer) {
      const name = `${randomUUID()}.${imageType(buffer).ext}`;
      await mkdir(path.join(uploadsDir, bucket), { recursive: true });
      await writeFile(path.join(uploadsDir, bucket, name), buffer);
      return name;
    },
    async remove(bucket, name) {
      if (name) await rm(path.join(uploadsDir, bucket, name), { force: true });
    },
    productUrl: (name) => link(PRODUCTS, name),
    photoUrl: async (name) => link(PHOTOS, name),
  };
}
