-- ============================================================================
-- One space is yours, and the next one costs bucks
-- ----------------------------------------------------------------------------
-- There are no plans any more. Every space has the whole product, an account
-- owns one for nothing, and another one is bought once with bucks out of the
-- wallet that already buys skins.
--
-- Two things live here: what a space costs (an operator's decision, edited at
-- /ovaloffice/pricing) and the purchase itself.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- The price
-- ----------------------------------------------------------------------------
-- One row, held to one by its own primary key. Not a valued feature flag: those
-- numbers are caps where "off" means unlimited, and a price that is off means
-- the opposite - nobody can buy one.
-- ----------------------------------------------------------------------------
create table if not exists public.space_sales (
  id         boolean     primary key default true check (id),
  on_sale    boolean     not null default true,
  bucks      integer     not null default 1 check (bucks between 1 and 50),
  updated_at timestamptz not null default now()
);

insert into public.space_sales (id) values (true) on conflict (id) do nothing;

alter table public.space_sales enable row level security;

-- Everybody may read it: the landing page quotes it to somebody signed out.
-- There is no write policy - the backoffice action writes as the service role.
drop policy if exists space_sales_select on public.space_sales;
create policy space_sales_select on public.space_sales for select using (true);

grant select on public.space_sales to anon, authenticated;
grant all on public.space_sales to service_role;

-- ----------------------------------------------------------------------------
-- What a spent buck bought, when it was not a skin
-- ----------------------------------------------------------------------------
-- No foreign key: the bucks are taken before the space has a row anywhere.
-- ----------------------------------------------------------------------------
alter table public.skin_vouchers add column if not exists spent_on_space uuid;

comment on column public.skin_vouchers.spent_on_space is
  'The space this buck bought. Null for a buck spent on a skin, or not spent.';

create index if not exists skin_vouchers_space_idx
  on public.skin_vouchers (spent_on_space) where spent_on_space is not null;

-- ----------------------------------------------------------------------------
-- Buying one
-- ----------------------------------------------------------------------------
-- `p_bucks` is the price the buyer was shown. It is compared with the price in
-- force rather than trusted, so a price changed while a form was open is a
-- question asked again and never a surprise.
--
-- Service role only. The server has already worked out that this space is not
-- the free one, and the same function open to a browser would let somebody burn
-- their bucks on a uuid that is nothing.
-- ----------------------------------------------------------------------------
create or replace function public.buy_space(
  p_user_id   uuid,
  p_tenant_id uuid,
  p_bucks     integer
)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_sale public.space_sales%rowtype;
  v_ids  uuid[];
begin
  select * into v_sale from public.space_sales where id;

  if not found or not v_sale.on_sale then
    return 'closed';
  end if;

  if v_sale.bucks is distinct from p_bucks then
    return 'changed';
  end if;

  select array_agg(id) into v_ids from (
    select id
      from public.skin_vouchers
     where owner_id = p_user_id and spent_at is null
     order by created_at
     limit v_sale.bucks
       for update
  ) picked;

  if coalesce(array_length(v_ids, 1), 0) < v_sale.bucks then
    return 'short';
  end if;

  update public.skin_vouchers
     set spent_at = now(), spent_on_space = p_tenant_id
   where id = any (v_ids);

  return 'ok';
end $$;

-- ----------------------------------------------------------------------------
-- Giving the bucks back when the space never happened
-- ----------------------------------------------------------------------------
-- Refuses once the space has an event. A request can fail after its write has
-- landed, and refunding then would hand over the space and the bucks both.
-- ----------------------------------------------------------------------------
create or replace function public.refund_space(
  p_user_id   uuid,
  p_tenant_id uuid
)
returns boolean
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.events where tenant_id = p_tenant_id) then
    return false;
  end if;

  update public.skin_vouchers
     set spent_at = null, spent_on_space = null
   where owner_id = p_user_id and spent_on_space = p_tenant_id;

  return found;
end $$;

revoke all on function public.buy_space(uuid, uuid, integer) from public, anon, authenticated;
revoke all on function public.refund_space(uuid, uuid) from public, anon, authenticated;
grant execute on function public.buy_space(uuid, uuid, integer) to service_role;
grant execute on function public.refund_space(uuid, uuid) to service_role;
