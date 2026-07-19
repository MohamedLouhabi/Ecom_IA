-- ============================================================
-- seed.sql, 4 categories, 24 products (6 per category)
-- Placeholder images via picsum.photos (seeded = stable URLs)
-- Safe to re-run: upserts on slug.
-- ============================================================

insert into public.categories (name, slug, description) values
  ('Electronics',    'electronics',    'Gadgets, audio and everyday tech.'),
  ('Home & Kitchen', 'home-kitchen',   'Warm, functional pieces for your space.'),
  ('Fitness',        'fitness',        'Gear for training at home or the gym.'),
  ('Accessories',    'accessories',    'Carry, wear and organize in style.')
on conflict (slug) do update
  set name = excluded.name, description = excluded.description;

insert into public.products (category_id, name, slug, description, price_cents, images, stock, is_active)
values
  -- ---------- Electronics ----------
  ((select id from public.categories where slug = 'electronics'),
   'Pulse Buds Pro', 'pulse-buds-pro',
   'True wireless earbuds with active noise cancellation, 28-hour total battery life and a wireless charging case.',
   7999,
   array['https://picsum.photos/seed/pulse-buds-pro-1/800/800','https://picsum.photos/seed/pulse-buds-pro-2/800/800'],
   120, true),

  ((select id from public.categories where slug = 'electronics'),
   'Volt 65W GaN Charger', 'volt-65w-gan-charger',
   'Pocket-sized dual-port USB-C charger that fast-charges a laptop and phone at the same time.',
   3499,
   array['https://picsum.photos/seed/volt-gan-charger-1/800/800','https://picsum.photos/seed/volt-gan-charger-2/800/800'],
   200, true),

  ((select id from public.categories where slug = 'electronics'),
   'Nimbus Bluetooth Speaker', 'nimbus-bluetooth-speaker',
   'IPX7 waterproof speaker with 360-degree sound, 14-hour playtime and stereo pairing support.',
   5499,
   array['https://picsum.photos/seed/nimbus-speaker-1/800/800','https://picsum.photos/seed/nimbus-speaker-2/800/800'],
   85, true),

  ((select id from public.categories where slug = 'electronics'),
   'ClearView 1080p Webcam', 'clearview-1080p-webcam',
   'Full HD webcam with auto light correction, dual noise-reducing mics and a privacy shutter.',
   4499,
   array['https://picsum.photos/seed/clearview-webcam-1/800/800','https://picsum.photos/seed/clearview-webcam-2/800/800'],
   60, true),

  ((select id from public.categories where slug = 'electronics'),
   'Halo Ring Light 12"', 'halo-ring-light-12',
   'Dimmable LED ring light with tripod, phone mount and three color temperatures for calls and content.',
   2999,
   array['https://picsum.photos/seed/halo-ring-light-1/800/800','https://picsum.photos/seed/halo-ring-light-2/800/800'],
   140, true),

  ((select id from public.categories where slug = 'electronics'),
   'TrackTag Item Finder', 'tracktag-item-finder',
   'Coin-sized Bluetooth tracker with a one-year replaceable battery and a loud find-me ring.',
   1999,
   array['https://picsum.photos/seed/tracktag-finder-1/800/800','https://picsum.photos/seed/tracktag-finder-2/800/800'],
   300, true),

  -- ---------- Home & Kitchen ----------
  ((select id from public.categories where slug = 'home-kitchen'),
   'Aurora Ceramic Table Lamp', 'aurora-ceramic-table-lamp',
   'Hand-glazed ceramic lamp with a warm linen shade, a soft glow for bedside tables and reading nooks.',
   4599,
   array['https://picsum.photos/seed/aurora-lamp-1/800/800','https://picsum.photos/seed/aurora-lamp-2/800/800'],
   45, true),

  ((select id from public.categories where slug = 'home-kitchen'),
   'BrewMaster Pour-Over Kettle', 'brewmaster-pour-over-kettle',
   'Gooseneck stainless kettle with built-in thermometer for precise, slow pour-over brewing.',
   6499,
   array['https://picsum.photos/seed/brewmaster-kettle-1/800/800','https://picsum.photos/seed/brewmaster-kettle-2/800/800'],
   70, true),

  ((select id from public.categories where slug = 'home-kitchen'),
   'OakStone Cutting Board', 'oakstone-cutting-board',
   'End-grain oak board with juice groove and non-slip feet; conditioned with food-safe mineral oil.',
   3499,
   array['https://picsum.photos/seed/oakstone-board-1/800/800','https://picsum.photos/seed/oakstone-board-2/800/800'],
   90, true),

  ((select id from public.categories where slug = 'home-kitchen'),
   'Cloud Nine Throw Blanket', 'cloud-nine-throw-blanket',
   'Oversized knit throw in recycled cotton, machine washable and impossibly soft.',
   3999,
   array['https://picsum.photos/seed/cloudnine-blanket-1/800/800','https://picsum.photos/seed/cloudnine-blanket-2/800/800'],
   110, true),

  ((select id from public.categories where slug = 'home-kitchen'),
   'Verde Planter Set (3-Pack)', 'verde-planter-set',
   'Matte ceramic planters in three sizes with bamboo drip trays, ready for herbs or succulents.',
   2899,
   array['https://picsum.photos/seed/verde-planters-1/800/800','https://picsum.photos/seed/verde-planters-2/800/800'],
   75, true),

  ((select id from public.categories where slug = 'home-kitchen'),
   'Ember Scented Candle Trio', 'ember-scented-candle-trio',
   'Soy wax candles in cedar, sea salt and vanilla, 35 hours of burn time each.',
   2499,
   array['https://picsum.photos/seed/ember-candles-1/800/800','https://picsum.photos/seed/ember-candles-2/800/800'],
   160, true),

  -- ---------- Fitness ----------
  ((select id from public.categories where slug = 'fitness'),
   'GripPro Adjustable Dumbbell 24kg', 'grippro-adjustable-dumbbell-24kg',
   'Dial-adjust dumbbell replacing 15 weight pairs, from 2.5 kg to 24 kg in seconds.',
   14999,
   array['https://picsum.photos/seed/grippro-dumbbell-1/800/800','https://picsum.photos/seed/grippro-dumbbell-2/800/800'],
   30, true),

  ((select id from public.categories where slug = 'fitness'),
   'FlexMat Pro Yoga Mat', 'flexmat-pro-yoga-mat',
   '6 mm non-slip mat with alignment lines and a carry strap; free of PVC and latex.',
   4299,
   array['https://picsum.photos/seed/flexmat-yoga-1/800/800','https://picsum.photos/seed/flexmat-yoga-2/800/800'],
   95, true),

  ((select id from public.categories where slug = 'fitness'),
   'Titan Resistance Band Set', 'titan-resistance-band-set',
   'Five latex bands from 10 to 50 lb with handles, ankle straps and a door anchor.',
   1899,
   array['https://picsum.photos/seed/titan-bands-1/800/800','https://picsum.photos/seed/titan-bands-2/800/800'],
   180, true),

  ((select id from public.categories where slug = 'fitness'),
   'HydroFlow 1L Steel Bottle', 'hydroflow-1l-steel-bottle',
   'Double-wall insulated bottle that keeps drinks cold for 24 hours; leak-proof sport cap included.',
   2799,
   array['https://picsum.photos/seed/hydroflow-bottle-1/800/800','https://picsum.photos/seed/hydroflow-bottle-2/800/800'],
   220, true),

  ((select id from public.categories where slug = 'fitness'),
   'CorePulse Weighted Jump Rope', 'corepulse-weighted-jump-rope',
   'Ball-bearing jump rope with adjustable cable and removable 150 g handle weights.',
   1599,
   array['https://picsum.photos/seed/corepulse-rope-1/800/800','https://picsum.photos/seed/corepulse-rope-2/800/800'],
   140, true),

  ((select id from public.categories where slug = 'fitness'),
   'Recover High-Density Foam Roller', 'recover-foam-roller',
   '45 cm textured roller for deep-tissue release before and after training.',
   2399,
   array['https://picsum.photos/seed/recover-roller-1/800/800','https://picsum.photos/seed/recover-roller-2/800/800'],
   100, true),

  -- ---------- Accessories ----------
  ((select id from public.categories where slug = 'accessories'),
   'Metro Canvas Backpack', 'metro-canvas-backpack',
   'Water-resistant 20L backpack with padded 15" laptop sleeve and hidden anti-theft pocket.',
   6999,
   array['https://picsum.photos/seed/metro-backpack-1/800/800','https://picsum.photos/seed/metro-backpack-2/800/800'],
   65, true),

  ((select id from public.categories where slug = 'accessories'),
   'Slimline Leather Card Wallet', 'slimline-leather-card-wallet',
   'Full-grain leather wallet with RFID blocking, holding eight cards and folded bills.',
   3299,
   array['https://picsum.photos/seed/slimline-wallet-1/800/800','https://picsum.photos/seed/slimline-wallet-2/800/800'],
   130, true),

  ((select id from public.categories where slug = 'accessories'),
   'Voyager Polarized Sunglasses', 'voyager-polarized-sunglasses',
   'Lightweight acetate frames with UV400 polarized lenses and a hard travel case.',
   4999,
   array['https://picsum.photos/seed/voyager-sunglasses-1/800/800','https://picsum.photos/seed/voyager-sunglasses-2/800/800'],
   80, true),

  ((select id from public.categories where slug = 'accessories'),
   'Everyday Merino Beanie', 'everyday-merino-beanie',
   'One-size merino wool beanie, breathable, itch-free and knit from traceable yarn.',
   1899,
   array['https://picsum.photos/seed/everyday-beanie-1/800/800','https://picsum.photos/seed/everyday-beanie-2/800/800'],
   150, true),

  ((select id from public.categories where slug = 'accessories'),
   'Atlas Travel Tech Organizer', 'atlas-travel-tech-organizer',
   'Zip-around case with elastic loops and mesh pockets for cables, chargers and adapters.',
   2599,
   array['https://picsum.photos/seed/atlas-organizer-1/800/800','https://picsum.photos/seed/atlas-organizer-2/800/800'],
   115, true),

  ((select id from public.categories where slug = 'accessories'),
   'Linea Minimal Watch 38mm', 'linea-minimal-watch-38mm',
   'Slim quartz watch with sapphire-coated glass and a quick-release vegan leather strap.',
   8999,
   array['https://picsum.photos/seed/linea-watch-1/800/800','https://picsum.photos/seed/linea-watch-2/800/800'],
   50, true)

on conflict (slug) do update set
  category_id = excluded.category_id,
  name        = excluded.name,
  description = excluded.description,
  price_cents = excluded.price_cents,
  images      = excluded.images,
  stock       = excluded.stock,
  is_active   = excluded.is_active;
