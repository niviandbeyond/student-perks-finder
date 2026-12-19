import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { todayIn } from "../lib/format";
import { listCityIds } from "../lib/load-data";
import {
  REGION_FILES,
  validateCityData,
  validatePrPointsFile,
  validateRegionFile,
  type RegionFile,
} from "../lib/schema";

// Build gate: lists every error across every city, exits 1 if any.
const dataDir = join(process.cwd(), "data");
const read = (p: string): unknown =>
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- paths come from the repo's own data folder
  JSON.parse(readFileSync(join(dataDir, p), "utf8"));

let failed = false;
for (const folder of listCityIds()) {
  let result;
  try {
    result = validateCityData({
      folder,
      city: read(`cities/${folder}/city.json`),
      universities: read(`cities/${folder}/universities.json`),
      perks: read(`cities/${folder}/perks.json`),
      allowedDomains: read("allowed-source-domains.json"),
    });
  } catch (e) {
    console.error(`✗ ${folder}: ${(e as Error).message}`);
    failed = true;
    continue;
  }
  for (const name of Object.keys(REGION_FILES) as RegionFile[]) {
    const path = `cities/${folder}/${name}`;
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- path from the repo's own data folder
    if (!existsSync(join(dataDir, path))) continue;
    const r = validateRegionFile(
      folder,
      name,
      read(path),
      read("allowed-source-domains.json"),
    );
    if (r.ok) console.log(`✓ ${folder}: ${name}`);
    else {
      failed = true;
      for (const e of r.errors) console.error(`✗ ${e}`);
    }
  }
  for (const w of result.warnings) console.warn(`  warning: ${w}`);
  if (result.ok) {
    console.log(
      `✓ ${folder}: ${result.data.universities.length} universities, ${result.data.perks.length} perks`,
    );
  } else {
    failed = true;
    console.error(`✗ ${folder}:`);
    for (const e of result.errors) console.error(`  ${e}`);
  }
}
// The PR points test is national, so it sits beside the region folders.
try {
  const pr = validatePrPointsFile(
    read("pr-points.json"),
    read("allowed-source-domains.json"),
    todayIn("Australia/Sydney"),
  );
  if (pr.ok)
    console.log(
      `✓ pr-points.json: ${pr.data.tests.map((t) => `${t.rules.length} rules (${t.id})`).join(", ")}`,
    );
  else {
    failed = true;
    for (const e of pr.errors) console.error(`✗ ${e}`);
  }
} catch (e) {
  console.error(`✗ pr-points.json: ${(e as Error).message}`);
  failed = true;
}
process.exit(failed ? 1 : 0);
