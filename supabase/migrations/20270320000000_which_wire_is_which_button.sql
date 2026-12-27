-- ============================================================================
-- How a joystick is wired
-- ----------------------------------------------------------------------------
-- A browser knows which button is which on most gamepads. An arcade cabinet's
-- joystick it does not: it gives numbers, in the order somebody soldered them.
-- One row is one joystick, or the one with an empty `match` for every joystick
-- nobody has named. No row is the order most of them come in.
--
-- Apart from `gamepad_layouts`, which says what a button does: that is about a
-- game, and this is about a thing on a desk.
-- ============================================================================

create table if not exists public.joystick_wirings (
  id          text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,79}$'),

  /** Read by `packages/gamepad/src/wiring.ts`, which drops what makes no sense. */
  wiring      jsonb not null check (jsonb_typeof(wiring) = 'object' and pg_column_size(wiring) < 8192),

  updated_by  uuid references auth.users (id) on delete set null,
  updated_at  timestamptz not null default now()
);

alter table public.joystick_wirings enable row level security;

-- Anybody, signed in or not, as for `gamepad_layouts`. But not who wrote it.
create policy "joystick_wirings_select"
  on public.joystick_wirings for select
  to anon, authenticated
  using (true);

revoke all on public.joystick_wirings from anon, authenticated;
grant select (id, wiring) on public.joystick_wirings to anon, authenticated;

-- No policy for writing: a server action behind
-- `requireBackofficeSection('gamepad', 'write')`, with the service role.
