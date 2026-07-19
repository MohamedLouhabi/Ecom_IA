-- ============================================================
-- seed2.sql, two more categories, 12 more products
-- Safe to re-run: upserts on slug.
-- ============================================================

insert into public.categories (name, slug, description) values
  ('Office & Desk', 'office-desk', 'Tools for focused, beautiful work.'),
  ('Beauty & Care', 'beauty-care', 'Small rituals, done well.')
on conflict (slug) do update
  set name = excluded.name, description = excluded.description;

insert into public.products (category_id, name, slug, description, price_cents, images, stock, is_active)
values
  -- ---------- Office & Desk ----------
  ((select id from public.categories where slug = 'office-desk'),
   'Drift Mechanical Keyboard', 'drift-mechanical-keyboard',
   'Hot-swappable 75% mechanical keyboard with PBT keycaps, tactile switches and Bluetooth or USB-C.',
   12999,
   array['https://images.unsplash.com/photo-1587829741301-dc798b83add3?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1595225476474-87563907a212?q=80&w=1200&auto=format&fit=crop'],
   40, true),

  ((select id from public.categories where slug = 'office-desk'),
   'Linen Desk Pad', 'linen-desk-pad',
   'Natural linen over a non-slip base, softens typing, frames your setup, wipes clean.',
   2999,
   array['https://images.unsplash.com/photo-1593642632823-8f785ba67e45?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1547394765-185e1e68f34e?q=80&w=1200&auto=format&fit=crop'],
   85, true),

  ((select id from public.categories where slug = 'office-desk'),
   'Field Notes Trio', 'field-notes-trio',
   'Three pocket notebooks with dotted 90gsm paper and a lay-flat stitched spine.',
   1499,
   array['https://images.unsplash.com/photo-1531346878377-a5be20888e57?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1517842645767-c639042777db?q=80&w=1200&auto=format&fit=crop'],
   150, true),

  ((select id from public.categories where slug = 'office-desk'),
   'Birchwood Desk Organizer', 'birchwood-desk-organizer',
   'Five-compartment birch organizer for pens, phone, cables and the small things that wander.',
   3499,
   array['https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1524758631624-e2822e304c36?q=80&w=1200&auto=format&fit=crop'],
   70, true),

  ((select id from public.categories where slug = 'office-desk'),
   'Elevate Monitor Stand', 'elevate-monitor-stand',
   'Solid oak riser that lifts your screen to eye level with cable routing and storage beneath.',
   4999,
   array['https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1593640408182-31c70c8268f5?q=80&w=1200&auto=format&fit=crop'],
   55, true),

  ((select id from public.categories where slug = 'office-desk'),
   'Heritage Fountain Pen', 'heritage-fountain-pen',
   'Brass-barrel fountain pen with a medium steel nib and converter, a pleasure to sign with.',
   5999,
   array['https://images.unsplash.com/photo-1585336261022-680e295ce3fe?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?q=80&w=1200&auto=format&fit=crop'],
   45, true),

  -- ---------- Beauty & Care ----------
  ((select id from public.categories where slug = 'beauty-care'),
   'Botanica Facial Serum', 'botanica-facial-serum',
   'Lightweight hyaluronic serum with rosehip and niacinamide; fragrance-free and vegan.',
   3899,
   array['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=1200&auto=format&fit=crop'],
   90, true),

  ((select id from public.categories where slug = 'beauty-care'),
   'Cedar & Sage Soap Trio', 'cedar-sage-soap-trio',
   'Cold-process soap bars in cedar, sage and oat milk, palm-oil free, gentle on skin.',
   1899,
   array['https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1607006344380-b6775a0824a7?q=80&w=1200&auto=format&fit=crop'],
   130, true),

  ((select id from public.categories where slug = 'beauty-care'),
   'Silk Sleep Mask', 'silk-sleep-mask',
   'Mulberry silk mask with a soft elastic band, total darkness, zero pressure.',
   2499,
   array['https://images.unsplash.com/photo-1519823551278-64ac92734fb1?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?q=80&w=1200&auto=format&fit=crop'],
   110, true),

  ((select id from public.categories where slug = 'beauty-care'),
   'Bamboo Hair Brush', 'bamboo-hair-brush',
   'Bamboo paddle brush with cushioned pins that detangle without static.',
   1699,
   array['https://images.unsplash.com/photo-1590159763121-7c9fd312190d?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1522337660859-02fbefca4702?q=80&w=1200&auto=format&fit=crop'],
   95, true),

  ((select id from public.categories where slug = 'beauty-care'),
   'Waffle Linen Towel Set', 'waffle-linen-towel-set',
   'Stonewashed waffle-weave towels in warm sand, quick to dry, softer with every wash.',
   4599,
   array['https://images.unsplash.com/photo-1620912189865-1e8a33da4c5e?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?q=80&w=1200&auto=format&fit=crop'],
   60, true),

  ((select id from public.categories where slug = 'beauty-care'),
   'Rose Lip Balm Duo', 'rose-lip-balm-duo',
   'Shea and rosehip balm in a pocket tin, one for home, one for the bag.',
   1299,
   array['https://images.unsplash.com/photo-1599305090598-fe179d501227?q=80&w=1200&auto=format&fit=crop','https://images.unsplash.com/photo-1512207736890-6ffed8a84e8d?q=80&w=1200&auto=format&fit=crop'],
   170, true)

on conflict (slug) do update set
  category_id = excluded.category_id,
  name        = excluded.name,
  description = excluded.description,
  price_cents = excluded.price_cents,
  images      = excluded.images,
  stock       = excluded.stock,
  is_active   = excluded.is_active;
