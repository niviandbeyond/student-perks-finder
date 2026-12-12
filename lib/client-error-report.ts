// Browser side: forwards errors to /api/log so they show up in Vercel's logs.
// Capped per page load, deduplicated, and never sends personal data.

export type ClientErrorKind =
  "window_error" | "unhandled_rejection" | "render_error";

const MAX_PER_PAGE = 10;
let sent = 0;
const seen = new Set<string>();

export function reportClientError(
  kind: ClientErrorKind,
  err: unknown,
  digest?: string,
): void {
  try {
    const stack = err instanceof Error ? err.stack : undefined;
    // Errors from browser extensions (wallets, ad blockers) are not ours to fix.
    if (stack && /(chrome|moz|safari)-extension:\/\//.test(stack)) return;
    const message = (err instanceof Error ? err.message : String(err)).slice(
      0,
      500,
    );
    const key = `${kind}:${message}`;
    if (sent >= MAX_PER_PAGE || seen.has(key)) return;
    seen.add(key);
    sent++;
    const body = JSON.stringify({
      kind,
      message,
      stack: stack?.slice(0, 2000),
      digest,
      path: location.pathname.slice(0, 200),
    });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/log", blob))
      void fetch("/api/log", {
        method: "POST",
        body,
        headers: { "content-type": "application/json" },
        keepalive: true,
      });
  } catch {
    // Reporting must never break the page.
  }
}
