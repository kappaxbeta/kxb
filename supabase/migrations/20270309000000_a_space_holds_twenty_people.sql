-- ============================================================================
-- A space holds twenty people
-- ----------------------------------------------------------------------------
-- With no plans there is one number for everybody, and it is the one written in
-- the backoffice (Access & Applications, "Seat limit per space"). Twenty is also
-- the most that screen accepts - see `seat_limit` in flags/keys.ts.
--
-- Nobody is removed from a space that already holds more. It stops inviting.
-- ============================================================================

insert into public.feature_flags (key, enabled, label, value_int) values
  ('seat_limit', true, 'Seat limit per space', 20)
on conflict (key) do update
  set enabled = true, value_int = 20, updated_at = now();

update public.feature_flags
   set description = 'How many members a space may hold, counting pending invitations. Twenty at most, also when this is off.'
 where key = 'seat_limit';
