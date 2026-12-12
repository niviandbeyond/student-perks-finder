// Shared by the data schema and ExternalLink: no node-only APIs here.
const MAX_URL_LENGTH = 2048;

/** Returns the parsed URL only if it is a plain https URL safe to link to, else null. */
export function parseHttpsUrl(raw: string): URL | null {
  if (raw.length > MAX_URL_LENGTH || !/^https:\/\//i.test(raw)) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  // URL normalises odd IPv4 forms (0x7f.1, 2130706433) to dotted quads, so this catches them too.
  // A real hostname never ends in a numeric label, so all digits and dots means an IP literal.
  if (/^[\d.]+$/.test(url.hostname) || url.hostname.startsWith("["))
    return null;
  return url;
}

/** True if host equals, or is a subdomain of, one of the domains. Plain string check by design. */
export function isHostAllowed(
  host: string,
  domains: readonly string[],
): boolean {
  return domains.some((d) => host === d || host.endsWith(`.${d}`));
}
