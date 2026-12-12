import robotsParser from "robots-parser";
import { safeFetch, USER_AGENT } from "./safe-fetch";

const cache = new Map<string, ReturnType<typeof robotsParser> | null>();

/** True unless the site's robots.txt disallows the URL for our user agent. Missing robots.txt = allowed. */
export async function isAllowedByRobots(
  url: string,
  allowed: readonly string[],
): Promise<boolean> {
  const origin = new URL(url).origin;
  if (!cache.has(origin)) {
    const res = await safeFetch(`${origin}/robots.txt`, allowed);
    cache.set(
      origin,
      res.ok ? robotsParser(`${origin}/robots.txt`, res.body) : null,
    );
  }
  return cache.get(origin)?.isAllowed(url, USER_AGENT) ?? true;
}
