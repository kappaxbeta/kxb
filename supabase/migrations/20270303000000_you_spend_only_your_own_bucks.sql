-- ============================================================================
-- You spend only your own bucks
-- ----------------------------------------------------------------------------
-- `spend_skin_vouchers` and `claim_free_skin` are SECURITY DEFINER, granted to
-- `authenticated`, and take the account to act for as `p_user_id`. Neither
-- checked it. So any signed-in person could call them over PostgREST with
-- somebody else's id: spend that person's bucks on a skin they never chose, or
-- drop a free skin into their account. Nothing was stolen - the skin went to
-- the wallet that paid - but a buck spent without its owner's say is a buck
-- taken from them.
--
-- The web shop (`spendVouchersOnSkin`, `claimFreeSkin`) and the phone route
-- (`/api/m/v1/me/bucks/spend`) always pass the caller's own id, so this
-- changes nothing they do. It closes the door they never used.
--
-- The rule: a signed-in caller may only act for themself. The service role
-- has no `auth.uid()` and keeps acting for anyone, because a server deciding
-- on somebody's behalf (a webhook, the backoffice) is the reason the parameter
-- exists at all. A refusal is a status word like every other answer here -
-- 'forbidden' - rather than an exception, matching how callers read these.
--
-- The bodies are otherwise exactly those of
-- 20270112000000_a_price_of_nothing_is_not_a_shortfall.sql and
-- 20270111000000_a_free_skin_is_taken_not_bought.sql.
-- ============================================================================

create or replace function public.spend_skin_vouchers(
  p_skin_id text,
  p_user_id uuid
)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_skin public.skins%rowtype;
  v_ids  uuid[];
begin
  if auth.uid() is not null and p_user_id is distinct from auth.uid() then
    return 'forbidden';
  end if;

  select * into v_skin from public.skins where id = p_skin_id;

  if not found then
    return 'unknown_skin';
  end if;

  if not v_skin.active then
    return 'inactive';
  end if;

  if exists (
    select 1 from public.skin_ownership o
    where o.user_id = p_user_id and o.skin_id = p_skin_id
  ) then
    return 'owned';
  end if;

  -- Nothing to take, so nothing is taken. `via` is 'purchase' rather than
  -- 'voucher' for the plain reason that no voucher was spent - the same word
  -- `claim_free_skin` writes, so the two doors leave one kind of record.
  if v_skin.voucher_cost <= 0 then
    insert into public.skin_ownership (user_id, skin_id, via)
    values (p_user_id, p_skin_id, 'purchase')
    on conflict do nothing;
    return 'ok';
  end if;

  select array_agg(id) into v_ids from (
    select id
      from public.skin_vouchers
     where owner_id = p_user_id and spent_at is null
     order by created_at
     limit v_skin.voucher_cost
       for update
  ) picked;

  if v_ids is null or array_length(v_ids, 1) < v_skin.voucher_cost then
    return 'short';
  end if;

  update public.skin_vouchers
     set spent_at = now(), spent_on = p_skin_id
   where id = any (v_ids);

  insert into public.skin_ownership (user_id, skin_id, via)
  values (p_user_id, p_skin_id, 'voucher')
  on conflict do nothing;

  return 'ok';
end $$;

revoke all on function public.spend_skin_vouchers(text, uuid) from public;
grant execute on function public.spend_skin_vouchers(text, uuid) to authenticated, service_role;

create or replace function public.claim_free_skin(
  p_skin_id text,
  p_user_id uuid
)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_skin public.skins%rowtype;
begin
  if auth.uid() is not null and p_user_id is distinct from auth.uid() then
    return 'forbidden';
  end if;

  select * into v_skin from public.skins where id = p_skin_id;

  if not found then
    return 'unknown_skin';
  end if;

  if not v_skin.active then
    return 'inactive';
  end if;

  if exists (
    select 1 from public.skin_ownership o
    where o.user_id = p_user_id and o.skin_id = p_skin_id
  ) then
    return 'owned';
  end if;

  -- Free in every currency the shelf quotes, and never a super: a super at
  -- price 0 still costs two of whatever the wallet holds, and a skin at zero
  -- cents that still wants a buck is free only where you are standing.
  if v_skin.tier <> 'skin' or v_skin.price_cents <> 0 or v_skin.voucher_cost <> 0 then
    return 'not_free';
  end if;

  insert into public.skin_ownership (user_id, skin_id, via)
  values (p_user_id, p_skin_id, 'purchase')
  on conflict do nothing;

  return 'ok';
end $$;

revoke all on function public.claim_free_skin(text, uuid) from public;
grant execute on function public.claim_free_skin(text, uuid) to authenticated, service_role;
