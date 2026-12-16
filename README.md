# PharmaCo

An online pharmacy: customers order products and pay on delivery, staff prepare the orders, and admins run the shop.

Built with Angular, Express, Node.js and Supabase (PostgreSQL and Storage).

The API is built and tested. The Angular app is not built yet.

## Run the API

You need Node.js 22 or newer.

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

The API runs on http://localhost:3000/api. With `DATABASE_URL` empty it uses a local PostgreSQL database in `backend/.data`, so you don't need a Supabase account to try it.

## Use Supabase

1. Create a project and run the files in `supabase/migrations` in its SQL editor.
2. Set `DATABASE_URL`, `DATABASE_CA_FILE`, `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in `backend/.env`.
3. Run `npm run seed`. It creates the storage buckets, the first admin and sample products.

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
cd backend
npm test
```

The tests run against an in-memory PostgreSQL database built from the same migrations.
