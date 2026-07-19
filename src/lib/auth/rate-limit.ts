import { createHash } from "crypto";
import type { getSupabase } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof getSupabase>>;

/**
 * DB-backed fixed-window rate limiter (no external service).
 * Keys sent to Postgres are salted SHA-256 hashes — raw IP/email never leave
 * the server process, and outsiders can't precompute a victim's key.
 * Fails CLOSED: if the check itself errors, the request is denied.
 */
export async function rateLimit(
  supabase: Supabase,
  scope: string,
  parts: string[],
  max = 5,
  windowSeconds = 900, // 15 minutes
): Promise<boolean> {
  const salt = process.env.RATE_LIMIT_SALT;
  if (!salt) {
    console.error("[rate-limit] RATE_LIMIT_SALT is not set");
    return false;
  }

  const digest = createHash("sha256")
    .update([salt, scope, ...parts].join("|"))
    .digest("hex")
    .slice(0, 48);
  const key = `${scope}:${digest}`;

  const { data, error } = await supabase.rpc("check_rate_limit", {
    p_key: key,
    p_max: max,
    p_window_seconds: windowSeconds,
  });

  if (error) {
    console.error("[rate-limit] check failed:", error);
    return false;
  }
  return data === true;
}

/** First hop of x-forwarded-for (set by Vercel/proxies); "local" in dev. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "local";
}
