# Mend

An online pharmacy: customers order products and pay on delivery, staff prepare the orders, and admins run the shop.

Built with Angular, Express, Node.js and Supabase (PostgreSQL and Storage).

## Run it

You need Node.js 24.15 or newer (22.22.3 works too). The API and the site run in two terminals.

### API

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `JWT_SECRET`, `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env`, then:

```bash
npm run seed
npm run dev
```

The API runs on http://localhost:3000/api. With `DATABASE_URL` empty it uses a local PostgreSQL database in `backend/.data`, so you don't need a Supabase account to try it. The sample products in `backend/catalogue.js` are added when it starts.

### Site

```bash
cd frontend
npm install
npm start
```

Open http://localhost:4200. The dev server passes `/api` to port 3000, so keep the API running and leave `CLIENT_URL` as `http://localhost:4200`.

Two things are easy to change:

- **Colours**: `data-palette` in `frontend/src/index.html` is `green` or `blue`. The colours themselves are at the top of `frontend/src/styles.css`.
- **Name, phone, email and address**: `frontend/src/app/core/site.ts`. Empty details stay hidden on the site.

## Use Supabase

1. Create a project and run the files in `supabase/migrations` in its SQL editor.
2. Set `DATABASE_URL`, `DATABASE_CA_FILE`, `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in `backend/.env`.
3. Run `npm run seed`. It creates the storage buckets, the first admin and sample products.

## Put it online

`vercel.json` deploys the site and the API together on Vercel. The API runs as one function, `api/index.mjs`.

With no settings the shop runs as a demo: its database lives in memory, so accounts, carts and orders disappear whenever Vercel restarts the function. To keep them, set these in the Vercel project and deploy again:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Supabase connection string, transaction pooler |
| `SUPABASE_URL` | Supabase project address |
| `SUPABASE_SECRET_KEY` | Supabase secret key |
| `JWT_SECRET` | At least 32 random characters |

Run `npm run seed` once with the same database to create the first admin and the sample products.

## Roles

Everyone logs in with the same email and password form. The role is saved on the account.

| | Customer | Staff | Admin |
| --- | --- | --- | --- |
| Cart and own orders | yes | no | no |
| Move orders forward, change stock | no | yes | yes |
| Products, accounts, job applications, sales | no | no | yes |

Signing up always creates a customer. Only an admin can create staff and admin accounts.

## Tests

```bash
cd backend && npm test
cd frontend && npm test
```

The API tests run against an in-memory PostgreSQL database built from the same migrations.
