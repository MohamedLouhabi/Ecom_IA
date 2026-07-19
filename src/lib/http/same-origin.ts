/**
 * Explicit CSRF defense for custom POST API routes.
 *
 * Server Actions get Next.js's built-in origin check for free, but these
 * hand-written routes do not. SameSite=Lax session cookies already block
 * cross-site cookie attachment, and JSON-only bodies force a CORS preflight
 * we never grant — this is defense in depth on top of both.
 *
 * Permissive by design: a request with NO Origin header (same-origin server
 * calls, non-browser clients) is allowed. Only an Origin that is present AND
 * does not match the request's own host is rejected.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // no Origin to contradict us

  try {
    const originHost = new URL(origin).host;
    const requestHost = request.headers.get("host") ?? new URL(request.url).host;
    return originHost === requestHost;
  } catch {
    return false; // malformed Origin header — treat as hostile
  }
}
