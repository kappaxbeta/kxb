-- ============================================================================
-- Where the platform puts things on a gamepad
-- ============================================================================
-- Every game says in code which button does what, and a document can say
-- otherwise in its `pad` block. This is where an operator says otherwise: once
-- for every game, and once for one game. The player's own changes still go over
-- all of it and never come here - they live in their browser.
--
-- A table of its own and not a column on `builtin_xps`: the general row belongs
-- to no level, the cafe and the house have no document, and putting a whole
-- document in over a shipped one to move a single button would freeze that level
-- at today's version.
-- ============================================================================

create table if not exists public.gamepad_layouts (
  /** What the game keeps its buttons under, or `all` for every game. */
  game        text primary key check (game ~ '^[a-z0-9][a-z0-9-]*$' and length(game) <= 80),

  /**
   * Action to button, and only what differs. For `all`, button to button.
   * Checked in full by `layout-actions.ts`, and read again by `movedOf`, which
   * drops whatever is not a button.
   */
  moved       jsonb not null check (jsonb_typeof(moved) = 'object'),

  updated_by  uuid references auth.users (id) on delete set null,
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

alter table public.gamepad_layouts enable row level security;

-- Anybody, signed in or not: the arcade is a public page and its games take a pad.
create policy "gamepad_layouts_select"
  on public.gamepad_layouts for select
  to anon, authenticated
  using (true);

-- No policy for writing, for the reason `builtin_xps` gives: the only writer is a
-- server action behind `requireBackofficeSection('gamepad', 'write')`, with the
-- service role.
