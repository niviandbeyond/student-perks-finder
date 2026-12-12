import { writeFileSync } from "node:fs";
import { listCityIds, loadCity } from "../lib/load-data";

// Turns the validated JSON data into an idempotent seed (upserts), so git stays the reviewed source of truth.
const q = (v: string | null | undefined) =>
  v == null ? "null" : `'${v.replace(/'/g, "''")}'`;
const arr = (a: string[] | null) =>
  a == null ? "null" : `array[${a.map(q).join(", ")}]::text[]`;

const out: string[] = ["begin;"];
for (const folder of listCityIds()) {
  const { city, universities, perks } = loadCity(folder); // throws if invalid
  out.push(
    `insert into public.regions (id, name, country, timezone) values (${q(city.id)}, ${q(city.name)}, ${q(city.country)}, ${q(city.timezone)})
  on conflict (id) do update set name = excluded.name, country = excluded.country, timezone = excluded.timezone;`,
  );
  for (const u of universities)
    out.push(
      `insert into public.universities (region_id, id, name, short_name, website) values (${q(city.id)}, ${q(u.id)}, ${q(u.name)}, ${q(u.shortName)}, ${q(u.website)})
  on conflict (region_id, id) do update set name = excluded.name, short_name = excluded.short_name, website = excluded.website;`,
    );
  for (const [i, p] of perks.entries())
    out.push(
      `insert into public.perks (region_id, id, title, category, universities, audience, description, how_to_get, what_to_prepare, watch_outs, source_url, source_name, verified_on, is_temporary, ends_on, status, content_hash, review_reason, sort_order, updated_at) values (${[
        q(city.id),
        q(p.id),
        q(p.title),
        q(p.category),
        arr(p.universities === "all" ? null : p.universities),
        q(p.audience),
        q(p.description),
        arr(p.howToGet),
        arr(p.whatToPrepare),
        arr(p.watchOuts),
        q(p.sourceUrl),
        q(p.sourceName),
        q(p.verifiedOn),
        String(p.isTemporary),
        q(p.endsOn),
        q(p.status),
        q(p.contentHash),
        q(p.reviewReason),
        String(i),
        "now()",
      ].join(", ")})
  on conflict (region_id, id) do update set title = excluded.title, category = excluded.category, universities = excluded.universities, audience = excluded.audience, description = excluded.description, how_to_get = excluded.how_to_get, what_to_prepare = excluded.what_to_prepare, watch_outs = excluded.watch_outs, source_url = excluded.source_url, source_name = excluded.source_name, verified_on = excluded.verified_on, is_temporary = excluded.is_temporary, ends_on = excluded.ends_on, status = excluded.status, content_hash = excluded.content_hash, review_reason = excluded.review_reason, sort_order = excluded.sort_order, updated_at = now();`,
    );
  // Perks removed from git are removed from the database too.
  out.push(
    `delete from public.perks where region_id = ${q(city.id)} and id <> all (${arr(perks.map((p) => p.id))});`,
  );
}
out.push("commit;");
writeFileSync("supabase/seed.sql", out.join("\n") + "\n");
console.log(`supabase/seed.sql written (${out.length - 2} statements)`);
