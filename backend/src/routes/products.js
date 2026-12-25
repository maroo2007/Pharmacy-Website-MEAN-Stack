import { Router } from 'express';
import { z } from 'zod';
import { notFound } from '../lib/errors.js';
import { toProduct } from '../lib/shapes.js';
import { fields, like, parse, upload, uuidParam } from '../middleware/validate.js';

export const LOW_STOCK = 5;
const PAGE_SIZE = 24;
const SHELF_SIZE = 4;

const flag = z.enum(['true', 'false']).transform((v) => v === 'true');
const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  sort: z.enum(['name', 'price_asc', 'price_desc', 'newest']).default('name'),
  page: fields.page,
});
const manageSchema = listSchema.extend({ low: flag.optional(), archived: flag.optional() });

// Numbers arrive as text in a multipart form. Number('') is 0, so empty text is refused first.
const number = (message) => z.union([z.number(), z.string().trim().min(1, message)], message).pipe(z.coerce.number(message));
const stock = number('Enter the stock count').pipe(z.number().int('Use a whole number').min(0, 'Stock cannot be negative').max(1000000));
const productSchema = z.object({
  name: fields.line('a name'),
  description: fields.line('a description', 2000),
  category: fields.line('a category', 60),
  price: number('Enter a price').pipe(
    z
      .number()
      .min(0, 'Price cannot be negative')
      .max(99999999)
      .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Use at most 2 decimals'),
  ),
  countInStock: stock,
});
const updateSchema = productSchema.partial().extend({ isActive: z.union([z.boolean(), flag]).optional() });

const ORDER_BY = {
  name: 'lower(name), id',
  price_asc: 'price, id',
  price_desc: 'price desc, id',
  newest: 'created_at desc, id',
};

export function productRoutes({ db, storage, auth }) {
  const router = Router();
  const dto = toProduct(storage);

  async function list(input, where) {
    const params = [];
    if (input.q) {
      const n = params.push(like(input.q));
      where.push(`(name ilike $${n} or description ilike $${n})`);
    }
    if (input.category) where.push(`category = $${params.push(input.category)}`);
    const filter = where.length ? `where ${where.join(' and ')}` : '';
    const [{ total }] = await db.query(`select count(*)::int as total from products ${filter}`, params);
    const rows = await db.query(
      `select * from products ${filter} order by ${ORDER_BY[input.sort]}
        limit ${PAGE_SIZE} offset ${(input.page - 1) * PAGE_SIZE}`,
      params,
    );
    return { items: rows.map(dto), total, page: input.page, pageSize: PAGE_SIZE };
  }

  router.get('/', async (req, res) => res.json(await list(parse(listSchema, req.query), ['is_active'])));

  router.get('/categories', async (_req, res) => {
    const items = await db.query(
      'select category as name, count(*)::int as count from products where is_active group by category order by category',
    );
    res.json({ items });
  });

  // Every category with its first few products, for the home page.
  router.get('/shelves', async (_req, res) => {
    const rows = await db.query(
      `select * from (
         select *, row_number() over (partition by category order by created_at, id)::int as place,
                count(*) over (partition by category)::int as total
           from products where is_active) p
        where place <= ${SHELF_SIZE} order by category, place`,
    );
    const shelves = new Map();
    for (const row of rows) {
      if (!shelves.has(row.category)) shelves.set(row.category, { name: row.category, count: row.total, products: [] });
      shelves.get(row.category).products.push(dto(row));
    }
    res.json({ items: [...shelves.values()] });
  });

  // The staff and admin list, archived products included.
  router.get('/manage', auth.requireRole('staff', 'admin'), async (req, res) => {
    const input = parse(manageSchema, req.query);
    const where = [];
    if (input.low) where.push(`count_in_stock <= ${LOW_STOCK} and is_active`);
    if (input.archived !== undefined) where.push(input.archived ? 'not is_active' : 'is_active');
    res.json(await list(input, where));
  });

  router.get('/:id', async (req, res) => {
    const [row] = await db.query('select * from products where id = $1 and is_active', [uuidParam(req)]);
    if (!row) throw notFound('This product is not available');
    res.json({ product: dto(row) });
  });

  router.post('/', auth.requireRole('admin'), upload.single('image'), async (req, res) => {
    const p = parse(productSchema, req.body);
    const image = req.file ? await storage.save('products', req.file.buffer) : null;
    const [row] = await db.query(
      `insert into products (name, description, category, price, count_in_stock, image_path)
       values ($1, $2, $3, $4, $5, $6) returning *`,
      [p.name, p.description, p.category, p.price, p.countInStock, image],
    );
    res.status(201).json({ product: dto(row) });
  });

  router.put('/:id', auth.requireRole('admin'), upload.single('image'), async (req, res) => {
    const id = uuidParam(req);
    const p = parse(updateSchema, req.body);
    const [before] = await db.query('select image_path from products where id = $1', [id]);
    if (!before) throw notFound('Product not found');
    const image = req.file ? await storage.save('products', req.file.buffer) : null;
    const [row] = await db.query(
      `update products set name = coalesce($2, name), description = coalesce($3, description),
              category = coalesce($4, category), price = coalesce($5, price),
              count_in_stock = coalesce($6, count_in_stock), is_active = coalesce($7, is_active),
              image_path = coalesce($8, image_path), updated_at = now()
        where id = $1 returning *`,
      [id, p.name ?? null, p.description ?? null, p.category ?? null, p.price ?? null, p.countInStock ?? null, p.isActive ?? null, image],
    );
    if (image) await storage.remove('products', before.image_path);
    res.json({ product: dto(row) });
  });

  router.patch('/:id/stock', auth.requireRole('staff', 'admin'), async (req, res) => {
    const { countInStock } = parse(z.object({ countInStock: stock }), req.body);
    const [row] = await db.query('update products set count_in_stock = $2, updated_at = now() where id = $1 returning *', [
      uuidParam(req),
      countInStock,
    ]);
    if (!row) throw notFound('Product not found');
    res.json({ product: dto(row) });
  });

  // Archived, never deleted: old orders still point to it. PUT with isActive: true brings it back.
  router.delete('/:id', auth.requireRole('admin'), async (req, res) => {
    const [row] = await db.query('update products set is_active = false, updated_at = now() where id = $1 returning id', [uuidParam(req)]);
    if (!row) throw notFound('Product not found');
    res.status(204).end();
  });

  return router;
}
