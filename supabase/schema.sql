-- ============================================================================
-- VAYRO — Supabase schema
-- Run this once in Supabase → SQL Editor → New query → paste → Run.
-- Then run supabase/seed.sql the same way.
-- Safe to re-run: it drops and recreates the VAYRO tables (NOT your auth users).
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------- clean slate (re-runnable) ----------
drop table if exists public.analytics_events cascade;
drop table if exists public.checkout_drafts cascade;
drop table if exists public.promo_codes cascade;
drop view if exists public.product_ratings;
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
  image text not null default '',
  announced_at timestamptz,        -- "it's live" email sent
  early_announced_at timestamptz   -- members' early-access email sent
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
  promo_code text,
  discount numeric(12,2) not null default 0,
  tracking_number text check (tracking_number is null or length(tracking_number) <= 80),
  tracking_url text check (tracking_url is null or tracking_url ~* '^https://'),
  shipped_email_sent boolean not null default false,
  review_request_sent boolean not null default false,
  expired boolean not null default false,  -- unpaid card order timed out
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
create index orders_pending_created on public.orders (created_at) where status = 'pending';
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
  unsubscribe_token uuid not null default gen_random_uuid(),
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
  v_code text := nullif(upper(trim(coalesce(p_order ->> 'promo_code', ''))), '');
begin
  if v_code is not null then
    update public.promo_codes set uses = uses + 1
      where code = v_code and active
        and (max_uses is null or uses < max_uses)
        and (starts_at is null or starts_at <= now())
        and (ends_at is null or ends_at >= now());
    if not found then raise exception 'PROMO_INVALID:%', v_code; end if;
  end if;

  insert into public.orders (user_id, email, phone, full_name, region, currency, locale, subtotal, shipping, total,
                             payment_provider, payment_method, notes, shipping_address, promo_code, discount)
  values (
    nullif(p_order ->> 'user_id', '')::uuid, p_order ->> 'email', p_order ->> 'phone', p_order ->> 'full_name',
    p_order ->> 'region', p_order ->> 'currency', coalesce(p_order ->> 'locale', 'en'),
    (p_order ->> 'subtotal')::numeric, (p_order ->> 'shipping')::numeric, (p_order ->> 'total')::numeric,
    p_order ->> 'payment_provider', p_order ->> 'payment_method', p_order ->> 'notes', p_order -> 'shipping_address',
    v_code, coalesce((p_order ->> 'discount')::numeric, 0)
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

  -- They bought: no "you left something behind" email.
  update public.checkout_drafts set converted_at = now() where email = lower(v_order.email);

  return jsonb_build_object('id', v_order.id, 'order_number', v_order.order_number, 'public_token', v_order.public_token);
end;
$$;

-- Put stock back for a cancelled / failed order (runs once per order), and its promo-code use.
create or replace function public.release_order_stock(p_order_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_released boolean; v_code text;
begin
  select stock_released, promo_code into v_released, v_code from public.orders where id = p_order_id for update;
  if v_released is null or v_released then return; end if;
  if not (public.is_admin() or auth.role() = 'service_role') then raise exception 'not allowed'; end if;
  update public.product_stock s set quantity = s.quantity + i.quantity
    from public.order_items i
    where i.order_id = p_order_id and s.product_id = i.product_id and s.size = i.size;
  if v_code is not null then update public.promo_codes set uses = greatest(uses - 1, 0) where code = v_code; end if;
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

-- ============================================================================
-- Promo codes, ratings, saved bags, order tracking, analytics, expiring card orders
-- (also in supabase/migrations/20261215_store_improvements.sql for existing databases)
-- ============================================================================

-- ---------- promo codes ----------
create table if not exists public.promo_codes (
  code text primary key check (code ~ '^[A-Z0-9_-]{3,30}$'),
  kind text not null check (kind in ('percent','amount','free_shipping')),
  percent int check (percent between 1 and 90),
  amounts jsonb not null default '{}'::jsonb,        -- kind = amount: {"EGP": 200, "USD": 10}
  min_subtotal jsonb not null default '{}'::jsonb,   -- optional minimum per currency: {"EGP": 2000}
  starts_at timestamptz,
  ends_at timestamptz,
  max_uses int check (max_uses is null or max_uses > 0),
  uses int not null default 0,
  active boolean not null default true,
  note text check (note is null or length(note) <= 200),
  created_at timestamptz not null default now(),
  check (kind <> 'percent' or percent is not null)
);
alter table public.promo_codes enable row level security;
drop policy if exists "promo admin" on public.promo_codes;
create policy "promo admin" on public.promo_codes for all using (public.is_admin()) with check (public.is_admin());

-- Shoppers check a code at checkout. Says only whether it works and what it gives.
create or replace function public.check_promo(p_code text, p_currency text, p_subtotal numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v public.promo_codes;
begin
  perform public.check_rate('promo', 20, 600);
  select * into v from public.promo_codes where code = upper(trim(coalesce(p_code, '')));
  if not found or not v.active
     or (v.starts_at is not null and v.starts_at > now())
     or (v.ends_at is not null and v.ends_at < now())
     or (v.max_uses is not null and v.uses >= v.max_uses)
     or (v.kind = 'amount' and (v.amounts ->> p_currency) is null) then
    return jsonb_build_object('valid', false, 'reason', 'invalid');
  end if;
  if (v.min_subtotal ->> p_currency) is not null and p_subtotal < (v.min_subtotal ->> p_currency)::numeric then
    return jsonb_build_object('valid', false, 'reason', 'minimum', 'minimum', (v.min_subtotal ->> p_currency)::numeric);
  end if;
  return jsonb_build_object('valid', true, 'code', v.code, 'kind', v.kind, 'percent', v.percent,
                            'amount', (v.amounts ->> p_currency)::numeric, 'minimum', (v.min_subtotal ->> p_currency)::numeric);
end;
$$;
revoke all on function public.check_promo(text, text, numeric) from public;
grant execute on function public.check_promo(text, text, numeric) to anon, authenticated;

-- ---------- star ratings (approved reviews only) ----------
create or replace view public.product_ratings with (security_invoker = true) as
  select product_id, round(avg(rating)::numeric, 2)::float8 as average, count(*)::int as count
  from public.reviews where status = 'approved' group by product_id;
grant select on public.product_ratings to anon, authenticated;

-- ---------- saved bags ("you left something behind") ----------
create table if not exists public.checkout_drafts (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(),
  email text not null unique check (length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 30 and pg_column_size(items) < 8000),
  locale text not null default 'en' check (locale in ('en','ar')),
  region text not null default 'EG' check (length(region) <= 4),
  updated_at timestamptz not null default now(),
  emailed_at timestamptz,
  converted_at timestamptz,
  unsubscribed boolean not null default false
);
alter table public.checkout_drafts enable row level security;
drop policy if exists "drafts admin read" on public.checkout_drafts;
create policy "drafts admin read" on public.checkout_drafts for select using (public.is_admin());

create or replace function public.save_checkout_draft(p_email text, p_items jsonb, p_locale text, p_region text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_known boolean;
  v_row public.checkout_drafts;
begin
  if v_email = '' then return; end if;
  perform public.check_rate('draft', 30, 600);
  -- Also limit per address, not only per visitor: one person cannot keep
  -- rewriting a stranger's saved bag from different connections.
  if not public.hit_rate_limit_for('draft-email:' || md5(v_email), 5, 3600) then return; end if;

  -- An address is "ours" when it signed in, ordered, or joined the list itself.
  v_known := (auth.uid() is not null and exists (select 1 from auth.users u where u.id = auth.uid() and lower(u.email) = v_email))
          or exists (select 1 from public.orders o where lower(o.email) = v_email)
          or exists (select 1 from public.newsletter_signups n where n.email = v_email);

  select * into v_row from public.checkout_drafts where email = v_email;

  if v_row.email is null then
    insert into public.checkout_drafts (email, items, locale, region)
    values (v_email, p_items, coalesce(p_locale, 'en'), coalesce(p_region, 'EG'));
    return;
  end if;

  -- Anyone can type any address into a checkout, so an address we have never
  -- heard from gets ONE reminder in its life: once it has been emailed, or has
  -- bought, this function will not revive it. That caps what a stranger can do
  -- to someone else's inbox at a single message.
  if not v_known and (v_row.emailed_at is not null or v_row.converted_at is not null) then return; end if;

  update public.checkout_drafts set
    items = p_items,
    locale = coalesce(p_locale, 'en'),
    region = coalesce(p_region, 'EG'),
    updated_at = now(),
    -- Only a customer we recognise starts a fresh bag after buying.
    converted_at = case when v_known then null else v_row.converted_at end
  where email = v_email;
end;
$$;

-- The link in the email brings the bag back. Returns only the items.
create or replace function public.get_checkout_draft(p_token uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  perform public.check_rate('draft-read', 30, 600);
  select jsonb_build_object('items', items, 'region', region) into v from public.checkout_drafts where token = p_token;
  return v;
end;
$$;

-- One-click unsubscribe from the links in our emails (drop alerts and saved-bag reminders).
create or replace function public.unsubscribe(p_token uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int := 0; m int := 0;
begin
  perform public.check_rate('unsubscribe', 20, 600);
  delete from public.newsletter_signups where unsubscribe_token = p_token;
  get diagnostics n = row_count;
  update public.checkout_drafts set unsubscribed = true where token = p_token;
  get diagnostics m = row_count;
  return n + m > 0;
end;
$$;

-- ---------- guest order tracking: order number + the email used ----------
create or replace function public.track_order(p_number text, p_email text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  perform public.check_rate('track', 10, 600);
  select jsonb_build_object('order_number', order_number, 'public_token', public_token) into v
  from public.orders
  where order_number = upper(trim(coalesce(p_number, ''))) and lower(email) = lower(trim(coalesce(p_email, '')));
  return v;
end;
$$;

-- ---------- anonymous shop analytics (no cookies, no IP stored) ----------
create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  name text not null check (name in ('page_view','product_view','add_to_cart','begin_checkout','purchase','search','signup')),
  session text not null check (length(session) between 8 and 40),
  path text check (length(path) <= 200),
  product_id uuid,
  value numeric(12,2),
  currency text check (currency is null or currency in ('EGP','USD')),
  locale text check (locale is null or locale in ('en','ar')),
  referrer text check (length(referrer) <= 100),
  created_at timestamptz not null default now()
);
create index if not exists analytics_events_created on public.analytics_events (created_at);
alter table public.analytics_events enable row level security;
drop policy if exists "analytics admin read" on public.analytics_events;
create policy "analytics admin read" on public.analytics_events for select using (public.is_admin());

create or replace function public.track_event(p_name text, p_session text, p_path text, p_product_id uuid, p_value numeric, p_currency text, p_locale text, p_referrer text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.hit_rate_limit_for('event:' || public.client_key(), 300, 600) then return; end if;
  insert into public.analytics_events (name, session, path, product_id, value, currency, locale, referrer)
  values (p_name, p_session, left(p_path, 200), p_product_id, p_value, p_currency, p_locale, nullif(left(coalesce(p_referrer, ''), 100), ''));
exception when check_violation then return;  -- bad input: ignore quietly, never break the page
end;
$$;

-- Last N days in numbers for /admin (visitors = distinct sessions).
create or replace function public.analytics_summary(p_days int default 30) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when not public.is_admin() then null else jsonb_build_object(
    'visitors', (select count(distinct session) from public.analytics_events where created_at > now() - make_interval(days => p_days)),
    'funnel', (select coalesce(jsonb_object_agg(name, n), '{}'::jsonb) from (
        select name, count(distinct session) n from public.analytics_events
        where created_at > now() - make_interval(days => p_days) group by name) f),
    'top_products', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select p.name_en as name, count(*) filter (where e.name = 'product_view') as views,
               count(*) filter (where e.name = 'add_to_cart') as adds
        from public.analytics_events e join public.products p on p.id = e.product_id
        where e.created_at > now() - make_interval(days => p_days)
        group by p.name_en order by views desc limit 8) t),
    'referrers', (select coalesce(jsonb_agg(r), '[]'::jsonb) from (
        select referrer, count(distinct session) as visitors from public.analytics_events
        where created_at > now() - make_interval(days => p_days) and referrer is not null
        group by referrer order by visitors desc limit 8) r)
  ) end;
$$;

-- ---------- unpaid card orders give their stock back ----------
-- A shopper who closes the payment page never triggers a webhook. Card orders still
-- unpaid after p_minutes are cancelled and their stock and promo use are released.
create or replace function public.expire_unpaid_orders(p_minutes int default 90) returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select id from public.orders
           where status = 'pending' and payment_method = 'card' and created_at < now() - make_interval(mins => p_minutes)
           for update skip locked loop
    update public.orders set status = 'cancelled', expired = true where id = r.id;
    perform public.release_order_stock(r.id);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Emails of VAYRO Members (early access), for the early-access email. Server only.
create or replace function public.member_emails() returns table (email text, locale text)
language sql stable security definer set search_path = public as $$
  select u.email, p.locale from public.profiles p join auth.users u on u.id = p.id
  where p.early_access and u.email is not null;
$$;

-- ---------- who may call what ----------
revoke all on function public.expire_unpaid_orders(int) from public, anon, authenticated;
grant execute on function public.expire_unpaid_orders(int) to service_role;
revoke all on function public.member_emails() from public, anon, authenticated;
grant execute on function public.member_emails() to service_role;
revoke all on function public.save_checkout_draft(text, jsonb, text, text) from public;
grant execute on function public.save_checkout_draft(text, jsonb, text, text) to anon, authenticated;
revoke all on function public.get_checkout_draft(uuid) from public;
grant execute on function public.get_checkout_draft(uuid) to anon, authenticated;
revoke all on function public.unsubscribe(uuid) from public;
grant execute on function public.unsubscribe(uuid) to anon, authenticated;
revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;
revoke all on function public.track_event(text, text, text, uuid, numeric, text, text, text) from public;
grant execute on function public.track_event(text, text, text, uuid, numeric, text, text, text) to anon, authenticated;
revoke all on function public.analytics_summary(int) from public, anon;
grant execute on function public.analytics_summary(int) to authenticated;
