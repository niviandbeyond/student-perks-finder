import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { request } from "node:https";
import type { LookupFunction } from "node:net";
import { isHostAllowed, parseHttpsUrl } from "../../lib/safe-url";
import { isBlockedIp } from "./ip-guard";

export const USER_AGENT =
  "StudentPerksChecker/1.0 (+https://github.com/niviandbeyond/student-perks-finder; checks official perk pages for changes)";
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const CONNECT_TIMEOUT_MS = 10_000;
const TOTAL_TIMEOUT_MS = 20_000;

export type FetchResult =
  | { ok: true; status: number; url: string; contentType: string; body: string }
  | { ok: false; status?: number; url: string; error: string };

// Resolves DNS ourselves and refuses blocked IPs at connect time, so DNS rebinding can't slip past.
const guardedLookup: LookupFunction = (hostname, options, cb) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return cb(err, "", 0);
    const list = addresses as unknown as LookupAddress[];
    const bad = list.find((a) => isBlockedIp(a.address));
    if (bad || !list.length)
      return cb(new Error(`blocked address for ${hostname}`), "", 0);
    if ((options as { all?: boolean }).all)
      return (cb as unknown as (e: null, a: LookupAddress[]) => void)(
        null,
        list,
      );
    cb(null, list[0]!.address, list[0]!.family);
  });
};

/** Returns an error string if the URL may not be fetched, else null. */
export function checkUrl(
  raw: string,
  allowed: readonly string[],
): string | null {
  const url = parseHttpsUrl(raw);
  if (!url) return "not a plain https URL";
  if (url.port && url.port !== "443") return "non-443 port";
  if (!isHostAllowed(url.hostname, allowed))
    return `host ${url.hostname} not allowlisted`;
  return null;
}

function once(
  url: string,
): Promise<FetchResult | { redirect: string; status: number }> {
  return new Promise((resolve) => {
    const deadline = setTimeout(() => {
      req.destroy(new Error("total timeout"));
    }, TOTAL_TIMEOUT_MS);
    const req = request(
      url,
      {
        method: "GET",
        lookup: guardedLookup,
        timeout: CONNECT_TIMEOUT_MS,
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,text/plain;q=0.9",
          "accept-encoding": "identity",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          clearTimeout(deadline);
          return resolve({
            redirect: new URL(res.headers.location, url).href,
            status,
          });
        }
        const contentType = String(res.headers["content-type"] ?? "");
        if (status < 200 || status >= 300) {
          res.resume();
          clearTimeout(deadline);
          return resolve({ ok: false, status, url, error: `HTTP ${status}` });
        }
        if (!/^(text\/html|text\/plain)/i.test(contentType)) {
          res.resume();
          clearTimeout(deadline);
          return resolve({
            ok: false,
            status,
            url,
            error: `unsupported content-type ${contentType}`,
          });
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > MAX_BYTES) req.destroy(new Error("response over 2 MB"));
          else chunks.push(c);
        });
        res.on("end", () => {
          clearTimeout(deadline);
          resolve({
            ok: true,
            status,
            url,
            contentType,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
        res.on("error", (e) => {
          clearTimeout(deadline);
          resolve({ ok: false, url, error: e.message });
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error("connect timeout")));
    req.on("error", (e) => {
      clearTimeout(deadline);
      resolve({ ok: false, url, error: e.message });
    });
    req.end();
  });
}

/** GET an allowlisted https URL with SSRF, redirect, size and time limits. Retries 5xx twice. */
export async function safeFetch(
  raw: string,
  allowed: readonly string[],
): Promise<FetchResult> {
  let url = raw;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const bad = checkUrl(url, allowed);
    if (bad) return { ok: false, url, error: bad };
    let res = await once(url);
    for (
      let retry = 0;
      retry < 2 && "ok" in res && !res.ok && (res.status ?? 0) >= 500;
      retry++
    ) {
      await new Promise((r) => setTimeout(r, 2000 * (retry + 1)));
      res = await once(url);
    }
    if (!("redirect" in res)) return res;
    url = res.redirect;
  }
  return { ok: false, url, error: "too many redirects" };
}
