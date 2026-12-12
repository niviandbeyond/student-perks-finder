import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { listCityIds, loadCity, loadRegionFile } from "../lib/load-data";
import { todayIn } from "../lib/format";

// Builds the daily Discord message: what the source checker proposes, plus anything stale.
// Prints Markdown to stdout (Discord caps messages at 2000 characters, so lists are trimmed).
const STALE_DAYS = 180;
const ENDING_DAYS = 14;
const HOLIDAYS_WARN_DAYS = 60;

type ReportRow = {
  id: string;
  url: string;
  outcome: { kind: string; status?: number };
  change: { to: { status?: string; reviewReason?: string } } | null;
};

const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

const reportPath = join(process.cwd(), ".check-perks/report.json");
const report: ReportRow[] = existsSync(reportPath)
  ? JSON.parse(readFileSync(reportPath, "utf8"))
  : [];
const count = (k: string) => report.filter((r) => r.outcome.kind === k).length;
// 404/410 means the page is gone; other failures are mostly sites blocking bots or timing out.
const dead = report.filter(
  (r) =>
    r.outcome.kind === "broken" && [404, 410].includes(r.outcome.status ?? 0),
).length;
const flagged = report.filter((r) => r.change?.to.status === "needs-review");
const baselines = report.filter((r) => r.change && !r.change.to.status).length;

const stale: string[] = [];
for (const folder of listCityIds()) {
  const { city, perks } = loadCity(folder);
  const today = todayIn(city.timezone);
  for (const p of perks) {
    if (p.status === "ended") continue;
    if (daysBetween(p.verifiedOn, today) > STALE_DAYS)
      stale.push(`perk **${p.title}**: last checked ${p.verifiedOn}`);
    if (
      p.endsOn &&
      p.endsOn >= today &&
      daysBetween(today, p.endsOn) <= ENDING_DAYS
    )
      stale.push(`perk **${p.title}**: ends ${p.endsOn}`);
  }
  for (const s of loadRegionFile(folder, "settle-in.json")?.steps ?? [])
    if (daysBetween(s.verifiedOn, today) > STALE_DAYS)
      stale.push(`step **${s.title}**: last checked ${s.verifiedOn}`);
  const last = loadRegionFile(folder, "holidays.json")?.days.at(-1)?.date;
  if (last && daysBetween(today, last) <= HOLIDAYS_WARN_DAYS)
    stale.push(`holidays (${city.name}): list ends ${last}, add next year`);
}

const list = (items: string[], max: number) =>
  items
    .slice(0, max)
    .map((s) => `- ${s}`)
    .join("\n") +
  (items.length > max ? `\n- …and ${items.length - max} more` : "");

const lines = [
  `**Student Perk Finder: daily check**`,
  `${report.length} sources checked: ${count("ok")} ok, ${dead} gone (404), ${count("broken") - dead + count("unverifiable")} blocked, timed out or unreadable.`,
];
if (flagged.length)
  lines.push(
    `\n**Proposed: mark ${flagged.length} perk(s) for review**`,
    list(
      flagged.map((r) => `${r.id} (${r.change!.to.reviewReason}): <${r.url}>`),
      8,
    ),
  );
if (baselines)
  lines.push(
    `\n${baselines} page fingerprint(s) recorded (no visible change).`,
  );
if (stale.length) lines.push(`\n**Stale or ending soon**`, list(stale, 8));
if (!flagged.length && !stale.length) lines.push(`\nNothing needs you today.`);

let out = lines.join("\n");
if (out.length > 1800) out = out.slice(0, 1797) + "…";
console.log(out);
