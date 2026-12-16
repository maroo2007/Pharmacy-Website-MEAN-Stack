import { Router } from 'express';
import { z } from 'zod';
import { conflict, notFound } from '../lib/errors.js';
import { toProduct } from '../lib/shapes.js';
import { parse, uuidParam } from '../middleware/validate.js';

const quantity = z.coerce
  .number('Enter a quantity')
  .int('Use a whole number')
  .min(1, 'Use 1 or more')
  .max(99, 'Use 99 or fewer');

export function cartRoutes({ db, storage, auth }) {
  const router = Router();
  const dto = toProduct(storage);
  router.use(auth.requireRole('customer'));

  async function cart(userId) {
    const rows = await db.query(
      `select p.*, c.quantity, p.price * c.quantity as line_total,
              sum(p.price * c.quantity) filter (where p.is_active) over () as total
         from cart_items c join products p on p.id = c.product_id
        where c.user_id = $1 order by c.added_at, p.id`,
      [userId],
    );
    return {
      items: rows.map((r) => ({
        product: dto(r),
        quantity: r.quantity,
        lineTotal: Number(r.line_total),
        available: r.is_active && r.count_in_stock >= r.quantity,
      })),
      count: rows.reduce((sum, r) => sum + r.quantity, 0),
      totalPrice: Number(rows[0]?.total ?? 0),
    };
  }

  async function checkStock(productId, wanted) {
    const [p] = await db.query('select name, count_in_stock from products where id = $1 and is_active', [productId]);
    if (!p) throw notFound('This product is not available');
    if (wanted > 99) throw conflict('You can order up to 99 of one product', 'TOO_MANY_ITEMS');
    if (wanted > p.count_in_stock) {
      const message = p.count_in_stock ? `Only ${p.count_in_stock} of ${p.name} left` : `${p.name} is out of stock`;
      throw conflict(message, 'OUT_OF_STOCK');
    }
  }

  router.get('/', async (req, res) => res.json(await cart(req.user.id)));

  router.post('/', async (req, res) => {
    const schema = z.object({ productId: z.uuid('Choose a product'), quantity: quantity.default(1) });
    const input = parse(schema, req.body);
    const [inCart] = await db.query('select quantity from cart_items where user_id = $1 and product_id = $2', [
      req.user.id,
      input.productId,
    ]);
    await checkStock(input.productId, (inCart?.quantity ?? 0) + input.quantity);
    await db.query(
      `insert into cart_items (user_id, product_id, quantity) values ($1, $2, $3)
       on conflict (user_id, product_id) do update set quantity = least(cart_items.quantity + excluded.quantity, 99)`,
      [req.user.id, input.productId, input.quantity],
    );
    res.json(await cart(req.user.id));
  });

  router.put('/item/:productId', async (req, res) => {
    const productId = uuidParam(req, 'productId');
    const input = parse(z.object({ quantity }), req.body);
    await checkStock(productId, input.quantity);
    const [row] = await db.query(
      'update cart_items set quantity = $3 where user_id = $1 and product_id = $2 returning product_id',
      [req.user.id, productId, input.quantity],
    );
    if (!row) throw notFound('This product is not in your cart');
    res.json(await cart(req.user.id));
  });

  router.delete('/item/:productId', async (req, res) => {
    await db.query('delete from cart_items where user_id = $1 and product_id = $2', [
      req.user.id,
      uuidParam(req, 'productId'),
    ]);
    res.json(await cart(req.user.id));
  });

  return router;
}
