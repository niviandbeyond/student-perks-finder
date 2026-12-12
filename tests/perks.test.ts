import { describe, expect, it } from "vitest";
import { filterPerks, normalizeText } from "../lib/perks";
import type { Perk } from "../lib/schema";

const base: Perk = {
  id: "a",
  title: "Free breakfast",
  category: "food",
  universities: "all",
  audience: "everyone",
  description: "Toast and coffee.",
  howToGet: ["Turn up."],
  whatToPrepare: [],
  watchOuts: [],
  sourceUrl: "https://www.rmit.edu.au/",
  sourceName: "RMIT",
  verifiedOn: "2026-12-01",
  isTemporary: false,
  status: "active",
  contentHash: null,
  reviewReason: null,
};
const perks: Perk[] = [
  base,
  {
    ...base,
    id: "b",
    title: "Café discount",
    category: "food",
    universities: ["rmit"],
  },
  {
    ...base,
    id: "c",
    title: "Myki concession",
    category: "transport",
    universities: ["monash"],
  },
  { ...base, id: "d", title: "Old perk", status: "ended" },
];
const ids = (q: string, category = "all", university = "all") =>
  filterPerks(perks, { query: q, category: category as never, university }).map(
    (p) => p.id,
  );

describe("filterPerks", () => {
  it("hides ended perks", () => expect(ids("")).toEqual(["a", "b", "c"]));
  it("filters by category", () => expect(ids("", "transport")).toEqual(["c"]));
  it("keeps 'all' perks plus the chosen university's", () =>
    expect(ids("", "all", "rmit")).toEqual(["a", "b"]));
  it("is case and accent insensitive", () =>
    expect(ids("CAFE")).toEqual(["b"]));
  it("ANDs multiple words", () => {
    expect(ids("myki concession")).toEqual(["c"]);
    expect(ids("myki breakfast")).toEqual([]);
  });
  it("ignores extra whitespace", () =>
    expect(ids("   ")).toEqual(["a", "b", "c"]));
});

describe("normalizeText", () => {
  it("strips diacritics and collapses spaces", () =>
    expect(normalizeText("  Café   MYKI ")).toBe("cafe myki"));
});

describe("audience filter", () => {
  const list: Perk[] = [
    { ...base, id: "e", audience: "everyone" },
    { ...base, id: "d", audience: "domestic" },
    { ...base, id: "i", audience: "international" },
  ];
  const run = (audience: "everyone" | "domestic" | "international") =>
    filterPerks(list, {
      query: "",
      category: "all",
      university: "all",
      audience,
    }).map((p) => p.id);
  it("shows everything for 'everyone'", () =>
    expect(run("everyone")).toEqual(["e", "d", "i"]));
  it("hides domestic-only perks from international students", () =>
    expect(run("international")).toEqual(["e", "i"]));
  it("hides international-only perks from domestic students", () =>
    expect(run("domestic")).toEqual(["e", "d"]));
});
