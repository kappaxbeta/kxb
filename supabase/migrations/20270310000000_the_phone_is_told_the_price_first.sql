-- ============================================================================
-- The phone is told the price first
-- ----------------------------------------------------------------------------
-- The app's "make a space" screen sends a name and a URL, and prints whatever
-- sentence comes back. It has nowhere to show a price, so the first press is
-- answered with one and the second press is the yes. This is what the server
-- remembers in between - a table because two replicas answer those presses.
--
-- Service role only: a browser that could write this row could consent for
-- somebody. One row per account, overwritten by the next quote.
-- ============================================================================
create table if not exists public.space_quotes (
  user_id   uuid        primary key references auth.users (id) on delete cascade,
  slug      text        not null,
  bucks     integer     not null,
  quoted_at timestamptz not null default now()
);

alter table public.space_quotes enable row level security;
revoke all on public.space_quotes from anon, authenticated;
grant all on public.space_quotes to service_role;
