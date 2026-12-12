import { listCityIds, loadCity, loadRegionFile } from "./load-data";

// App-side data access. Cached so it runs once at build: validation reads "today",
// which Next's Cache Components only allows inside a cached scope.
export async function getCity(id: string) {
  "use cache";
  return listCityIds().includes(id) ? loadCity(id) : null;
}

export async function getCityIds() {
  "use cache";
  return listCityIds();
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
