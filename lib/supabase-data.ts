import type { RawCityFiles } from "./schema";

// Server-only (no NEXT_PUBLIC_ prefix, so these env vars never reach the browser).
// Read-only access to the Supabase copy of the data, over its REST API (no SDK needed).
// Uses the publishable key: it can only read, because the tables grant SELECT and nothing else.
const URL = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY;

export const supabaseEnabled = Boolean(URL && KEY);

async function get<T>(table: string, query: string): Promise<T[]> {
  const res = await fetch(`${URL}/rest/v1/${table}?${query}`, {
    headers: { apikey: KEY!, Authorization: `Bearer ${KEY}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok)
    throw new Error(`Supabase ${table}: HTTP ${res.status} ${res.statusText}`);
  return res.json() as Promise<T[]>;
}

type RegionRow = {
  id: string;
  name: string;
  country: string;
  timezone: string;
};
type UniRow = { id: string; name: string; short_name: string; website: string };
type PerkRow = {
  id: string;
  title: string;
  category: string;
  universities: string[] | null;
  audience: string;
  description: string;
  how_to_get: string[];
  what_to_prepare: string[];
  watch_outs: string[];
  source_url: string;
  source_name: string;
  verified_on: string;
  is_temporary: boolean;
  ends_on: string | null;
  status: string;
  content_hash: string | null;
  review_reason: string | null;
};

export async function fetchRegionIds(): Promise<string[]> {
  return (await get<{ id: string }>("regions", "select=id&order=id")).map(
    (r) => r.id,
  );
}

/** Rows shaped like the JSON files, so validateCityData checks them exactly like git data. */
export async function fetchCityFiles(
  id: string,
  allowedDomains: unknown,
): Promise<RawCityFiles | null> {
  // Only plain slugs reach the API, so a crafted URL can't add filters or operators.
  if (id.length > 80 || !id.split("-").every((p) => /^[a-z0-9]+$/.test(p)))
    return null;
  const eq = `eq.${id}`;
  const [regions, unis, perks] = await Promise.all([
    get<RegionRow>("regions", `id=${eq}&select=id,name,country,timezone`),
    get<UniRow>(
      "universities",
      `region_id=${eq}&select=id,name,short_name,website&order=id`,
    ),
    get<PerkRow>("perks", `region_id=${eq}&select=*&order=sort_order`),
  ]);
  const region = regions[0];
  if (!region) return null;
  return {
    folder: id,
    city: { schemaVersion: 1, ...region },
    universities: {
      schemaVersion: 1,
      universities: unis.map((u) => ({
        id: u.id,
        name: u.name,
        shortName: u.short_name,
        website: u.website,
      })),
    },
    perks: {
      schemaVersion: 1,
      perks: perks.map((p) => ({
        id: p.id,
        title: p.title,
        category: p.category,
        universities: p.universities ?? "all",
        audience: p.audience,
        description: p.description,
        howToGet: p.how_to_get,
        whatToPrepare: p.what_to_prepare,
        watchOuts: p.watch_outs,
        sourceUrl: p.source_url,
        sourceName: p.source_name,
        verifiedOn: p.verified_on,
        isTemporary: p.is_temporary,
        ...(p.ends_on ? { endsOn: p.ends_on } : {}),
        status: p.status,
        contentHash: p.content_hash,
        reviewReason: p.review_reason,
      })),
    },
    allowedDomains,
  };
}
