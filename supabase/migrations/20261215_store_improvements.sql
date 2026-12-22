-- ============================================================================
-- VAYRO — store improvements (December 2026)
-- Promo codes, star ratings, drop / restock / shipping / review emails,
-- saved bags for "you left something behind" emails, guest order tracking,
-- anonymous shop analytics, and unpaid card orders that expire.
--
-- For a database that already has supabase/schema.sql: run this file once in
-- Supabase → SQL Editor. It only adds things and is safe to run again.
-- (A fresh setup doesn't need it: schema.sql already includes all of it.)
-- ============================================================================

-- ---------- security advisor: pin the search_path of the two helper functions ----------
alter function public.touch_updated_at() set search_path = public;
alter function public.client_key() set search_path = public;

-- ---------- new columns ----------
alter table public.orders add column if not exists promo_code text;
alter table public.orders add column if not exists discount numeric(12,2) not null default 0;
alter table public.orders add column if not exists tracking_number text check (tracking_number is null or length(tracking_number) <= 80);
alter table public.orders add column if not exists tracking_url text check (tracking_url is null or tracking_url ~* '^https://');
alter table public.orders add column if not exists shipped_email_sent boolean not null default false;
alter table public.orders add column if not exists review_request_sent boolean not null default false;
alter table public.orders add column if not exists expired boolean not null default false; -- unpaid card order timed out
alter table public.drops add column if not exists announced_at timestamptz;        -- "it's live" email sent
alter table public.drops add column if not exists early_announced_at timestamptz;  -- members' early-access email sent
alter table public.newsletter_signups add column if not exists unsubscribe_token uuid not null default gen_random_uuid();
create index if not exists orders_pending_created on public.orders (created_at) where status = 'pending';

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

-- ---------- create_order / release_order_stock: now with promo codes and saved bags ----------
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

-- ---------- who may call what ----------
revoke all on function public.create_order(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_order(jsonb, jsonb) to service_role;
revoke all on function public.release_order_stock(uuid) from public, anon, authenticated;
grant execute on function public.release_order_stock(uuid) to service_role;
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
