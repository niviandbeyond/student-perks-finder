import { logEvent } from "@/lib/log";
import {
  isSameOrigin,
  MAX_BODY_BYTES,
  parseClientLog,
} from "@/lib/log-payload";

// Receives browser error reports and writes them to Vercel's logs. Public endpoint, so:
// same-origin only, small bodies, validated fields, and a per-instance rate limit.
// shortcut: in-memory rate limit is per serverless instance; move to a shared store (e.g. Supabase/KV) if abused.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 60;
let windowStart = Date.now();
let count = 0;

export async function POST(req: Request) {
  if (!isSameOrigin(req.headers.get("origin"), req.headers.get("host")))
    return new Response(null, { status: 403 });

  const now = Date.now();
  if (now - windowStart > WINDOW_MS) {
    windowStart = now;
    count = 0;
  }
  if (++count > MAX_PER_WINDOW) return new Response(null, { status: 429 });

  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return new Response(null, { status: 413 });

  const record = parseClientLog(await req.text());
  if (!record) return new Response(null, { status: 400 });

  logEvent("error", "client_error", record);
  return new Response(null, { status: 204 });
}
