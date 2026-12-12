import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { todayIn } from "../../lib/format";
import { listCityIds, loadCity } from "../../lib/load-data";
import {
  applyFlags,
  mergeChanges,
  type Change,
  type CheckOutcome,
} from "./apply-flags";
import { extractText, hashText, MIN_TEXT_LENGTH } from "./extract-text";
import { isAllowedByRobots } from "./robots";
import { safeFetch } from "./safe-fetch";

// Checks every perk's official source page. Default is a dry run; --write updates perks.json
// (only status / contentHash / reviewReason). Report goes to .check-perks/report.json.
const write = process.argv.includes("--write");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const root = process.cwd();
const allowed: string[] = JSON.parse(
  readFileSync(join(root, "data/allowed-source-domains.json"), "utf8"),
).domains;
const PER_HOST_DELAY_MS = 2000;
const lastHit = new Map<string, number>();

async function politeDelay(host: string) {
  const wait = (lastHit.get(host) ?? 0) + PER_HOST_DELAY_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastHit.set(host, Date.now());
}

async function check(url: string): Promise<CheckOutcome> {
  const host = new URL(url).hostname;
  await politeDelay(host);
  if (!(await isAllowedByRobots(url, allowed)))
    return { kind: "skipped", reason: "disallowed by robots.txt" };
  await politeDelay(host);
  const res = await safeFetch(url, allowed);
  if (!res.ok) return { kind: "broken", status: res.status, error: res.error };
  const text = extractText(res.body);
  if (text.length < MIN_TEXT_LENGTH)
    return {
      kind: "unverifiable",
      reason: `only ${text.length} chars of text (JS-rendered or blocked?)`,
    };
  return { kind: "ok", hash: hashText(text) };
}

const report: {
  city: string;
  id: string;
  url: string;
  outcome: CheckOutcome;
  change: Change | null;
}[] = [];
for (const cityId of listCityIds()) {
  const { city, perks } = loadCity(cityId);
  const today = todayIn(city.timezone);
  const changes: Change[] = [];
  for (const p of perks) {
    if (only && p.id !== only) continue;
    const outcome = p.placeholder
      ? ({ kind: "skipped", reason: "placeholder" } as const)
      : await check(p.sourceUrl);
    const change = applyFlags(p, outcome, today);
    if (change) changes.push(change);
    report.push({ city: cityId, id: p.id, url: p.sourceUrl, outcome, change });
    console.log(
      `${change ? "△" : outcome.kind === "ok" ? "✓" : "·"} ${p.id}: ${outcome.kind}${change ? ` → ${change.why}` : ""}`,
    );
  }
  if (write && changes.length) {
    const file = join(root, "data/cities", cityId, "perks.json");
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- path built from repo folder names
    const raw = JSON.parse(readFileSync(file, "utf8"));
    raw.perks = mergeChanges(raw.perks, changes);
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- same repo path as above
    writeFileSync(file, JSON.stringify(raw, null, 2) + "\n");
    console.log(`wrote ${changes.length} change(s) to ${file}`);
  }
}

mkdirSync(join(root, ".check-perks"), { recursive: true });
writeFileSync(
  join(root, ".check-perks/report.json"),
  JSON.stringify(report, null, 2) + "\n",
);
const count = (k: string) => report.filter((r) => r.outcome.kind === k).length;
console.log(
  `\n${report.length} checked: ${count("ok")} ok, ${count("broken")} broken, ${count("unverifiable")} unverifiable, ${count("skipped")} skipped; ${report.filter((r) => r.change).length} change(s)${write ? "" : " (dry run)"}`,
);
