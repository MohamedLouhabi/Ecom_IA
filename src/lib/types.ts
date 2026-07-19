export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
};

export type Product = {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  price_cents: number;
  images: string[];
  stock: number;
  is_active: boolean;
  created_at: string;
};

export type ProductWithCategory = Product & {
  categories: Pick<Category, "name" | "slug"> | null;
};

/** Shape the cart server actions return to the client. */
export type CartLine = {
  id: string;
  productId: string;
  name: string;
  slug: string;
  image: string | null;
  priceCents: number;
  quantity: number;
  stock: number;
};

export type CartPayload = {
  id: string;
  items: CartLine[];
  subtotalCents: number;
  count: number;
};

export type CartActionResult =
  | { ok: true; cart: CartPayload | null }
  | { ok: false; error: string };
