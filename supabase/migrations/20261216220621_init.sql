-- PharmaCo schema. Only the Express API connects to this database.

create table users (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email         text not null unique check (email = lower(email)),
  password_hash text not null,
  phone         text not null,
  photo_path    text,
  role          text not null default 'customer' check (role in ('customer', 'staff', 'admin')),
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

create table refresh_tokens (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users (id) on delete cascade,
  family_id  uuid not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  replaced   boolean not null default false,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index refresh_tokens_user_idx on refresh_tokens (user_id);
create index refresh_tokens_family_idx on refresh_tokens (family_id);

create table products (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  description    text not null,
  category       text not null,
  price          numeric(10, 2) not null check (price >= 0),
  image_path     text,
  count_in_stock integer not null default 0 check (count_in_stock >= 0),
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index products_category_idx on products (category) where is_active;

create table cart_items (
  user_id    uuid not null references users (id) on delete cascade,
  product_id uuid not null references products (id) on delete cascade,
  quantity   integer not null check (quantity between 1 and 99),
  added_at   timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table orders (
  id             integer primary key generated always as identity (start with 1001),
  user_id        uuid not null references users (id),
  city           text not null,
  street         text not null,
  building       text not null,
  floor          text not null,
  apartment      text not null,
  phone          text not null,
  total_price    numeric(12, 2) not null check (total_price >= 0),
  payment_method text not null default 'cash_on_delivery' check (payment_method = 'cash_on_delivery'),
  status         text not null default 'placed'
                 check (status in ('placed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')),
  created_at     timestamptz not null default now()
);
create index orders_user_idx on orders (user_id, created_at desc);
create index orders_status_idx on orders (status, created_at desc);

-- name and price are copies, so later product edits never change an old order.
create table order_items (
  order_id   integer not null references orders (id) on delete cascade,
  product_id uuid not null references products (id),
  name       text not null,
  price      numeric(10, 2) not null,
  quantity   integer not null check (quantity > 0),
  primary key (order_id, product_id)
);

create table order_status_history (
  id         integer primary key generated always as identity,
  order_id   integer not null references orders (id) on delete cascade,
  status     text not null,
  changed_by uuid references users (id),
  reason     text,
  changed_at timestamptz not null default now()
);
create index order_status_history_order_idx on order_status_history (order_id);

create table job_applications (
  id              uuid primary key default gen_random_uuid(),
  first_name      text not null,
  last_name       text not null,
  address         text not null,
  email           text not null,
  phone           text not null,
  education       text not null,
  position        text not null,
  expected_salary integer,
  start_date      date not null,
  created_at      timestamptz not null default now()
);

-- Supabase also offers these tables through its public API. Row Level Security with no
-- policies, plus no grants, means the public keys can read and write nothing.
do $$
declare t text;
begin
  foreach t in array array['users', 'refresh_tokens', 'products', 'cart_items', 'orders',
                           'order_items', 'order_status_history', 'job_applications'] loop
    execute format('alter table %I enable row level security', t);
    if exists (select 1 from pg_roles where rolname = 'anon') then
      execute format('revoke all on %I from anon, authenticated', t);
    end if;
  end loop;
end $$;
