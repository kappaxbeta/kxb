-- ============================================================================
-- A member can moderate, and be timed out
-- ----------------------------------------------------------------------------
-- Two facts about a member, folded from the tenant stream like membership
-- itself, by the same SECURITY DEFINER trigger and for the same reason: both
-- decide who may do what, so nobody may write them but the log.
--
--   * `tenant_moderators` - a member with the moderator's powers (time people
--     out, take chat lines down). A power on top of `member`, deliberately not
--     a fourth role: `tenant_role()` and every policy that asks it are left
--     exactly as they were. See src/domain/tenants/moderation.ts.
--   * `tenant_timeouts` - kept out of the space until `until`. Expired rows
--     are harmless and left in place: every reader asks `until > now()`, and a
--     new timeout overwrites the row. `resolveTenant` is the door that reads it,
--     on the web and the phone alike.
--
-- Readable by: moderators, by any member of the space (it is who to ask);
-- a timeout, by the person timed out and by those who may lift it. Written by
-- nobody but the trigger.
-- ============================================================================

create table public.tenant_moderators (
  tenant_id  uuid not null,
  user_id    uuid not null,
  granted_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

create table public.tenant_timeouts (
  tenant_id    uuid not null,
  user_id      uuid not null,
  until        timestamptz not null,
  reason       text,
  timed_out_by uuid,
  timed_out_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

alter table public.tenant_moderators enable row level security;
alter table public.tenant_timeouts enable row level security;

grant select on public.tenant_moderators to authenticated;
grant select on public.tenant_timeouts to authenticated;

create policy "members see who moderates"
  on public.tenant_moderators for select
  to authenticated
  using (public.tenant_role(tenant_id) in ('owner', 'admin', 'member'));

create policy "a timeout is seen by its subject and by who may lift it"
  on public.tenant_timeouts for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.tenant_role(tenant_id) in ('owner', 'admin')
    or exists (
      select 1
        from public.tenant_moderators m
       where m.tenant_id = tenant_timeouts.tenant_id
         and m.user_id = (select auth.uid())
    )
  );

/**
 * The trigger, as 20270102000000 left it, with the three new events and the
 * clean-up on leaving. Re-declared whole because a function is replaced whole.
 */
create or replace function public.sync_tenant_authorization()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_key text;
begin
  case new.type
    -- -----------------------------------------------------------------------
    -- The space itself
    -- -----------------------------------------------------------------------
    when 'TenantCreated' then
      insert into public.tenants_read_model
        (id, slug, name, archived, created_at, updated_at, version)
      values (
        -- The tenant's stream id is the tenant id.
        new.stream_id,
        new.data ->> 'slug',
        new.data ->> 'name',
        false,
        new.created_at,
        new.created_at,
        new.version
      )
      on conflict (id) do update
        set slug       = excluded.slug,
            name       = excluded.name,
            updated_at = excluded.updated_at,
            version    = excluded.version;

    when 'TenantRenamed' then
      update public.tenants_read_model
         set name       = new.data ->> 'name',
             updated_at = new.created_at,
             version    = new.version
       where id = new.stream_id;

    when 'TenantArchived' then
      update public.tenants_read_model
         set archived   = true,
             updated_at = new.created_at,
             version    = new.version
       where id = new.stream_id;

    when 'LoungePublicitySet' then
      update public.tenants_read_model
         set is_public_lounge = (new.data ->> 'isPublic')::boolean,
             updated_at       = new.created_at,
             version          = new.version
       where id = new.stream_id;

    when 'LoungeModeSet' then
      update public.tenants_read_model
         set lounge_mode = new.data ->> 'mode',
             updated_at  = new.created_at,
             version     = new.version
       where id = new.stream_id;

    when 'ChatEnabledSet' then
      update public.tenants_read_model
         set chat_enabled = (new.data ->> 'enabled')::boolean,
             updated_at   = new.created_at,
             version      = new.version
       where id = new.stream_id;

    /**
     * One statement, where the projection needed three.
     *
     * `||` on jsonb merges at the top level, which is exactly the semantics the
     * TypeScript spread had, and it reads the current value inside the same
     * UPDATE - so two capabilities set in the same transaction cannot overwrite
     * each other the way a select-then-write pair could.
     */
    when 'SpaceCapabilitySet' then
      update public.tenants_read_model
         set capabilities = capabilities
                            || jsonb_build_object(
                                 new.data ->> 'capability',
                                 (new.data ->> 'enabled')::boolean
                               ),
             updated_at   = new.created_at,
             version      = new.version
       where id = new.stream_id;

    -- -----------------------------------------------------------------------
    -- Membership and invitations, unchanged from 20261230000000
    -- -----------------------------------------------------------------------
    when 'MemberJoined' then
      insert into public.tenant_members (tenant_id, user_id, role, joined_at)
      values (
        new.tenant_id,
        (new.data ->> 'userId')::uuid,
        new.data ->> 'role',
        new.created_at
      )
      on conflict (tenant_id, user_id) do update
        set role = excluded.role;

    when 'MemberInvited' then
      v_key := new.data ->> 'invitee';

      insert into public.tenant_invitations
        (tenant_id, invitee_key, invited_user_id, role, invited_by, invited_at)
      values (
        new.tenant_id,
        v_key,
        -- Only the `user:` shape names an account. The other two are addressed
        -- to somebody who may not have one.
        case
          when v_key like 'user:%' then substring(v_key from 6)::uuid
          else null
        end,
        new.data ->> 'role',
        new.actor_id,
        new.created_at
      )
      on conflict (tenant_id, invitee_key) do update
        set role       = excluded.role,
            invited_by = excluded.invited_by,
            invited_at = excluded.invited_at;

    when 'InvitationAccepted' then
      insert into public.tenant_members (tenant_id, user_id, role, joined_at)
      values (
        new.tenant_id,
        (new.data ->> 'userId')::uuid,
        new.data ->> 'role',
        new.created_at
      )
      on conflict (tenant_id, user_id) do update
        set role = excluded.role;

      -- Membership and the invitation resolve together, in one statement pair,
      -- for the reason the previous version of this function called out: split
      -- them and the invitee is stranded mid-batch with neither.
      perform public.forget_invitation(new.tenant_id, new.data ->> 'invitee');

    when 'InvitationRevoked', 'InvitationDeclined' then
      perform public.forget_invitation(new.tenant_id, new.data ->> 'invitee');

    when 'MemberRoleChanged' then
      update public.tenant_members
         set role = new.data ->> 'role'
       where tenant_id = new.tenant_id
         and user_id = (new.data ->> 'userId')::uuid;

    when 'MemberRemoved', 'MemberLeft' then
      delete from public.tenant_members
       where tenant_id = new.tenant_id
         and user_id = (new.data ->> 'userId')::uuid;
      -- Their powers and their timeout go with them: a moderator who leaves and
      -- is invited back is a member again, and a timeout is not a ban.
      delete from public.tenant_moderators
       where tenant_id = new.tenant_id
         and user_id = (new.data ->> 'userId')::uuid;
      delete from public.tenant_timeouts
       where tenant_id = new.tenant_id
         and user_id = (new.data ->> 'userId')::uuid;

    -- -----------------------------------------------------------------------
    -- Moderators and timeouts (20270305000000)
    -- -----------------------------------------------------------------------
    when 'MemberModeratorSet' then
      if (new.data ->> 'moderator')::boolean then
        insert into public.tenant_moderators (tenant_id, user_id, granted_at)
        values (new.tenant_id, (new.data ->> 'userId')::uuid, new.created_at)
        on conflict (tenant_id, user_id) do nothing;
      else
        delete from public.tenant_moderators
         where tenant_id = new.tenant_id
           and user_id = (new.data ->> 'userId')::uuid;
      end if;

    when 'MemberTimedOut' then
      insert into public.tenant_timeouts
        (tenant_id, user_id, until, reason, timed_out_by, timed_out_at)
      values (
        new.tenant_id,
        (new.data ->> 'userId')::uuid,
        (new.data ->> 'until')::timestamptz,
        new.data ->> 'reason',
        new.actor_id,
        new.created_at
      )
      on conflict (tenant_id, user_id) do update
        set until        = excluded.until,
            reason       = excluded.reason,
            timed_out_by = excluded.timed_out_by,
            timed_out_at = excluded.timed_out_at;

    when 'MemberTimeoutLifted' then
      delete from public.tenant_timeouts
       where tenant_id = new.tenant_id
         and user_id = (new.data ->> 'userId')::uuid;

    else
      null;
  end case;

  return null;
end;
$function$;

/**
 * The table-level role check (20261230000000), with the three new events.
 *
 * Without this, every one of them is refused at the insert by the restrictive
 * `events_tenant_role_required` policy - `else false` is the default, on
 * purpose, so a new event type is refused until somebody says who may write it.
 * Re-declared whole, from 20261230000000, with only the moderation branches added.
 */
create or replace function public.tenant_event_permitted(
  p_tenant_id uuid,
  p_type      text,
  p_data      jsonb
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    -- The platform administers every space, and its writes are audited in
    -- `backoffice_audit` rather than here. Same test the permissive policy
    -- already makes, restated so this one cannot refuse what that one allows.
    when public.is_backoffice_admin() then true

    /**
     * Creation, where nobody is a member yet.
     *
     * `CreateTenant` emits two events, and the second seats the creator as
     * owner. There is no role to check because the roster does not exist, so
     * the test is the one the permissive policy already uses for this moment -
     * a space nobody else has written to - plus the requirement that the
     * person being seated is the person writing.
     *
     * `tenant_is_unclaimed()` stays true across the batch: it asks for an
     * event by somebody *else*, and both of these are mine.
     */
    when p_type = 'TenantCreated' then
      public.tenant_is_unclaimed(p_tenant_id)

    when p_type = 'MemberJoined' then
      public.tenant_is_unclaimed(p_tenant_id)
      and (p_data ->> 'userId')::uuid = (select auth.uid())

    /**
     * Answering an invitation, at the role it was actually offered at.
     *
     * The role comparison is the half that was missing. `invitation_is_mine()`
     * proves the envelope has my name on it; without `invitation_role()` the
     * contents were mine to write.
     */
    when p_type = 'InvitationAccepted' then
      (p_data ->> 'invitee') is not null
      and public.invitation_is_mine(p_tenant_id, p_data ->> 'invitee')
      and (p_data ->> 'userId')::uuid = (select auth.uid())
      and (p_data ->> 'role') is not distinct from
          public.invitation_role(p_tenant_id, p_data ->> 'invitee')

    when p_type = 'InvitationDeclined' then
      (p_data ->> 'invitee') is not null
      and public.invitation_is_mine(p_tenant_id, p_data ->> 'invitee')

    -- Leaving is the one membership change a person makes about themselves.
    -- Whether they may - the last owner may not - is the aggregate's.
    when p_type = 'MemberLeft' then
      (p_data ->> 'userId')::uuid = (select auth.uid())

    -- Ownership and the shutter: owners only, as `ChangeMemberRole` and
    -- `ArchiveTenant` already say.
    when p_type in ('MemberRoleChanged', 'TenantArchived') then
      public.tenant_role(p_tenant_id) = 'owner'

    -- Everything an admin may do. `MemberRemoved` is here rather than above
    -- because an admin may clear out members; that they may not remove an
    -- admin is a fact about the target's role and stays in the decider.
    when p_type in (
      'TenantRenamed',
      'MemberInvited',
      'InvitationRevoked',
      'MemberRemoved',
      'LoungePublicitySet',
      'LoungeModeSet',
      'ChatEnabledSet',
      'SpaceCapabilitySet'
    ) then
      public.tenant_role(p_tenant_id) = any (array['owner', 'admin'])

    /**
     * Moderation (20270305000000). Making a moderator is an admin's call, as
     * on the web; timing somebody out, or lifting it, is also a moderator's.
     * Who may act on *whom* - the ladder - is the decider's, in moderation.ts:
     * this only asks whether the writer stands anywhere on it.
     */
    when p_type = 'MemberModeratorSet' then
      public.tenant_role(p_tenant_id) = any (array['owner', 'admin'])

    when p_type in ('MemberTimedOut', 'MemberTimeoutLifted') then
      public.tenant_role(p_tenant_id) = any (array['owner', 'admin'])
      or exists (
        select 1
          from public.tenant_moderators m
         where m.tenant_id = p_tenant_id
           and m.user_id = (select auth.uid())
      )

    else false
  end;
$$;
