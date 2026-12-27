-- ----------------------------------------------------------------------------
-- Kappa, a dragon, in twelve colours
-- ----------------------------------------------------------------------------
-- The art is `public/xp/packs/critters`, on the dummy's rig joint for joint, so
-- nothing downstream needed teaching - the same position the mech arrived in,
-- and these rows are its two migrations over again: one body with a price, and
-- eleven colours of it that are never sold apart (`variant_of`).
--
-- **Push this after the deploy, not before.** A migration and a deploy land at
-- different moments, and these rows are active: on the shelf before his files
-- are up, he is a card with a broken picture that takes real money. The price
-- is the mech's, and /ovaloffice/skins owns it from here.
-- ----------------------------------------------------------------------------
insert into public.skins (id, name, tier, price_cents, voucher_cost, backstory, active) values
  ('critters/Kappa', 'Kappa', 'skin', 300, 1,
   'Kappa hatched in the back of a toy cupboard and has been the loudest thing in every room since. The wings work, the fire is still being discussed, and the eyes follow you because he is genuinely interested.',
   true)
on conflict (id) do nothing;

insert into public.skins (id, name, tier, price_cents, voucher_cost, backstory, active, variant_of) values
  ('critters/Kappa_Blue', 'Kappa in deep-sea blue', 'skin', 0, 0,
   'Went swimming once. Came out like this and says it was on purpose.',
   true, 'critters/Kappa'),
  ('critters/Kappa_Choco', 'Kappa in chocolate', 'skin', 0, 0,
   'Smells faintly of cocoa. Will not be licked.',
   true, 'critters/Kappa'),
  ('critters/Kappa_Frost', 'Kappa in frost', 'skin', 0, 0,
   'Breathes a light drizzle. Is sensitive about it.',
   true, 'critters/Kappa'),
  ('critters/Kappa_Gold', 'Kappa in gold', 'skin', 0, 0,
   'Sat on the hoard too long and some of it stuck.',
   true, 'critters/Kappa'),
  ('critters/Kappa_Green', 'Kappa in green', 'skin', 0, 0,
   'The classic. Asks that you mention it is the classic.',
   true, 'critters/Kappa'),
  ('critters/Kappa_Midnight', 'Kappa in midnight', 'skin', 0, 0,
   'Only comes out at night, mostly for snacks.',
   true, 'critters/Kappa'),
  ('critters/Kappa_Mint', 'Kappa in mint', 'skin', 0, 0,
   'Extremely fresh. Has been told.',
   true, 'critters/Kappa'),
  ('critters/Kappa_Orange', 'Kappa in orange', 'skin', 0, 0,
   'Practised breathing fire indoors.',
   true, 'critters/Kappa'),
  ('critters/Kappa_Pink', 'Kappa in pink', 'skin', 0, 0,
   'Fearsome. Say it back.',
   true, 'critters/Kappa'),
  ('critters/Kappa_Purple', 'Kappa in purple', 'skin', 0, 0,
   'Royal on the mother''s side, allegedly.',
   true, 'critters/Kappa'),
  ('critters/Kappa_Toxic', 'Kappa in toxic green', 'skin', 0, 0,
   'Do not ask what he ate.',
   true, 'critters/Kappa')
on conflict (id) do nothing;
