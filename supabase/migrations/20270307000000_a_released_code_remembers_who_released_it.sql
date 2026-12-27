-- ============================================================================
-- A released code remembers who released it
-- ----------------------------------------------------------------------------
-- Releasing a buck clears its owner and gives it a fresh code, and the code was
-- shown once, on a wallet row the next refresh removed. Nothing could show it
-- again: `created_by` still named whoever minted the buck in the first place,
-- often an operator, so the person holding the present could not read its row.
--
-- So releasing now sets `created_by`, which is true - they made this code - and
-- which the select policy already reads. It also stops the previous maker from
-- reading a code somebody else released.
--
-- The caller check is the one 20270303000000 gave spending and claiming. It is
-- needed here more than it was: a releaser can now see the row after somebody
-- redeems it, owner and id included, and without the check that is everything
-- needed to release it again in the new owner's name and take it back.
-- ============================================================================

create or replace function public.gift_skin_voucher(
  p_voucher_id uuid,
  p_user_id    uuid,
  p_code       text
)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and p_user_id is distinct from auth.uid() then
    return 'forbidden';
  end if;

  update public.skin_vouchers
     set owner_id = null,
         redeemed_at = null,
         source = 'gift',
         created_by = p_user_id,
         code = upper(btrim(p_code))
   where id = p_voucher_id
     and owner_id = p_user_id
     and spent_at is null;

  if not found then
    return 'unknown';
  end if;

  return 'ok';
end $$;

revoke all on function public.gift_skin_voucher(uuid, uuid, text) from public;
grant execute on function public.gift_skin_voucher(uuid, uuid, text) to authenticated, service_role;
