-- ============================================================================
-- A war can be put down and picked up
-- ----------------------------------------------------------------------------
-- Saved games: a whole state as JSON, kept by the player who saved it, opened
-- on any device they are signed in on, and shared with a second player by code.
-- The table behind `XpHost.saves` in `@kxb/xp`.
--
-- Not `xp_store`. That one is keyed by a project's row and holds one blob per
-- player per level, which a game that ships with the platform has no row for,
-- and which nobody picks from a list. These are keyed by the *game's name*, a
-- player has several, and each has a version so that a stale copy cannot be
-- written over a newer one.
--
-- Not events either. A save is replaced every minute, and nobody will ever ask
-- what it said nineteen saves ago.
--
-- Read through policies, written through functions: the limits (how many, how
-- big, which version, how many chairs) are about more than one row, and a
-- policy sees one. Every statement here can be run twice.
-- ============================================================================

create table if not exists public.game_saves (
  id         uuid        primary key default gen_random_uuid(),
  -- `pity-empire`. A name in the code, checked for shape and not against a list.
  game       text        not null check (game ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  owner_id   uuid        not null references auth.users (id) on delete cascade,
  name       text        not null check (char_length(name) between 1 and 60),
  note       text        not null default '' check (char_length(note) <= 200),
  data       jsonb       not null,
  version    integer     not null default 1,
  -- What lets a second player in. Null until somebody asks to share it.
  code       text        unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists game_saves_owner_idx on public.game_saves (owner_id, game, updated_at desc);

-- Everybody with a chair in a save. Its owner has chair 0, so that "may I open
-- this" is one question with one answer.
create table if not exists public.game_save_players (
  save_id    uuid        not null references public.game_saves (id) on delete cascade,
  account_id uuid        not null references auth.users (id) on delete cascade,
  seat       smallint    not null check (seat between 0 and 7),
  -- The name they had when they sat down. Never their address.
  name       text        not null check (char_length(name) between 1 and 40),
  joined_at  timestamptz not null default now(),
  primary key (save_id, account_id),
  unique (save_id, seat)
);
create index if not exists game_save_players_account_idx on public.game_save_players (account_id);

alter table public.game_saves enable row level security;
alter table public.game_save_players enable row level security;

-- ----------------------------------------------------------------------------
-- Who may read
-- ----------------------------------------------------------------------------
-- A definer function rather than a subquery: the players' policy has to ask the
-- players' table, and a policy that reads the table it guards recurses.
create or replace function public.game_save_is_mine(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.game_save_players p
    where p.save_id = p_id and p.account_id = (select auth.uid())
  );
$$;

drop policy if exists "game_saves_select" on public.game_saves;
create policy "game_saves_select" on public.game_saves for select to authenticated
  using (public.game_save_is_mine(id));

-- Deleting is for whoever made it. A second player gives up their chair instead.
drop policy if exists "game_saves_delete" on public.game_saves;
create policy "game_saves_delete" on public.game_saves for delete to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists "game_save_players_select" on public.game_save_players;
create policy "game_save_players_select" on public.game_save_players for select to authenticated
  using (public.game_save_is_mine(save_id));

-- Your own chair, and not chair 0: an owner without a chair is a save nobody can delete.
drop policy if exists "game_save_players_delete" on public.game_save_players;
create policy "game_save_players_delete" on public.game_save_players for delete to authenticated
  using (account_id = (select auth.uid()) and seat > 0);

-- No insert and no update policy on either. Those are the functions below.
revoke insert, update, truncate on public.game_saves, public.game_save_players from anon, authenticated;
revoke select, delete on public.game_saves, public.game_save_players from anon;
grant select, delete on public.game_saves, public.game_save_players to authenticated;
grant all on public.game_saves, public.game_save_players to service_role;

-- ----------------------------------------------------------------------------
-- Writing one
-- ----------------------------------------------------------------------------
-- The name somebody chose, or "Player". Internal: it reads auth.users.
create or replace function public.game_save_name(p_account uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select left(coalesce(nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''), 'Player'), 40)
  from auth.users u where u.id = p_account;
$$;

-- Refusals come back as answers and not as errors: a stale write is an ordinary
-- Tuesday for two people with one save, and the caller has to tell it from a
-- broken connection.
create or replace function public.game_save_put(
  p_game text, p_name text, p_note text, p_data jsonb, p_id uuid default null, p_version integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me   uuid := auth.uid();
  v_save public.game_saves;
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'why', 'nobody', 'message', 'Sign in to keep a save with your account.');
  end if;
  if p_data is null or octet_length(p_data::text) > 700000 then
    return jsonb_build_object('ok', false, 'why', 'size', 'message', 'That save is too big to keep.');
  end if;

  if p_id is null then
    -- One at a time per account, or two tabs could both be the fortieth.
    perform pg_advisory_xact_lock(hashtextextended('game_saves:' || v_me::text, 0));
    if (select count(*) from public.game_saves s where s.owner_id = v_me) >= 40 then
      return jsonb_build_object('ok', false, 'why', 'full', 'message', 'You have 40 saves. Delete one to make room.');
    end if;
    insert into public.game_saves (game, owner_id, name, note, data)
    values (p_game, v_me, left(btrim(p_name), 60), left(coalesce(p_note, ''), 200), p_data)
    returning * into v_save;
    insert into public.game_save_players (save_id, account_id, seat, name)
    values (v_save.id, v_me, 0, public.game_save_name(v_me));
    return jsonb_build_object('ok', true, 'id', v_save.id);
  end if;

  select * into v_save from public.game_saves s where s.id = p_id and s.game = p_game for update;
  if not found or not public.game_save_is_mine(p_id) then
    return jsonb_build_object('ok', false, 'why', 'gone', 'message', 'That save is gone.');
  end if;
  if v_save.version is distinct from p_version then
    return jsonb_build_object('ok', false, 'why', 'stale', 'message', 'This save was changed somewhere else meanwhile.');
  end if;
  update public.game_saves
  set name = left(btrim(p_name), 60), note = left(coalesce(p_note, ''), 200), data = p_data, version = version + 1, updated_at = now()
  where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end;
$$;

-- ----------------------------------------------------------------------------
-- Sharing one
-- ----------------------------------------------------------------------------
create or replace function public.game_save_share(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  -- Ten letters out of a random uuid: forty bits, which nobody types their way into.
  update public.game_saves
  set code = coalesce(code, upper(left(replace(gen_random_uuid()::text, '-', ''), 10)))
  where id = p_id and owner_id = auth.uid()
  returning code into v_code;
  if v_code is null then
    raise exception 'Only whoever made a save can share it.' using errcode = 'P0001';
  end if;
  return v_code;
end;
$$;

create or replace function public.game_save_join(p_game text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me   uuid := auth.uid();
  v_save public.game_saves;
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'why', 'nobody', 'message', 'Sign in to open a shared save.');
  end if;
  -- Locked, so that two people with one code cannot both get the last chair.
  select * into v_save from public.game_saves s
  where s.code = upper(btrim(p_code)) and s.game = p_game for update;
  if not found then
    return jsonb_build_object('ok', false, 'why', 'gone', 'message', 'No save has that code.');
  end if;
  if exists (select 1 from public.game_save_players p where p.save_id = v_save.id and p.account_id = v_me) then
    return jsonb_build_object('ok', true, 'id', v_save.id);
  end if;
  if exists (select 1 from public.game_save_players p where p.save_id = v_save.id and p.seat = 1) then
    return jsonb_build_object('ok', false, 'why', 'full', 'message', 'Both chairs in that save are taken.');
  end if;
  insert into public.game_save_players (save_id, account_id, seat, name)
  values (v_save.id, v_me, 1, public.game_save_name(v_me));
  return jsonb_build_object('ok', true, 'id', v_save.id);
end;
$$;

revoke all on function public.game_save_name(uuid) from public, anon, authenticated;
revoke all on function public.game_save_is_mine(uuid) from public, anon;
revoke all on function public.game_save_put(text, text, text, jsonb, uuid, integer) from public, anon;
revoke all on function public.game_save_share(uuid) from public, anon;
revoke all on function public.game_save_join(text, text) from public, anon;
grant execute on function public.game_save_is_mine(uuid) to authenticated, service_role;
grant execute on function public.game_save_put(text, text, text, jsonb, uuid, integer) to authenticated, service_role;
grant execute on function public.game_save_share(uuid) to authenticated, service_role;
grant execute on function public.game_save_join(text, text) to authenticated, service_role;
