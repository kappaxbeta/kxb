-- ============================================================================
-- A notice on the pinwall can be reported
-- ----------------------------------------------------------------------------
-- The board is the space's front page, and anybody who can post there can put
-- something on it that somebody else should not have to look at. Chat lines
-- could be reported since 20260816000000; notices could not. App Store 1.2
-- asks for a report on user-generated content, and the phone shows the board.
--
-- The same pair as chat - a report queue and a takedown list - with two
-- differences, both on purpose:
--
--   * **No foreign key to `board_posts_read_model`.** It is a projection: a
--     `resetProjection` truncates and replays it, and a cascade would delete
--     every report about the board the moment that happened. `content_reports`
--     made the same call for the same reason.
--   * **The words are copied into the report.** A notice can be edited or
--     deleted by its author after it was reported, and a queue that showed the
--     current text would show an admin the cleaned-up version. `body` is what
--     the reporter saw.
--
-- Hiding is filtered where the board is listed (`listBoardPosts`), not in the
-- read model's select policy. The projector writes reactions and edits onto
-- that table as the caller, and a row it could no longer see is an event it
-- would silently fail to apply - the hole 20261216000000 had to repair.
-- ============================================================================

create table if not exists public.board_post_reports (
  id          uuid        primary key default gen_random_uuid(),
  post_id     uuid        not null,
  tenant_id   uuid        references public.tenants_read_model (id) on delete set null,
  reported_by uuid        references auth.users (id) on delete set null,
  reason      text        not null,
  /** The notice's words when it was reported. See the header. */
  body        text,
  status      text        not null default 'open'
                check (status in ('open', 'upheld', 'dismissed')),
  resolved_by uuid        references auth.users (id) on delete set null,
  resolved_at timestamptz,
  created_at  timestamptz not null default now()
);

create index if not exists board_post_reports_open_idx
  on public.board_post_reports (status, created_at desc);

create index if not exists board_post_reports_post_idx
  on public.board_post_reports (post_id);

-- Twice from one person is one complaint, as for chat and worlds.
create unique index if not exists board_post_reports_one_open_per_reporter_idx
  on public.board_post_reports (post_id, reported_by)
  where status = 'open';

alter table public.board_post_reports enable row level security;

-- Members report and read back their own; a guest writes nothing durable.
create policy "board_post_reports_insert_own"
  on public.board_post_reports for insert
  to authenticated
  with check (
    reported_by = (select auth.uid())
    and public.is_tenant_member(tenant_id)
  );

create policy "board_post_reports_select_own"
  on public.board_post_reports for select
  to authenticated
  using (reported_by = (select auth.uid()));

create policy "board_post_reports_admin_all"
  on public.board_post_reports for all
  to authenticated
  using (public.is_backoffice_admin())
  with check (public.is_backoffice_admin());

-- ----------------------------------------------------------------------------
-- Takedowns
-- ----------------------------------------------------------------------------
-- Readable by every signed-in caller, because the board query runs as the
-- caller and has to know which notices to leave out. A takedown is not a
-- secret; it is the reason a notice went away. Only the post id is consulted.
create table if not exists public.hidden_board_posts (
  post_id    uuid        primary key,
  reason     text        not null,
  hidden_by  uuid        references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.hidden_board_posts enable row level security;

create policy "hidden_board_posts_select"
  on public.hidden_board_posts for select
  to authenticated
  using (true);

create policy "hidden_board_posts_admin_write"
  on public.hidden_board_posts for all
  to authenticated
  using (public.is_backoffice_admin())
  with check (public.is_backoffice_admin());
