-- ============================================================================
-- VAYRO — Supabase schema
-- Run this once in Supabase → SQL Editor → New query → paste → Run.
-- Then run supabase/seed.sql the same way.
-- Safe to re-run: it drops and recreates the VAYRO tables (NOT your auth users).
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------- clean slate (re-runnable) ----------
drop table if exists public.reviews cascade;
drop table if exists public.order_items cascade;
drop table if exists public.orders cascade;
drop table if exists public.wishlists cascade;
drop table if exists public.waitlist cascade;
drop table if exists public.newsletter_signups cascade;
drop table if exists public.contact_messages cascade;
drop table if exists public.rate_limits cascade;
drop table if exists public.addresses cascade;
drop table if exists public.product_stock cascade;
drop table if exists public.products cascade;
drop table if exists public.drops cascade;
drop table if exists public.collections cascade;
drop sequence if exists public.order_number_seq;

-- ---------- profiles (one row per auth user) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  locale text not null default 'en',
  region text not null default 'EG',
  early_access boolean not null default false,  -- VAYRO Members: 24 h early access to drops
  is_admin boolean not null default false,       -- set by hand, see README
  created_at timestamptz not null default now()
);

-- Added later: saved Fit Finder answers (height, weight, build, preference).
alter table public.profiles add column if not exists fit_profile jsonb check (fit_profile is null or pg_column_size(fit_profile) < 500);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, locale, early_access)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'locale', 'en'),
    coalesce((new.raw_user_meta_data ->> 'early_access')::boolean, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- catalogue ----------
create table public.collections (
  slug text primary key,
  name_en text not null,
  name_ar text not null,
  tagline_en text not null default '',
  tagline_ar text not null default '',
  accent text not null default '#C9CBD1',
  tint text not null default '#17171A',
  image text not null default '',
  sort int not null default 0
);

create table public.drops (
  slug text primary key,
  number int not null,
  name_en text not null,
  name_ar text not null,
  description_en text not null default '',
  description_ar text not null default '',
  collection_slug text references public.collections (slug) on update cascade,
  release_at timestamptz not null,
  early_access_hours int not null default 24,
  edition_size int,
  image text not null default ''
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  collection_slug text not null references public.collections (slug) on update cascade,
  category text not null check (category in ('tees','training-shirts','hoodies','jackets','pants','shorts','caps','beanies','bags','scarves')),
  name_en text not null,
  name_ar text not null,
  description_en text not null default '',
  description_ar text not null default '',
  materials_en text not null default '',
  materials_ar text not null default '',
  colour_name_en text not null default '',
  colour_name_ar text not null default '',
  colour_hex text not null default '#0A0A0B',
  -- One price per currency, e.g. {"EGP": 1800, "USD": 55}. No live conversion.
  prices jsonb not null default '{}'::jsonb,
  -- {"front": "...", "back": "...", "details": ["...", "..."]}
  images jsonb not null default '{}'::jsonb,
  fit text not null default 'regular' check (fit in ('regular','oversized','one-size')),
  drop_slug text references public.drops (slug) on update cascade on delete set null,
  edition_size int,                       -- numbered limited edition ("1 of 150")
  editions_claimed int not null default 0, -- next edition number = editions_claimed + 1
  featured boolean not null default false,
  look_group text,
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_stock (
  product_id uuid not null references public.products (id) on delete cascade,
  size text not null check (size in ('XS','S','M','L','XL','XXL','OS')),
  quantity int not null default 0 check (quantity >= 0),
  primary key (product_id, size)
);

-- ---------- customers ----------
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text,
  full_name text not null,
  phone text not null,
  country text not null,          -- region code: EG, US
  area text not null,             -- governorate (EG) or state (US)
  city text not null,
  line1 text not null,
  line2 text,
  postal_code text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.wishlists (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- ---------- orders ----------
create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null default ('VY-' || nextval('public.order_number_seq')::text),
  public_token uuid not null default gen_random_uuid(), -- lets guests open their confirmation page
  user_id uuid references auth.users (id) on delete set null,
  email text not null,
  phone text not null,
  full_name text not null,
  region text not null,
  currency text not null,
  locale text not null default 'en',
  subtotal numeric(12,2) not null,
  shipping numeric(12,2) not null,
  total numeric(12,2) not null,
  status text not null default 'pending'
    check (status in ('pending','paid','processing','shipped','delivered','cancelled','refunded')),
  payment_provider text not null,   -- paymob | stripe | cod
  payment_method text not null,     -- card | cod
  payment_reference text,
  notes text,
  shipping_address jsonb not null,
  stock_released boolean not null default false,
  confirmation_sent boolean not null default false,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_slug text not null,
  name text not null,
  size text not null,
  quantity int not null check (quantity > 0),
  unit_price numeric(12,2) not null,
  image text,
  edition_numbers int[]
);

create index on public.orders (user_id);
create index on public.orders (status);
create index on public.order_items (order_id);

-- ---------- reviews (with fit feedback; shown after an admin approves them) ----------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null check (length(author_name) between 1 and 60),
  rating smallint not null check (rating between 1 and 5),
  fit text not null check (fit in ('small','true','large')),
  size text check (size is null or size in ('XS','S','M','L','XL','XXL','OS')),
  title text check (length(title) <= 80),
  body text not null check (length(body) between 10 and 1500),
  verified boolean not null default false,  -- bought this product (paid order)
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index on public.reviews (product_id, status);

-- ---------- marketing (filled only through the submit functions below) ----------
create table public.newsletter_signups (
  id uuid primary key default gen_random_uuid(),
  email text unique check (email is null or (length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$')),
  whatsapp text unique check (whatsapp is null or whatsapp ~ '^\+?[0-9]{7,15}$'),
  locale text not null default 'en' check (locale in ('en','ar')),
  region text not null default 'EG' check (length(region) <= 4),
  source text check (length(source) <= 40),
  created_at timestamptz not null default now(),
  check (email is not null or whatsapp is not null)
);

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('drop','restock')),
  email text not null check (length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  product_id uuid references public.products (id) on delete cascade,
  drop_slug text references public.drops (slug) on delete cascade,
  size text check (size is null or size in ('XS','S','M','L','XL','XXL','OS')),
  locale text not null default 'en' check (locale in ('en','ar')),
  user_id uuid references auth.users (id) on delete set null,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  check (product_id is not null or drop_slug is not null)
);
create unique index waitlist_unique on public.waitlist (kind, email, coalesce(product_id::text, ''), coalesce(drop_slug, ''), coalesce(size, ''));

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 100),
  email text not null check (length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  order_number text check (length(order_number) <= 40),
  message text not null check (length(message) between 10 and 4000),
  handled boolean not null default false,   -- ticked off in /admin/inbox
  notified boolean not null default false,  -- owner was emailed (functions/api/notify.ts)
  created_at timestamptz not null default now()
);

-- Simple rate limiting for the public forms: one row per visitor + form + time window.
create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (key, window_start)
);

-- ---------- updated_at ----------
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();

-- ============================================================================
-- Order placement: checks + decrements stock atomically and assigns edition numbers.
-- Called only by the server (service role) from /api/checkout.
-- ============================================================================
create or replace function public.create_order(p_order jsonb, p_items jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
  v_item jsonb;
  v_available int;
  v_qty int;
  v_edition_size int;
  v_claimed int;
  v_numbers int[];
begin
  insert into public.orders (user_id, email, phone, full_name, region, currency, locale, subtotal, shipping, total,
                             payment_provider, payment_method, notes, shipping_address)
  values (
    nullif(p_order ->> 'user_id', '')::uuid, p_order ->> 'email', p_order ->> 'phone', p_order ->> 'full_name',
    p_order ->> 'region', p_order ->> 'currency', coalesce(p_order ->> 'locale', 'en'),
    (p_order ->> 'subtotal')::numeric, (p_order ->> 'shipping')::numeric, (p_order ->> 'total')::numeric,
    p_order ->> 'payment_provider', p_order ->> 'payment_method', p_order ->> 'notes', p_order -> 'shipping_address'
  )
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'quantity')::int;

    select quantity into v_available from public.product_stock
      where product_id = (v_item ->> 'product_id')::uuid and size = v_item ->> 'size'
      for update;
    if v_available is null or v_available < v_qty then
      raise exception 'OUT_OF_STOCK:%:%:%', v_item ->> 'product_id', v_item ->> 'size', coalesce(v_available, 0);
    end if;

    update public.product_stock set quantity = quantity - v_qty
      where product_id = (v_item ->> 'product_id')::uuid and size = v_item ->> 'size';

    v_numbers := null;
    select edition_size, editions_claimed into v_edition_size, v_claimed
      from public.products where id = (v_item ->> 'product_id')::uuid for update;
    if v_edition_size is not null then
      select array_agg(n) into v_numbers from generate_series(v_claimed + 1, v_claimed + v_qty) n;
      update public.products set editions_claimed = editions_claimed + v_qty where id = (v_item ->> 'product_id')::uuid;
    end if;

    insert into public.order_items (order_id, product_id, product_slug, name, size, quantity, unit_price, image, edition_numbers)
    values (v_order.id, (v_item ->> 'product_id')::uuid, v_item ->> 'product_slug', v_item ->> 'name', v_item ->> 'size',
            v_qty, (v_item ->> 'unit_price')::numeric, v_item ->> 'image', v_numbers);
  end loop;

  return jsonb_build_object('id', v_order.id, 'order_number', v_order.order_number, 'public_token', v_order.public_token);
end;
$$;

-- Put stock back for a cancelled / failed order (runs once per order).
create or replace function public.release_order_stock(p_order_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_released boolean;
begin
  select stock_released into v_released from public.orders where id = p_order_id for update;
  if v_released is null or v_released then return; end if;
  if not (public.is_admin() or auth.role() = 'service_role') then raise exception 'not allowed'; end if;
  update public.product_stock s set quantity = s.quantity + i.quantity
    from public.order_items i
    where i.order_id = p_order_id and s.product_id = i.product_id and s.size = i.size;
  update public.orders set stock_released = true where id = p_order_id;
end;
$$;

revoke all on function public.create_order(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_order(jsonb, jsonb) to service_role;
-- Only the server puts stock back (from the payment webhooks). set_order_status()
-- calls it internally as its definer, so signed-in admins do not need it directly.
revoke all on function public.release_order_stock(uuid) from public, anon, authenticated;
grant execute on function public.release_order_stock(uuid) to service_role;

-- ============================================================================
-- Public form functions (called from the website with the anon key).
-- The tables above have NO insert policy: these functions are the only way in.
-- Each one re-checks the input, quietly ignores bots (honeypot) and rate-limits.
-- ============================================================================

-- Counts a hit for `p_key` in the current window; false once `p_max` is passed.
create or replace function public.hit_rate_limit_for(p_key text, p_max int, p_window_seconds int) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits int;
begin
  insert into public.rate_limits (key, window_start, hits) values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into v_hits;
  -- Tidy up old windows now and then.
  if random() < 0.02 then delete from public.rate_limits where window_start < now() - interval '1 day'; end if;
  return v_hits <= p_max;
end;
$$;

-- The visitor's IP address as Supabase received it, hashed (we never store the raw IP).
create or replace function public.client_key() returns text
language sql stable set search_path = public as $$
  select md5(coalesce(
    current_setting('request.headers', true)::json ->> 'cf-connecting-ip',
    nullif(split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1), ''),
    'unknown'));
$$;

create or replace function public.check_rate(p_form text, p_max int, p_window_seconds int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.hit_rate_limit_for(p_form || ':' || public.client_key(), p_max, p_window_seconds) then
    raise exception 'rate_limited' using errcode = 'P0429';
  end if;
end;
$$;

create or replace function public.submit_contact(p_name text, p_email text, p_order_number text, p_message text, p_trap text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if coalesce(p_trap, '') <> '' then return null; end if;  -- bot: pretend it worked
  perform public.check_rate('contact', 5, 600);
  insert into public.contact_messages (name, email, order_number, message)
  values (trim(p_name), lower(trim(p_email)), nullif(trim(coalesce(p_order_number, '')), ''), trim(p_message))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.join_newsletter(p_email text, p_whatsapp text, p_locale text, p_region text, p_source text, p_trap text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(p_trap, '') <> '' then return; end if;
  perform public.check_rate('newsletter', 5, 600);
  insert into public.newsletter_signups (email, whatsapp, locale, region, source)
  values (nullif(lower(trim(coalesce(p_email, ''))), ''), nullif(regexp_replace(coalesce(p_whatsapp, ''), '[\s-]', '', 'g'), ''),
          coalesce(p_locale, 'en'), coalesce(p_region, 'EG'), left(coalesce(p_source, 'site'), 40))
  on conflict do nothing;
end;
$$;

create or replace function public.join_waitlist(p_kind text, p_email text, p_product_id uuid, p_drop_slug text, p_size text, p_locale text, p_trap text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(p_trap, '') <> '' then return; end if;
  perform public.check_rate('waitlist', 10, 600);
  insert into public.waitlist (kind, email, product_id, drop_slug, size, locale, user_id)
  values (p_kind, lower(trim(p_email)), p_product_id, p_drop_slug, p_size, coalesce(p_locale, 'en'), auth.uid())
  on conflict do nothing;
end;
$$;

-- Order confirmation page: needs the order number AND its secret token (from the link in the email).
create or replace function public.get_order_public(p_number text, p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(o) - 'user_id' - 'payment_reference' - 'notes' || jsonb_build_object(
    'order_items', coalesce((select jsonb_agg(to_jsonb(i) order by i.name) from public.order_items i where i.order_id = o.id), '[]'::jsonb))
  from public.orders o
  where o.order_number = p_number and o.public_token = p_token;
$$;

-- Admin: change an order's status. Cancelling puts the stock back (once). Refunds don't: the item may not come back.
create or replace function public.set_order_status(p_order_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.orders set status = p_status where id = p_order_id;
  if p_status = 'cancelled' then perform public.release_order_stock(p_order_id); end if;
end;
$$;

-- Signed-in shoppers write (or rewrite) their review of a product. It waits for approval.
create or replace function public.submit_review(p_product_id uuid, p_rating int, p_fit text, p_size text, p_title text, p_body text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_verified boolean;
begin
  if v_uid is null then raise exception 'sign_in_required'; end if;
  perform public.check_rate('review', 5, 3600);
  select coalesce(nullif(split_part(trim(full_name), ' ', 1), '') ||
           coalesce(' ' || left(nullif(split_part(trim(full_name), ' ', 2), ''), 1) || '.', ''), 'VAYRO member')
    into v_name from public.profiles where id = v_uid;
  select exists (
    select 1 from public.order_items i join public.orders o on o.id = i.order_id
    where o.user_id = v_uid and i.product_id = p_product_id and o.status in ('paid','processing','shipped','delivered')
  ) into v_verified;
  insert into public.reviews (product_id, user_id, author_name, rating, fit, size, title, body, verified)
  values (p_product_id, v_uid, coalesce(v_name, 'VAYRO member'), p_rating, p_fit, nullif(p_size, ''), nullif(trim(coalesce(p_title, '')), ''), trim(p_body), v_verified)
  on conflict (product_id, user_id) do update set
    rating = excluded.rating, fit = excluded.fit, size = excluded.size, title = excluded.title, body = excluded.body,
    verified = excluded.verified, status = 'pending', created_at = now();
end;
$$;
revoke all on function public.submit_review(uuid, int, text, text, text, text) from public, anon;
grant execute on function public.submit_review(uuid, int, text, text, text, text) to authenticated;

-- A trigger function: Postgres runs it on insert into auth.users. Nobody should be
-- able to call it over the API.
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- public.is_admin() stays callable by anon and authenticated ON PURPOSE: the Row
-- Level Security policies below call it on every read, as the visitor's own role.
-- Revoking it would break reading the shop. It returns false for anyone who is not
-- an admin and reveals nothing else.

revoke all on function public.hit_rate_limit_for(text, int, int) from public, anon, authenticated;
grant execute on function public.hit_rate_limit_for(text, int, int) to service_role;
revoke all on function public.check_rate(text, int, int) from public, anon, authenticated;
revoke all on function public.set_order_status(uuid, text) from public, anon;
grant execute on function public.set_order_status(uuid, text) to authenticated;
grant execute on function public.submit_contact(text, text, text, text, text) to anon, authenticated;
grant execute on function public.join_newsletter(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.join_waitlist(text, text, uuid, text, text, text, text) to anon, authenticated;
grant execute on function public.get_order_public(text, uuid) to anon, authenticated;

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.collections enable row level security;
alter table public.drops enable row level security;
alter table public.products enable row level security;
alter table public.product_stock enable row level security;
alter table public.addresses enable row level security;
alter table public.wishlists enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.newsletter_signups enable row level security;
alter table public.waitlist enable row level security;
alter table public.contact_messages enable row level security;
alter table public.reviews enable row level security;
alter table public.rate_limits enable row level security;  -- no policies: only the functions above touch it

-- profiles: read/update your own; admins read all. Users may only change safe columns.
drop policy if exists "profiles self read" on public.profiles;
drop policy if exists "profiles self update" on public.profiles;
drop policy if exists "profiles admin" on public.profiles;
create policy "profiles self read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles self update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles admin" on public.profiles for update using (public.is_admin());
revoke update on public.profiles from authenticated;
grant update (full_name, phone, locale, region, early_access, fit_profile) on public.profiles to authenticated;

-- catalogue: everyone reads; admins write.
create policy "collections read" on public.collections for select using (true);
create policy "collections admin" on public.collections for all using (public.is_admin()) with check (public.is_admin());
create policy "drops read" on public.drops for select using (true);
create policy "drops admin" on public.drops for all using (public.is_admin()) with check (public.is_admin());
create policy "products read" on public.products for select using (active or public.is_admin());
create policy "products admin" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "stock read" on public.product_stock for select using (true);
create policy "stock admin" on public.product_stock for all using (public.is_admin()) with check (public.is_admin());

-- customer data: your own rows only.
create policy "addresses own" on public.addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "wishlists own" on public.wishlists for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "orders own read" on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "orders admin update" on public.orders for update using (public.is_admin()) with check (public.is_admin());
create policy "order items read" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

-- reviews: everyone reads approved ones; you see and delete your own; admins moderate (status only).
create policy "reviews read" on public.reviews for select using (status = 'approved' or user_id = auth.uid() or public.is_admin());
create policy "reviews delete own" on public.reviews for delete using (user_id = auth.uid() or public.is_admin());
create policy "reviews admin update" on public.reviews for update using (public.is_admin()) with check (public.is_admin());
revoke insert, update on public.reviews from anon, authenticated;
grant update (status) on public.reviews to authenticated;

-- marketing tables: written only through the submit functions; admins can read (and tick off messages).
create policy "newsletter admin read" on public.newsletter_signups for select using (public.is_admin());
create policy "waitlist admin read" on public.waitlist for select using (public.is_admin());
create policy "contact admin read" on public.contact_messages for select using (public.is_admin());
create policy "contact admin update" on public.contact_messages for update using (public.is_admin()) with check (public.is_admin());
revoke update on public.contact_messages from authenticated;
grant update (handled) on public.contact_messages to authenticated;

-- ============================================================================
-- Storage bucket for product photos uploaded from /admin
-- ============================================================================
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product images public read" on storage.objects;
drop policy if exists "product images admin write" on storage.objects;
drop policy if exists "product images admin update" on storage.objects;
drop policy if exists "product images admin delete" on storage.objects;
create policy "product images public read" on storage.objects for select using (bucket_id = 'product-images');
create policy "product images admin write" on storage.objects for insert with check (bucket_id = 'product-images' and public.is_admin());
create policy "product images admin update" on storage.objects for update using (bucket_id = 'product-images' and public.is_admin());
create policy "product images admin delete" on storage.objects for delete using (bucket_id = 'product-images' and public.is_admin());
