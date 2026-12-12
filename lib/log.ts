// Structured logging: one JSON line per event, so Vercel's Logs tab can search by `event`.
// Never log personal data (no IPs, cookies, auth headers or free-text user input beyond error text).

type Level = "info" | "warn" | "error";

export function logEvent(
  level: Level,
  event: string,
  data: Record<string, unknown> = {},
): void {
  const line = JSON.stringify({
    level,
    event,
    time: new Date().toISOString(),
    ...data,
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export function describeError(err: unknown): {
  message: string;
  digest?: string;
  stack?: string;
} {
  if (err instanceof Error) {
    const digest =
      "digest" in err
        ? String((err as { digest?: unknown }).digest)
        : undefined;
    return {
      message: err.message.slice(0, 500),
      digest,
      stack: err.stack?.slice(0, 2000),
    };
  }
  return { message: String(err).slice(0, 500) };
}
