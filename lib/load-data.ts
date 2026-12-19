import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { todayIn } from "./format";
import {
  validateCityData,
  validatePrPointsFile,
  validateRegionFile,
  type CityData,
  type RawCityFiles,
  type RegionFile,
} from "./schema";

const DATA_DIR = join(process.cwd(), "data");

function readJson(path: string): unknown {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- paths are built from DATA_DIR and repo folder names, never user input
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    throw new Error(
      `${path}: could not read or parse JSON: ${(e as Error).message}`,
    );
  }
}

export function listCityIds(): string[] {
  return readdirSync(join(DATA_DIR, "cities"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

export function readAllowedDomains(): unknown {
  return readJson(join(DATA_DIR, "allowed-source-domains.json"));
}

/** Validates one city's files from any source (git or database). Throws with every problem listed. */
export function checkCity(raw: RawCityFiles): CityData {
  const result = validateCityData(raw);
  if (!result.ok)
    throw new Error(`Invalid data:\n  ${result.errors.join("\n  ")}`);
  return result.data;
}

/** Reads and validates one city's data from git. */
export function loadCity(folder: string): CityData {
  const dir = join(DATA_DIR, "cities", folder);
  return checkCity({
    folder,
    city: readJson(join(dir, "city.json")),
    universities: readJson(join(dir, "universities.json")),
    perks: readJson(join(dir, "perks.json")),
    allowedDomains: readAllowedDomains(),
  });
}

/** Reads and validates an optional region file. Returns null when the region doesn't have it. */
export function loadRegionFile<F extends RegionFile>(folder: string, name: F) {
  const path = join(DATA_DIR, "cities", folder, name);
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- path built from DATA_DIR, a repo folder name and a fixed file name
  if (!existsSync(path)) return null;
  const result = validateRegionFile(
    folder,
    name,
    readJson(path),
    readJson(join(DATA_DIR, "allowed-source-domains.json")),
  );
  if (!result.ok)
    throw new Error(`Invalid data:\n  ${result.errors.join("\n  ")}`);
  return result.data;
}

/** Reads and validates the national PR points test file. Throws with every problem listed. */
export function loadPrPoints() {
  const result = validatePrPointsFile(
    readJson(join(DATA_DIR, "pr-points.json")),
    readAllowedDomains(),
    todayIn("Australia/Sydney"),
  );
  if (!result.ok)
    throw new Error(`Invalid data:\n  ${result.errors.join("\n  ")}`);
  return result.data;
}
