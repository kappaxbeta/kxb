-- ============================================================================
-- A buck can be bought in the App Store or Google Play
-- ----------------------------------------------------------------------------
-- The phone app sells bucks through In-App Purchase, because skins and bucks
-- are digital goods and both stores require their own billing for those
-- (App Store 3.1.1, Play's payments policy). A Stripe sheet with Apple Pay on
-- it would be rejected. So a bought buck now has a second place it can come
-- from, and it still says `source = 'purchase'`: it *is* a purchase, and a
-- report counting money in should not miss the half of it that came through
-- a store.
--
-- What changes is the idempotency key. A Stripe buck is keyed by session and
-- position; a store buck is keyed by store, the store's own transaction id
-- and position, for the same reason: the phone may send one receipt twice
-- (a retry after a timeout, an unfinished transaction replayed on the next
-- launch), every attempt mints fresh codes, and the numbering 1..n within
-- the transaction is what a second attempt collides with.
--
-- Three columns rather than reusing `stripe_session_id` with a prefix: a
-- column named for Stripe that holds Apple ids is a column the next person
-- reads wrong.
-- ============================================================================

alter table public.skin_vouchers
  add column if not exists store text
    check (store in ('apple', 'google'));

alter table public.skin_vouchers
  add column if not exists store_transaction_id text;

alter table public.skin_vouchers
  add column if not exists store_seq integer;

comment on column public.skin_vouchers.store is
  'Which app store sold this buck, for an In-App Purchase. Null for every buck '
  'that came from Stripe, a plan, a gift, a promo or the backoffice.';

comment on column public.skin_vouchers.store_transaction_id is
  'The store''s own id for the purchase: Apple''s transactionId, Google''s orderId. '
  'With store_seq, the idempotency key for a replayed receipt.';

-- Partial for the same reason the Stripe pair is: every buck that was not
-- bought in a store has no transaction, and a plain unique index would let
-- exactly one of those exist.
create unique index if not exists skin_vouchers_store_transaction_idx
  on public.skin_vouchers (store, store_transaction_id, store_seq)
  where store_transaction_id is not null;
