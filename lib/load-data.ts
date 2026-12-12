import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  validateCityData,
  validateRegionFile,
  type CityData,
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

/** Reads and validates one city's data. Throws with every problem listed if it is invalid. */
export function loadCity(folder: string): CityData {
  const dir = join(DATA_DIR, "cities", folder);
  const result = validateCityData({
    folder,
    city: readJson(join(dir, "city.json")),
    universities: readJson(join(dir, "universities.json")),
    perks: readJson(join(dir, "perks.json")),
    allowedDomains: readJson(join(DATA_DIR, "allowed-source-domains.json")),
  });
  if (!result.ok)
    throw new Error(`Invalid data:\n  ${result.errors.join("\n  ")}`);
  return result.data;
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
