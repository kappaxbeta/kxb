-- ============================================================================
-- A code can be worth several bucks
-- ----------------------------------------------------------------------------
-- A minted code was always exactly one buck, so "here, have five" meant sending
-- somebody five strings and having them type five strings. `bucks` is what a
-- code in flight is worth when it is redeemed.
--
-- A wallet still counts rows: one row with an owner is one buck, and spending,
-- gifting and counting all rely on it. So the worth exists only while the code
-- is in flight. Redeeming splits it into that many rows and puts the original
-- back to one, and the second check below holds that line in the table rather
-- than in the function. Without it a five-buck code could be redeemed, gifted
-- on under a fresh code, and redeemed for five again.
-- ============================================================================

alter table public.skin_vouchers
  add column if not exists bucks integer not null default 1;

alter table public.skin_vouchers
  drop constraint if exists skin_vouchers_bucks_check;
alter table public.skin_vouchers
  add constraint skin_vouchers_bucks_check check (bucks between 1 and 50);

alter table public.skin_vouchers
  drop constraint if exists skin_vouchers_held_is_one_buck;
alter table public.skin_vouchers
  add constraint skin_vouchers_held_is_one_buck check (owner_id is null or bucks = 1);

comment on column public.skin_vouchers.bucks is
  'What an unredeemed code is worth. Always 1 once somebody owns the row.';

-- The code a row was split out of. It is what keeps the backoffice log a list
-- of codes rather than a list of every buck a generous one turned into.
alter table public.skin_vouchers
  add column if not exists split_from uuid
    references public.skin_vouchers (id) on delete set null;

comment on column public.skin_vouchers.split_from is
  'The several-buck code this row came out of when it was redeemed.';

-- ----------------------------------------------------------------------------
-- Redeeming: as before, plus the rest of the bucks
-- ----------------------------------------------------------------------------
-- Same transaction and same row lock as the claim itself, so two browsers
-- pasting one code still produce one owner, and that owner gets all of it.
-- ----------------------------------------------------------------------------
create or replace function public.redeem_skin_voucher(
  p_code    text,
  p_user_id uuid
)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_voucher public.skin_vouchers%rowtype;
begin
  select * into v_voucher
    from public.skin_vouchers
   where code = upper(btrim(p_code))
   for update;

  if not found then
    return 'unknown';
  end if;

  if v_voucher.spent_at is not null then
    return 'spent';
  end if;

  if v_voucher.owner_id is not null then
    return 'taken';
  end if;

  update public.skin_vouchers
     set owner_id = p_user_id, redeemed_at = now(), bucks = 1
   where id = v_voucher.id;

  -- An empty series for a one-buck code, which is every code before this.
  insert into public.skin_vouchers
    (code, owner_id, created_by, source, redeemed_at, split_from)
  select
    public.mint_buck_code(), p_user_id, v_voucher.created_by, v_voucher.source,
    now(), v_voucher.id
    from generate_series(2, v_voucher.bucks);

  return 'ok';
end $$;

revoke all on function public.redeem_skin_voucher(text, uuid) from public;
grant execute on function public.redeem_skin_voucher(text, uuid) to authenticated, service_role;
