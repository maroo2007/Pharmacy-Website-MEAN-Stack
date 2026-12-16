import { Router } from 'express';
import { LOW_STOCK } from './products.js';

export function adminRoutes({ db, auth }) {
  const router = Router();

  router.get('/stats', auth.requireRole('admin'), async (_req, res) => {
    // Days and months start at midnight in Cairo.
    const [s] = await db.query(
      `with t as (
         select date_trunc('day', now() at time zone 'Africa/Cairo') at time zone 'Africa/Cairo' as today,
                date_trunc('month', now() at time zone 'Africa/Cairo') at time zone 'Africa/Cairo' as month
       )
       select (select count(*)::int from orders, t where created_at >= t.today) as orders_today,
              (select coalesce(sum(total_price), 0) from orders, t
                where created_at >= t.month and status <> 'cancelled') as sales_this_month,
              (select count(*)::int from orders where status in ('placed', 'preparing')) as orders_waiting,
              (select count(*)::int from products where is_active and count_in_stock <= ${LOW_STOCK}) as low_stock`,
    );
    res.json({
      ordersToday: s.orders_today,
      salesThisMonth: Number(s.sales_this_month),
      ordersWaiting: s.orders_waiting,
      lowStock: s.low_stock,
    });
  });

  return router;
}
