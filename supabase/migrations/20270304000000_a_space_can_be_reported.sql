-- ============================================================================
-- A space can be reported
-- ----------------------------------------------------------------------------
-- A chat message could be reported, a published world could, a blueprint
-- could - but not the place itself: the lobby you walk into, the rooms built in
-- it, the space's name. Those are user-generated too, and an app store reads
-- "a way to report objectionable content" as covering them (App Store 1.2).
--
-- Shaped like `chat_message_reports`, because it is the same job and the same
-- backoffice page reads both: who reported, which space, why, and a status an
-- admin moves on. `room_id` says which room was open when the report was made,
-- when there was one - "the space" is too big to act on without a place to
-- look first. No foreign key on it: a room deleted afterwards must not take the
-- report with it, which is exactly when the report starts to matter.
--
-- A space never learns who reported it. The select policy is the reporter's
-- own rows and the backoffice; nothing a member of the reported space can read.
-- ============================================================================

create table if not exists public.space_reports (
  id          uuid        primary key default gen_random_uuid(),
  tenant_id   uuid        not null references public.tenants_read_model (id) on delete cascade,
  room_id     uuid,
  reported_by uuid        references auth.users (id) on delete set null,
  reason      text        not null check (reason in ('offensive', 'harassment', 'spam', 'other')),
  note        text        not null default '' check (length(note) <= 500),
  status      text        not null default 'open'
                check (status in ('open', 'resolved', 'dismissed')),
  resolved_by uuid        references auth.users (id) on delete set null,
  resolved_at timestamptz,
  created_at  timestamptz not null default now()
);

create index if not exists space_reports_open_idx
  on public.space_reports (status, created_at desc);

-- One open report per person per space: pressing it twice is one complaint.
create unique index if not exists space_reports_one_open_per_reporter_idx
  on public.space_reports (tenant_id, reported_by)
  where status = 'open';

alter table public.space_reports enable row level security;

-- Members may report the space they are in. `is_tenant_member`, like the chat
-- reports: a guest writes nothing durable, and a report is durable.
create policy "space_reports_insert_own"
  on public.space_reports for insert
  to authenticated
  with check (
    reported_by = (select auth.uid())
    and public.is_tenant_member(tenant_id)
  );

create policy "space_reports_select_own"
  on public.space_reports for select
  to authenticated
  using (reported_by = (select auth.uid()));

create policy "space_reports_admin_all"
  on public.space_reports for all
  to authenticated
  using (public.is_backoffice_admin())
  with check (public.is_backoffice_admin());
