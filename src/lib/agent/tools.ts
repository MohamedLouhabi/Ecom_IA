import { z } from "zod";
import type { getSupabase } from "@/lib/supabase/server";
import { addToCart, getCart } from "@/lib/cart/actions";
import { formatPrice } from "@/lib/format";
import type { CartPayload } from "@/lib/types";

type Supabase = Awaited<ReturnType<typeof getSupabase>>;

/** Minimal product shape streamed to the chat UI as clickable cards. */
export type AgentProductCard = {
  name: string;
  slug: string;
  priceCents: number;
  image: string | null;
  stock: number;
};

export type AgentEvent =
  | { type: "products"; products: AgentProductCard[] }
  | { type: "cart"; cart: CartPayload | null };

/** OpenAI-format tool definitions for Groq. */
export const TOOL_DEFINITIONS = [
  {
    type: "function",
    function: {
      name: "search_products",
      description:
        "Search the Solstice catalog. Returns up to 5 matching products with name, slug, price_cents, stock and description. Use concrete product words ('candle', 'speaker', 'yoga mat') — never occasion words like 'gift'. Omit query entirely to browse a category or price range.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description:
              "Optional product-type search terms, e.g. 'wireless earbuds'. Omit to browse.",
          },
          category: {
            type: "string",
            enum: ["electronics", "home-kitchen", "fitness", "accessories", "office-desk", "beauty-care"],
            description: "Optional category filter",
          },
          max_price: {
            type: "number",
            description: "Optional maximum price in US dollars",
          },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_product",
      description: "Get full details for one product by its slug.",
      parameters: {
        type: "object",
        properties: {
          slug: { type: "string", description: "The product slug, e.g. 'pulse-buds-pro'" },
        },
        required: ["slug"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_to_cart",
      description: "Add a product to the shopper's cart by product id.",
      parameters: {
        type: "object",
        properties: {
          product_id: { type: "string", description: "The product uuid from search results" },
          qty: { type: "integer", minimum: 1, maximum: 10, description: "Quantity, default 1" },
        },
        required: ["product_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_cart",
      description: "Get the shopper's current cart contents and total.",
      parameters: { type: "object", properties: {} },
    },
  },
];

const searchArgsSchema = z.object({
  query: z.string().max(100).optional(),
  // any valid slug, not an enum: categories created later in /admin still work
  category: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(60)
    .optional(),
  max_price: z.number().positive().max(100000).optional(),
});
const getProductArgsSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,80}$/),
});
const addToCartArgsSchema = z.object({
  product_id: z.string().uuid(),
  qty: z.number().int().min(1).max(10).default(1),
});

const PRODUCT_SELECT =
  "id, name, slug, description, price_cents, images, stock, categories(name, slug)";

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price_cents: number;
  images: string[];
  stock: number;
  categories: { name: string; slug: string } | { name: string; slug: string }[] | null;
};

function toModelProduct(p: ProductRow) {
  const cat = Array.isArray(p.categories) ? p.categories[0] : p.categories;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    price_cents: p.price_cents,
    price: formatPrice(p.price_cents),
    stock: p.stock,
    category: cat?.slug ?? null,
    description: p.description.slice(0, 200),
  };
}

function toCard(p: ProductRow): AgentProductCard {
  return {
    name: p.name,
    slug: p.slug,
    priceCents: p.price_cents,
    image: p.images[0] ?? null,
    stock: p.stock,
  };
}

function cartSummaryForModel(cart: CartPayload | null) {
  if (!cart || cart.items.length === 0) return { empty: true, items: [] };
  return {
    empty: false,
    items: cart.items.map((i) => ({
      product_id: i.productId,
      name: i.name,
      quantity: i.quantity,
      line_total: formatPrice(i.priceCents * i.quantity),
    })),
    subtotal: formatPrice(cart.subtotalCents),
    item_count: cart.count,
  };
}

/**
 * Execute one tool call. Returns the JSON string fed back to the model and
 * an optional UI event streamed to the chat widget.
 * All args are zod-validated — the model is an untrusted caller like any other.
 */
export async function executeTool(
  supabase: Supabase,
  name: string,
  rawArgs: string,
): Promise<{ result: string; event?: AgentEvent }> {
  let args: unknown;
  try {
    args = rawArgs ? JSON.parse(rawArgs) : {};
  } catch {
    return { result: JSON.stringify({ error: "invalid arguments" }) };
  }

  try {
    switch (name) {
      case "search_products": {
        const parsed = searchArgsSchema.safeParse(args);
        if (!parsed.success)
          return { result: JSON.stringify({ error: "invalid arguments" }) };
        const { category, max_price } = parsed.data;
        const q = parsed.data.query?.trim() ?? "";

        const run = (mode: "fts" | "loose" | "browse") => {
          let query = supabase
            .from("products")
            .select(
              category ? PRODUCT_SELECT.replace("categories(", "categories!inner(") : PRODUCT_SELECT,
            )
            .order("name")
            .limit(5);
          if (category) query = query.eq("categories.slug", category);
          if (max_price) query = query.lte("price_cents", Math.round(max_price * 100));
          if (mode === "fts") {
            query = query.textSearch("search_vector", q, {
              type: "websearch",
              config: "english",
            });
          } else if (mode === "loose") {
            // fallback: loose name match (strip LIKE wildcards from input)
            query = query.ilike("name", `%${q.replace(/[%_]/g, " ").trim()}%`);
          }
          return query;
        };

        let { data, error } = await run(q ? "fts" : "browse");
        if (!error && q && (data ?? []).length === 0) ({ data, error } = await run("loose"));
        // occasion-word searches ("gift") match nothing by name — fall back to
        // browsing the price/category constraints so the model has options
        if (!error && q && (data ?? []).length === 0 && (category || max_price)) {
          ({ data, error } = await run("browse"));
        }
        if (error) {
          console.error("[agent] search_products failed:", error);
          return { result: JSON.stringify({ error: "search failed" }) };
        }

        const rows = (data ?? []) as unknown as ProductRow[];
        return {
          result: JSON.stringify({ products: rows.map(toModelProduct) }),
          event: rows.length > 0 ? { type: "products", products: rows.map(toCard) } : undefined,
        };
      }

      case "get_product": {
        const parsed = getProductArgsSchema.safeParse(args);
        if (!parsed.success)
          return { result: JSON.stringify({ error: "invalid arguments" }) };
        const { data, error } = await supabase
          .from("products")
          .select(PRODUCT_SELECT)
          .eq("slug", parsed.data.slug)
          .maybeSingle();
        if (error) {
          console.error("[agent] get_product failed:", error);
          return { result: JSON.stringify({ error: "lookup failed" }) };
        }
        if (!data) return { result: JSON.stringify({ error: "product not found" }) };
        const row = data as unknown as ProductRow;
        return {
          result: JSON.stringify({
            product: { ...toModelProduct(row), description: row.description },
          }),
          event: { type: "products", products: [toCard(row)] },
        };
      }

      case "add_to_cart": {
        const parsed = addToCartArgsSchema.safeParse(args);
        if (!parsed.success)
          return { result: JSON.stringify({ error: "invalid arguments" }) };
        // reuses the storefront server action: ownership comes from the
        // session / httpOnly guest token, never from the model
        const result = await addToCart({
          productId: parsed.data.product_id,
          quantity: parsed.data.qty,
        });
        if (!result.ok) return { result: JSON.stringify({ error: result.error }) };
        return {
          result: JSON.stringify({ ok: true, cart: cartSummaryForModel(result.cart) }),
          event: { type: "cart", cart: result.cart },
        };
      }

      case "get_cart": {
        const cart = await getCart();
        return {
          result: JSON.stringify({ cart: cartSummaryForModel(cart) }),
          event: { type: "cart", cart },
        };
      }

      default:
        return { result: JSON.stringify({ error: "unknown tool" }) };
    }
  } catch (err) {
    console.error(`[agent] tool ${name} threw:`, err);
    return { result: JSON.stringify({ error: "tool failed" }) };
  }
}
