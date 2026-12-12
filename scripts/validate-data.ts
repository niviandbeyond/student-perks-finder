import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { listCityIds } from "../lib/load-data";
import { validateCityData, validateHolidays } from "../lib/schema";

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
  const holidaysPath = `cities/${folder}/holidays.json`;
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- path from the repo's own data folder
  if (existsSync(join(dataDir, holidaysPath))) {
    const h = validateHolidays(
      folder,
      read(holidaysPath),
      read("allowed-source-domains.json"),
    );
    if (h.ok) console.log(`✓ ${folder}: ${h.data.days.length} public holidays`);
    else {
      failed = true;
      for (const e of h.errors) console.error(`✗ ${e}`);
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
process.exit(failed ? 1 : 0);
