import { Router } from 'express';
import { z } from 'zod';
import { notFound } from '../lib/errors.js';
import { toApplication } from '../lib/shapes.js';
import { fields, parse, uuidParam } from '../middleware/validate.js';

const PAGE_SIZE = 20;
const POSITIONS = ['Pharmacist', 'Pharmacy Technician', 'Cashier', 'Store Manager'];
const salary = z.coerce.number('Enter a number').int('Use a whole number').min(0).max(10000000).optional();
const schema = z.object({
  firstName: fields.line('your first name', 60),
  lastName: fields.line('your last name', 60),
  address: fields.line('your address', 240),
  email: fields.email,
  phone: fields.phone,
  education: fields.line('your education', 2000),
  position: z.enum(POSITIONS, 'Choose a position'),
  expectedSalary: z.preprocess((v) => (v === '' || v === null ? undefined : v), salary),
  startDate: z.iso.date('Choose a start date'),
});

// to_char keeps the date as written, with no time zone shift.
const COLUMNS = `id, first_name, last_name, address, email, phone, education, position, expected_salary,
                 to_char(start_date, 'YYYY-MM-DD') as start_date, created_at`;

export function applicationRoutes({ db, auth, limits }) {
  const router = Router();

  router.post('/', limits.applications, async (req, res) => {
    const a = parse(schema, req.body);
    await db.query(
      `insert into job_applications
         (first_name, last_name, address, email, phone, education, position, expected_salary, start_date)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        a.firstName,
        a.lastName,
        a.address,
        a.email,
        a.phone,
        a.education,
        a.position,
        a.expectedSalary ?? null,
        a.startDate,
      ],
    );
    res.status(201).json({ ok: true });
  });

  router.get('/', auth.requireRole('admin'), async (req, res) => {
    const { page } = parse(z.object({ page: fields.page }), req.query);
    const [{ total }] = await db.query('select count(*)::int as total from job_applications');
    const rows = await db.query(
      `select ${COLUMNS} from job_applications order by created_at desc, id
        limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}`,
    );
    res.json({ items: rows.map(toApplication), total, page, pageSize: PAGE_SIZE });
  });

  router.get('/:id', auth.requireRole('admin'), async (req, res) => {
    const [row] = await db.query(`select ${COLUMNS} from job_applications where id = $1`, [uuidParam(req)]);
    if (!row) throw notFound('Application not found');
    res.json({ application: toApplication(row) });
  });

  return router;
}
