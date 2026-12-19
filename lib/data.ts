import {
  checkCity,
  listCityIds,
  loadCity,
  loadPrPoints,
  loadRegionFile,
  readAllowedDomains,
} from "./load-data";
import {
  fetchCityFiles,
  fetchRegionIds,
  supabaseEnabled,
} from "./supabase-data";

// App-side data access. Cached so it runs once at build: validation reads "today",
// which Next's Cache Components only allows inside a cached scope.
// Perks come from Supabase when it's configured, else from git. Both pass the same validation.
export async function getCity(id: string) {
  "use cache";
  if (supabaseEnabled) {
    const raw = await fetchCityFiles(id, readAllowedDomains());
    return raw ? checkCity(raw) : null;
  }
  return listCityIds().includes(id) ? loadCity(id) : null;
}

export async function getCityIds() {
  "use cache";
  return supabaseEnabled ? fetchRegionIds() : listCityIds();
}

export async function getHolidays(id: string) {
  "use cache";
  return listCityIds().includes(id)
    ? loadRegionFile(id, "holidays.json")
    : null;
}

export async function getSettleIn(id: string) {
  "use cache";
  return listCityIds().includes(id)
    ? loadRegionFile(id, "settle-in.json")
    : null;
}

export async function getPrPoints() {
  "use cache";
  return loadPrPoints();
}
