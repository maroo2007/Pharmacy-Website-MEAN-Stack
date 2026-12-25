import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import bcrypt from 'bcryptjs';
import { addCatalogue, catalogue } from '../catalogue.js';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { connectLocal } from '../src/db.js';
import { ApiError } from '../src/lib/errors.js';
import { createStorage, imageType } from '../src/lib/storage.js';

const PASSWORD = randomBytes(12).toString('hex');
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), randomBytes(32)]);
const ADDRESS = { city: 'Cairo', street: 'Nile St', building: '4', floor: '2', apartment: '7', phone: '01012345678' };

let db, server, base;
const saved = [];
const storage = {
  save: async (bucket, buffer) => {
    const { ext } = imageType(buffer);
    saved.push(bucket);
    return `${saved.length}.${ext}`;
  },
  remove: async () => {},
  productUrl: (n) => (n ? `https://cdn.test/${n}` : null),
  photoUrl: async (n) => (n ? `https://cdn.test/private/${n}` : null),
};

before(async () => {
  db = await connectLocal();
  const config = loadConfig({
    NODE_ENV: 'test',
    JWT_SECRET: randomBytes(32).toString('hex'),
    CLIENT_URL: 'http://localhost:4200',
    BCRYPT_COST: '4',
  });
  server = createApp({ db, storage, config }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => {
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
  await db.close();
});

async function call(method, path, { token, body, cookie, headers = {} } = {}) {
  const isForm = body instanceof FormData;
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(token && { authorization: `Bearer ${token}` }),
      ...(cookie && { cookie }),
      ...(body && !isForm && { 'content-type': 'application/json' }),
      ...headers,
    },
    body: isForm ? body : body && JSON.stringify(body),
  });
  const text = await res.text();
  const setCookie = res.headers.getSetCookie()[0];
  return { status: res.status, body: text ? JSON.parse(text) : null, cookie: setCookie?.split(';')[0], setCookie };
}

let n = 0;
async function person(role = 'customer') {
  const email = `p${++n}@test.dev`;
  await db.query('insert into users (name, email, phone, password_hash, role) values ($1, $2, $3, $4, $5)', [
    `Person ${n}`,
    email,
    '01000000000',
    await bcrypt.hash(PASSWORD, 4),
    role,
  ]);
  const res = await call('POST', '/auth/login', { body: { email, password: PASSWORD } });
  assert.equal(res.status, 200);
  return { email, token: res.body.accessToken, id: res.body.user.id, role: res.body.user.role, cookie: res.cookie };
}

async function product(stock = 10, price = 2.5, name = `Product ${++n}`) {
  const [row] = await db.query(
    `insert into products (name, description, category, price, count_in_stock) values ($1, 'Text', 'Vitamins', $2, $3) returning id`,
    [name, price, stock],
  );
  return row.id;
}
const stockOf = async (id) => (await db.query('select count_in_stock from products where id = $1', [id]))[0].count_in_stock;

test('one login form returns the role saved on each account', async () => {
  for (const role of ['customer', 'staff', 'admin']) assert.equal((await person(role)).role, role);
});

test('signup always makes a customer, whatever the request asks for', async () => {
  const body = {
    name: 'Eve',
    email: ' EVE@Test.dev ',
    phone: '01012345678',
    password: PASSWORD,
    role: 'admin',
    adminCode: 'x',
    is_active: false,
  };
  const res = await call('POST', '/auth/signup', { body });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'customer');
  assert.equal(res.body.user.email, 'eve@test.dev');
  assert.ok(!JSON.stringify(res.body).includes('password'));
  assert.equal((await call('POST', '/auth/signup', { body })).body.error.code, 'EMAIL_TAKEN');
});

test('a wrong email and a wrong password look the same', async () => {
  const p = await person();
  const a = await call('POST', '/auth/login', { body: { email: p.email, password: 'wrong-password' } });
  const b = await call('POST', '/auth/login', { body: { email: 'nobody@test.dev', password: 'wrong-password' } });
  assert.equal(a.status, 401);
  assert.deepEqual([a.status, a.body], [b.status, b.body]);
});

test('repeated failed logins are blocked for that email', async () => {
  const p = await person();
  const bad = () => call('POST', '/auth/login', { body: { email: p.email, password: 'wrong-password' } });
  for (let i = 0; i < 10; i++) assert.equal((await bad()).status, 401);
  assert.equal((await bad()).status, 429);
  await person();
});

test('every staff and admin route refuses customers and guests', async () => {
  const id = await product();
  const c = await person();
  const s = await person('staff');
  const admin = [
    ['POST', '/products'],
    ['PUT', `/products/${id}`],
    ['DELETE', `/products/${id}`],
    ['GET', '/users'],
    ['POST', '/users'],
    ['PATCH', `/users/${c.id}/role`],
    ['PATCH', `/users/${c.id}/status`],
    ['GET', '/applications'],
    ['GET', `/applications/${id}`],
    ['GET', '/admin/stats'],
  ];
  const staff = [
    ['GET', '/products/manage'],
    ['PATCH', `/products/${id}/stock`],
    ['GET', '/orders'],
    ['PATCH', '/orders/1001/status'],
  ];
  for (const [method, path] of [...admin, ...staff]) {
    assert.equal((await call(method, path)).status, 401, `guest ${method} ${path}`);
    assert.equal((await call(method, path, { token: c.token })).status, 403, `customer ${method} ${path}`);
  }
  for (const [method, path] of admin) assert.equal((await call(method, path, { token: s.token })).status, 403, `staff ${method} ${path}`);
  assert.equal((await call('GET', '/cart', { token: s.token })).status, 403);
});

test('an order goes from cart to delivered, and the stock follows', async () => {
  const [c, s] = [await person(), await person('staff')];
  const a = await product(10, 0.1);
  const b = await product(5, 0.2);
  await call('POST', '/cart', { token: c.token, body: { productId: a, quantity: 3 } });
  const cart = await call('POST', '/cart', { token: c.token, body: { productId: b } });
  assert.deepEqual([cart.body.totalPrice, cart.body.count], [0.5, 4]);

  const placed = await call('POST', '/orders', { token: c.token, body: { ...ADDRESS, totalPrice: 0, status: 'delivered' } });
  assert.equal(placed.status, 201);
  const order = placed.body.order;
  assert.deepEqual([order.status, order.totalPrice, order.itemCount, order.items.length], ['placed', 0.5, 4, 2]);
  assert.deepEqual([await stockOf(a), await stockOf(b)], [7, 4]);
  assert.equal((await call('GET', '/cart', { token: c.token })).body.count, 0);

  const move = (status) => call('PATCH', `/orders/${order.id}/status`, { token: s.token, body: { status } });
  assert.equal((await move('delivered')).status, 409);
  for (const status of ['preparing', 'out_for_delivery', 'delivered']) assert.equal((await move(status)).body.order.status, status);
  const late = await call('POST', `/orders/${order.id}/cancel`, { token: s.token, body: { reason: 'Late' } });
  assert.equal(late.status, 409);

  await db.query('update products set price = 99, name = $2 where id = $1', [a, 'Renamed']);
  const mine = await call('GET', `/orders/${order.id}`, { token: c.token });
  assert.equal(mine.body.order.totalPrice, 0.5);
  assert.ok(!mine.body.order.items.some((i) => i.name === 'Renamed'));
  assert.equal(mine.body.order.history.length, 4);
});

test('an order is refused when stock is short, and nothing changes', async () => {
  const [c, d] = [await person(), await person()];
  const id = await product(2, 5, 'Rare Syrup');
  for (const p of [c, d]) await call('POST', '/cart', { token: p.token, body: { productId: id, quantity: 2 } });
  assert.equal((await call('POST', '/cart', { token: c.token, body: { productId: id } })).body.error.code, 'OUT_OF_STOCK');
  assert.equal((await call('POST', '/orders', { token: c.token, body: ADDRESS })).status, 201);
  const refused = await call('POST', '/orders', { token: d.token, body: ADDRESS });
  assert.equal(refused.status, 409);
  assert.match(refused.body.error.message, /Rare Syrup/);
  assert.equal(await stockOf(id), 0);
  assert.equal((await call('GET', '/cart', { token: d.token })).body.count, 2);
});

test('a double click places one order', async () => {
  const c = await person();
  const id = await product(10);
  await call('POST', '/cart', { token: c.token, body: { productId: id, quantity: 2 } });
  const both = await Promise.all([1, 2].map(() => call('POST', '/orders', { token: c.token, body: ADDRESS })));
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 400]);
  assert.equal(await stockOf(id), 8);
});

test('customers cancel only their own orders, and only before they are prepared', async () => {
  const [c, other, s] = [await person(), await person(), await person('staff')];
  const id = await product(10);
  const place = async () => {
    await call('POST', '/cart', { token: c.token, body: { productId: id, quantity: 4 } });
    return (await call('POST', '/orders', { token: c.token, body: ADDRESS })).body.order.id;
  };
  const first = await place();
  assert.equal((await call('GET', `/orders/${first}`, { token: other.token })).status, 404);
  assert.equal((await call('POST', `/orders/${first}/cancel`, { token: other.token })).status, 404);
  assert.equal((await call('POST', `/orders/${first}/cancel`, { token: c.token })).body.order.status, 'cancelled');
  assert.equal(await stockOf(id), 10);
  assert.equal((await call('POST', `/orders/${first}/cancel`, { token: c.token })).status, 409);
  assert.equal(await stockOf(id), 10);

  const second = await place();
  await call('PATCH', `/orders/${second}/status`, { token: s.token, body: { status: 'preparing' } });
  assert.equal((await call('POST', `/orders/${second}/cancel`, { token: c.token })).status, 409);
  assert.equal((await call('POST', `/orders/${second}/cancel`, { token: s.token })).status, 400);
  const byStaff = await call('POST', `/orders/${second}/cancel`, { token: s.token, body: { reason: 'No driver' } });
  assert.equal(byStaff.body.order.history.at(-1).reason, 'No driver');
  assert.equal(await stockOf(id), 10);
});

test('staff find orders by number, phone and status', async () => {
  const [c, s] = [await person(), await person('staff')];
  const id = await product(10);
  await call('POST', '/cart', { token: c.token, body: { productId: id } });
  const order = (await call('POST', '/orders', { token: c.token, body: { ...ADDRESS, phone: '01299998888' } })).body.order;
  const find = async (query) => (await call('GET', `/orders?${query}`, { token: s.token })).body.items.map((o) => o.id);
  assert.deepEqual(await find(`q=${order.id}`), [order.id]);
  assert.deepEqual(await find('q=9999888&status=placed'), [order.id]);
  assert.deepEqual(await find('q=9999888&status=delivered'), []);
  assert.deepEqual(await find('q=%25%25'), []);
});

test('the admin adds, edits and archives products', async () => {
  const a = await person('admin');
  const form = new FormData();
  const values = { name: 'Zinc 50%', description: 'Tablets', category: 'Vitamins', price: '4.35', countInStock: '3' };
  for (const [k, v] of Object.entries(values)) form.set(k, v);
  form.set('image', new Blob([PNG]), 'zinc.png');
  const made = await call('POST', '/products', { token: a.token, body: form });
  assert.equal(made.status, 201);
  assert.deepEqual([made.body.product.price, made.body.product.countInStock], [4.35, 3]);
  assert.match(made.body.product.imageUrl, /\.png$/);
  const path = `/products/${made.body.product.id}`;

  const edited = await call('PUT', path, { token: a.token, body: { price: 5, countInStock: 0 } });
  assert.deepEqual([edited.body.product.name, edited.body.product.price, edited.body.product.countInStock], ['Zinc 50%', 5, 0]);
  assert.equal((await call('GET', '/products?q=50%25')).body.total, 1);
  assert.equal((await call('GET', '/products/manage?low=true&q=zinc', { token: a.token })).body.total, 1);

  assert.equal((await call('DELETE', path, { token: a.token })).status, 204);
  assert.equal((await call('GET', path)).status, 404);
  assert.equal((await call('GET', '/products?q=zinc')).body.total, 0);
  await call('PUT', path, { token: a.token, body: { isActive: true } });
  assert.equal((await call('GET', path)).status, 200);
});

test('the sample products are added once and fill the home page shelves', async () => {
  await addCatalogue(db);
  assert.equal(await addCatalogue(db), 0);
  const { items } = (await call('GET', '/products/shelves')).body;
  const names = new Set(catalogue.map((p) => p.category));
  for (const s of items.filter((i) => names.has(i.name))) {
    assert.ok(s.products.length >= 1 && s.products.length <= 4 && s.products.length <= s.count);
    assert.ok(s.products.every((p) => p.category === s.name && p.isActive));
  }
  assert.ok([...names].every((n) => items.some((i) => i.name === n)));

  // Pictures that ship with the site are linked as they are, and never deleted.
  const local = await createStorage({});
  assert.equal(local.productUrl(catalogue[0].image), catalogue[0].image);
  assert.equal(local.productUrl('a.webp'), '/api/uploads/products/a.webp');
  await assert.rejects((await createStorage({ DEMO: '1' })).save('photos', PNG), { code: 'NO_UPLOADS' });
});

test('bad product input and fake images are refused', async () => {
  const a = await person('admin');
  const good = { name: 'X', description: 'Y', category: 'Z', price: 1, countInStock: 1 };
  for (const bad of [{ price: -1 }, { price: '' }, { price: 1.234 }, { countInStock: 1.5 }, { name: '  ' }]) {
    const res = await call('POST', '/products', { token: a.token, body: { ...good, ...bad } });
    assert.equal(res.status, 400, JSON.stringify(bad));
    assert.ok(res.body.error.fields[Object.keys(bad)[0]]);
  }
  const form = new FormData();
  for (const [k, v] of Object.entries(good)) form.set(k, v);
  form.set('image', new Blob(['<script>alert(1)</script>'], { type: 'image/png' }), 'x.png');
  assert.equal((await call('POST', '/products', { token: a.token, body: form })).body.error.code, 'BAD_IMAGE');
  assert.throws(() => imageType(Buffer.from('')), ApiError);
});

test('role changes and deactivation work at once', async () => {
  const [a, p] = [await person('admin'), await person()];
  assert.equal((await call('PATCH', `/users/${p.id}/role`, { token: a.token, body: { role: 'staff' } })).status, 200);
  assert.equal((await call('GET', '/orders', { token: p.token })).status, 200);
  assert.equal((await call('POST', '/auth/refresh', { cookie: p.cookie })).status, 401);

  await call('PATCH', `/users/${p.id}/status`, { token: a.token, body: { isActive: false } });
  assert.equal((await call('GET', '/auth/me', { token: p.token })).status, 401);
  assert.equal((await call('POST', '/auth/login', { body: { email: p.email, password: PASSWORD } })).status, 403);
  assert.equal((await call('PATCH', `/users/${a.id}/role`, { token: a.token, body: { role: 'customer' } })).status, 409);
  assert.equal((await call('PATCH', `/users/${a.id}/status`, { token: a.token, body: { isActive: false } })).status, 409);
});

test('an admin creates a staff account that can log in', async () => {
  const a = await person('admin');
  const body = { name: 'Sara', email: 'Sara@test.dev', phone: '01012345678', password: PASSWORD, role: 'staff' };
  assert.equal((await call('POST', '/users', { token: a.token, body })).status, 201);
  const login = await call('POST', '/auth/login', { body: { email: 'sara@test.dev', password: PASSWORD } });
  assert.equal(login.body.user.role, 'staff');
});

test('refresh replaces the cookie, and a stolen old cookie ends the session', async () => {
  const p = await person();
  assert.match((await call('POST', '/auth/login', { body: { email: p.email, password: PASSWORD } })).setCookie, /HttpOnly; SameSite=Lax/);
  const one = await call('POST', '/auth/refresh', { cookie: p.cookie });
  assert.equal(one.status, 200);
  assert.notEqual(one.cookie, p.cookie);
  const otherTab = await call('POST', '/auth/refresh', { cookie: p.cookie });
  assert.equal(otherTab.status, 200);

  await db.query("update refresh_tokens set revoked_at = revoked_at - interval '1 minute' where user_id = $1 and replaced", [p.id]);
  assert.equal((await call('POST', '/auth/refresh', { cookie: p.cookie })).status, 401);
  assert.equal((await call('POST', '/auth/refresh', { cookie: one.cookie })).status, 401);
});

test('logout ends the session, and other sites cannot use the cookie', async () => {
  const p = await person();
  const evil = { origin: 'https://evil.test' };
  assert.equal((await call('POST', '/auth/refresh', { cookie: p.cookie, headers: evil })).status, 403);
  // The address the site was opened on counts as our own, whatever CLIENT_URL says.
  assert.equal((await call('POST', '/auth/refresh', { headers: { origin: new URL(base).origin } })).status, 401);
  const next = await call('POST', '/auth/refresh', { cookie: p.cookie, headers: { origin: 'http://localhost:4200' } });
  assert.equal((await call('POST', '/auth/logout', { cookie: next.cookie })).status, 204);
  assert.equal((await call('POST', '/auth/refresh', { cookie: next.cookie })).status, 401);
  assert.equal((await call('POST', '/auth/refresh', { cookie: p.cookie })).status, 401);
});

test('changing a password ends the other sessions', async () => {
  const p = await person();
  const change = (currentPassword, newPassword) =>
    call('POST', '/auth/change-password', { token: p.token, body: { currentPassword, newPassword } });
  assert.ok((await change('wrong-password', 'a-new-password')).body.error.fields.currentPassword);
  const ok = await change(PASSWORD, 'a-new-password');
  assert.equal(ok.status, 200);
  assert.equal((await call('POST', '/auth/refresh', { cookie: p.cookie })).status, 401);
  assert.equal((await call('POST', '/auth/refresh', { cookie: ok.cookie })).status, 200);
});

test('a person edits their own profile', async () => {
  const p = await person();
  const form = new FormData();
  form.set('name', 'New Name');
  form.set('photo', new Blob([PNG]), 'me.png');
  const res = await call('PATCH', '/auth/me', { token: p.token, body: form });
  assert.deepEqual([res.body.user.name, res.body.user.phone], ['New Name', '01000000000']);
  assert.match(res.body.user.photoUrl, /private/);
});

test('job applications are saved and the admin can read them', async () => {
  const a = await person('admin');
  const body = {
    firstName: 'Ali',
    lastName: 'Nour',
    address: 'Giza',
    email: 'ali@test.dev',
    phone: '01012345678',
    education: 'BSc Pharmacy',
    position: 'Pharmacist',
    expectedSalary: '',
    startDate: '2027-01-15',
  };
  assert.equal((await call('POST', '/applications', { body })).status, 201);
  assert.equal((await call('POST', '/applications', { body: { ...body, position: 'CEO' } })).status, 400);
  const list = await call('GET', '/applications', { token: a.token });
  assert.deepEqual([list.body.items[0].startDate, list.body.items[0].expectedSalary], ['2027-01-15', null]);
  const one = await call('GET', `/applications/${list.body.items[0].id}`, { token: a.token });
  assert.equal(one.body.application.education, 'BSc Pharmacy');
});

test('the overview counts sales without cancelled orders', async () => {
  const [a, c] = [await person('admin'), await person()];
  const before = (await call('GET', '/admin/stats', { token: a.token })).body;
  const id = await product(50, 10);
  const place = async () => {
    await call('POST', '/cart', { token: c.token, body: { productId: id } });
    return (await call('POST', '/orders', { token: c.token, body: ADDRESS })).body.order.id;
  };
  await place();
  await call('POST', `/orders/${await place()}/cancel`, { token: c.token });
  const now = (await call('GET', '/admin/stats', { token: a.token })).body;
  assert.equal(now.ordersToday - before.ordersToday, 2);
  assert.equal(Math.round((now.salesThisMonth - before.salesThisMonth) * 100), 1000);
  assert.equal(now.ordersWaiting - before.ordersWaiting, 1);
});

test('bad ids, bad JSON and unknown routes answer cleanly', async () => {
  const s = await person('staff');
  assert.equal((await call('GET', '/products/not-an-id')).status, 400);
  assert.equal((await call('GET', '/orders/99999999999', { token: s.token })).status, 400);
  assert.equal((await call('GET', '/orders/99999', { token: s.token })).status, 404);
  assert.equal((await call('GET', '/nothing')).status, 404);
  const res = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad' });
  assert.equal(res.status, 400);
});

test('every table has Row Level Security on', async () => {
  const rows = await db.query(
    "select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity",
  );
  assert.deepEqual(rows, []);
});
