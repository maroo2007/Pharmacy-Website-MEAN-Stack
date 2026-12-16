import { Router } from 'express';
import { z } from 'zod';
import { badRequest, conflict, notFound } from '../lib/errors.js';
import { toOrder } from '../lib/shapes.js';
import { fields, like, orderIdParam, parse } from '../middleware/validate.js';

const NEXT = { placed: 'preparing', preparing: 'out_for_delivery', out_for_delivery: 'delivered' };
const STATUSES = ['placed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
const PAGE_SIZE = 20;

const addressSchema = z.object({
  city: fields.line('a city', 80),
  street: fields.line('a street', 160),
  building: fields.line('a building', 40),
  floor: fields.line('a floor', 20),
  apartment: fields.line('an apartment', 20),
  phone: fields.phone,
});
const listSchema = z.object({
  status: z.enum(STATUSES).optional(),
  q: z.string().trim().max(40).optional(),
  page: fields.page,
});

const ORDER = `select o.*, u.name as customer_name, u.email as customer_email,
                      (select sum(quantity)::int from order_items i where i.order_id = o.id) as item_count
                 from orders o join users u on u.id = o.user_id`;

export function orderRoutes({ db, auth }) {
  const router = Router();
  const workers = auth.requireRole('staff', 'admin');
  const customer = auth.requireRole('customer');

  async function details(id, user) {
    const [order] = await db.query(`${ORDER} where o.id = $1`, [id]);
    // Someone else's order answers like a missing one, so order numbers reveal nothing.
    if (!order || (user.role === 'customer' && order.user_id !== user.id)) throw notFound('Order not found');
    const items = await db.query(
      'select product_id, name, price, quantity from order_items where order_id = $1 order by name',
      [id],
    );
    const history = await db.query(
      `select h.status, h.reason, h.changed_at, u.name as changed_by
         from order_status_history h left join users u on u.id = h.changed_by
        where h.order_id = $1 order by h.id`,
      [id],
    );
    return {
      ...toOrder(order),
      items: items.map((i) => ({
        productId: i.product_id,
        name: i.name,
        price: Number(i.price),
        quantity: i.quantity,
      })),
      history: history.map((h) => ({
        status: h.status,
        reason: h.reason,
        changedAt: h.changed_at,
        changedBy: user.role === 'customer' ? undefined : h.changed_by,
      })),
    };
  }

  router.post('/', customer, async (req, res) => {
    const a = parse(addressSchema, req.body);
    const id = await db.tx(async (q) => {
      // Locks the cart and its products, so two orders cannot take the same last item
      // and a double click cannot order the same cart twice.
      const lines = await q(
        `select p.name, p.count_in_stock, p.is_active, c.quantity
           from cart_items c join products p on p.id = c.product_id
          where c.user_id = $1 order by p.id for update of c, p`,
        [req.user.id],
      );
      if (!lines.length) throw badRequest('Your cart is empty', 'EMPTY_CART');
      const short = lines.filter((l) => !l.is_active || l.count_in_stock < l.quantity);
      if (short.length) {
        const list = short.map((l) => `${l.name} (${l.is_active ? l.count_in_stock : 0} left)`).join(', ');
        throw conflict(`Not enough stock: ${list}`, 'OUT_OF_STOCK');
      }
      const [order] = await q(
        `insert into orders (user_id, city, street, building, floor, apartment, phone, total_price)
         select $1, $2, $3, $4, $5, $6, $7, sum(p.price * c.quantity)
           from cart_items c join products p on p.id = c.product_id where c.user_id = $1
         returning id`,
        [req.user.id, a.city, a.street, a.building, a.floor, a.apartment, a.phone],
      );
      await q(
        `insert into order_items (order_id, product_id, name, price, quantity)
         select $1, p.id, p.name, p.price, c.quantity
           from cart_items c join products p on p.id = c.product_id where c.user_id = $2`,
        [order.id, req.user.id],
      );
      await q(
        `update products p set count_in_stock = p.count_in_stock - i.quantity
           from order_items i where i.order_id = $1 and i.product_id = p.id`,
        [order.id],
      );
      await q('delete from cart_items where user_id = $1', [req.user.id]);
      await q("insert into order_status_history (order_id, status, changed_by) values ($1, 'placed', $2)", [
        order.id,
        req.user.id,
      ]);
      return order.id;
    });
    res.status(201).json({ order: await details(id, req.user) });
  });

  router.get('/mine', customer, async (req, res) => {
    const { page } = parse(z.object({ page: fields.page }), req.query);
    const [{ total }] = await db.query('select count(*)::int as total from orders where user_id = $1', [req.user.id]);
    const rows = await db.query(
      `${ORDER} where o.user_id = $1 order by o.id desc limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}`,
      [req.user.id],
    );
    res.json({ items: rows.map(toOrder), total, page, pageSize: PAGE_SIZE });
  });

  router.get('/', workers, async (req, res) => {
    const input = parse(listSchema, req.query);
    const where = ['true'];
    const params = [];
    if (input.status) where.push(`o.status = $${params.push(input.status)}`);
    if (input.q) where.push(`(o.phone ilike $${params.push(like(input.q))} or o.id::text = $${params.push(input.q)})`);
    const filter = `where ${where.join(' and ')}`;
    const [{ total }] = await db.query(`select count(*)::int as total from orders o ${filter}`, params);
    const rows = await db.query(
      `${ORDER} ${filter} order by o.id desc limit ${PAGE_SIZE} offset ${(input.page - 1) * PAGE_SIZE}`,
      params,
    );
    res.json({ items: rows.map(toOrder), total, page: input.page, pageSize: PAGE_SIZE });
  });

  router.get('/:id', auth.authenticate, async (req, res) => {
    res.json({ order: await details(orderIdParam(req), req.user) });
  });

  router.patch('/:id/status', workers, async (req, res) => {
    const id = orderIdParam(req);
    const next = z.enum(['preparing', 'out_for_delivery', 'delivered'], 'Choose the next status');
    const { status } = parse(z.object({ status: next }), req.body);
    await db.tx(async (q) => {
      const [order] = await q('select status from orders where id = $1 for update', [id]);
      if (!order) throw notFound('Order not found');
      if (NEXT[order.status] !== status) {
        throw conflict(`This order is ${order.status.replaceAll('_', ' ')}, so it can't move to that status`, 'WRONG_STATUS');
      }
      await q('update orders set status = $2 where id = $1', [id, status]);
      await q('insert into order_status_history (order_id, status, changed_by) values ($1, $2, $3)', [
        id,
        status,
        req.user.id,
      ]);
    });
    res.json({ order: await details(id, req.user) });
  });

  router.post('/:id/cancel', auth.authenticate, async (req, res) => {
    const id = orderIdParam(req);
    const isCustomer = req.user.role === 'customer';
    const reason = z.string('Enter a reason').trim().max(300);
    const input = parse(z.object({ reason: isCustomer ? reason.optional() : reason.min(1, 'Enter a reason') }), req.body);
    await db.tx(async (q) => {
      const [order] = await q('select user_id, status from orders where id = $1 for update', [id]);
      if (!order || (isCustomer && order.user_id !== req.user.id)) throw notFound('Order not found');
      if (order.status === 'cancelled' || order.status === 'delivered') {
        throw conflict(`This order is already ${order.status}`, 'WRONG_STATUS');
      }
      if (isCustomer && order.status !== 'placed') {
        throw conflict('This order is already being prepared, so it can no longer be cancelled here', 'WRONG_STATUS');
      }
      // Same lock order as placing an order, so the two can never block each other.
      await q(
        'select id from products where id in (select product_id from order_items where order_id = $1) order by id for update',
        [id],
      );
      await q(
        `update products p set count_in_stock = p.count_in_stock + i.quantity
           from order_items i where i.order_id = $1 and i.product_id = p.id`,
        [id],
      );
      await q("update orders set status = 'cancelled' where id = $1", [id]);
      await q(
        "insert into order_status_history (order_id, status, changed_by, reason) values ($1, 'cancelled', $2, $3)",
        [id, req.user.id, input.reason || null],
      );
    });
    res.json({ order: await details(id, req.user) });
  });

  return router;
}
