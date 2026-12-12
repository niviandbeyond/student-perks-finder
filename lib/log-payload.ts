// Validation for client error reports posted to /api/log (a public, unauthenticated endpoint).

export const MAX_BODY_BYTES = 4096;
const KINDS = new Set(["window_error", "unhandled_rejection", "render_error"]);

export type ClientLog = {
  kind: string;
  message: string;
  stack?: string;
  digest?: string;
  path: string;
};

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.slice(0, max) : undefined;
// Strip control characters so one report can't forge extra log lines.
const clean = (s: string | undefined) =>
  s?.replace(/[\u0000-\u001f\u007f]+/g, " ");

/** Returns a safe, trimmed log record, or null if the payload isn't a valid report. */
export function parseClientLog(raw: string): ClientLog | null {
  if (raw.length > MAX_BODY_BYTES) return null;
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof body !== "object" || body === null) return null;
  const b = body as Record<string, unknown>;
  const kind = str(b.kind, 40);
  const message = clean(str(b.message, 500));
  const path = str(b.path, 200);
  if (!kind || !KINDS.has(kind) || !message || !path?.startsWith("/"))
    return null;
  return {
    kind,
    message,
    stack: clean(str(b.stack, 2000)),
    digest: str(b.digest, 64)?.replace(/[^\w-]/g, ""),
    path: path.split("?")[0]!,
  };
}

/** Same-origin check: browsers always send Origin on POST, so a missing or foreign one is rejected. */
export function isSameOrigin(
  origin: string | null,
  host: string | null,
): boolean {
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
