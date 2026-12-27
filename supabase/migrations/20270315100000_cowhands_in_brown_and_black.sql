-- ----------------------------------------------------------------------------
-- Cowhands in brown and in black
-- ----------------------------------------------------------------------------
-- Two more outfits for the cowboy and the cowgirl, each worn by two people: the
-- pair from `20270315000000_four_more_bodies_on_the_shelf.sql`, and a Black
-- cowboy and cowgirl (`Deep`). All eight are a `variant_of`, so they come with
-- the skin: nobody pays a second time for who their cowhand looks like.
--
-- **Push this after the deploy, not before**, like the rows it hangs off.
-- ----------------------------------------------------------------------------
insert into public.skins (id, name, tier, price_cents, voucher_cost, backstory, active, variant_of) values
  ('western/Cowboy_Brown', 'Cowboy in brown', 'skin', 0, 0,
   'Head to toe in the colour of the road.',
   true, 'western/Cowboy'),
  ('western/Cowboy_Black', 'Cowboy in black', 'skin', 0, 0,
   'Not the villain. Gets asked in every town.',
   true, 'western/Cowboy'),
  ('western/Cowboy_BrownDeep', 'Black cowboy in brown', 'skin', 0, 0,
   'Can read a trail, a horse and most poker faces.',
   true, 'western/Cowboy'),
  ('western/Cowboy_BlackDeep', 'Black cowboy in black', 'skin', 0, 0,
   'Fastest rope in three counties, and never brings it up.',
   true, 'western/Cowboy'),
  ('western/Cowgirl_Brown', 'Cowgirl in brown', 'skin', 0, 0,
   'Broke in the boots herself. The boots remember.',
   true, 'western/Cowgirl'),
  ('western/Cowgirl_Black', 'Cowgirl in black', 'skin', 0, 0,
   'Dressed for the evening show at noon.',
   true, 'western/Cowgirl'),
  ('western/Cowgirl_BrownDeep', 'Black cowgirl in brown', 'skin', 0, 0,
   'Runs the best ranch in the valley and answers to nobody in it.',
   true, 'western/Cowgirl'),
  ('western/Cowgirl_BlackDeep', 'Black cowgirl in black', 'skin', 0, 0,
   'The rodeo starts when she gets there.',
   true, 'western/Cowgirl')
on conflict (id) do nothing;
