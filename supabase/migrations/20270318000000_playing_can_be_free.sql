-- ============================================================================
-- Playing can be free while the economy runs
-- ----------------------------------------------------------------------------
-- `economy` is all or nothing: switching it off to stop charging for a game also
-- stops the wins, the shop and the bank. This is the narrower switch.
--
-- Off, which is how everything behaved before this row existed.
-- ============================================================================

insert into public.feature_flags (key, enabled, label, description) values
  ('free_play', false, 'Free play',
   'On, nobody needs coins to play a game: starting a match takes no stake, a level''s one-time price is not charged, and a room that is a level lets everybody in without its door price. Wins still pay, a defeat still costs, and everything else keeps its price. Add a space override to do this for one space. Changes nothing where the coin economy is off, because nothing is charged there.')
on conflict (key) do nothing;
