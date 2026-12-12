import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { validateCityData, type CityData } from "./schema";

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
