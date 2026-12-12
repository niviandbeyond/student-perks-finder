import { describe, expect, it } from "vitest";
import { validateCityData, type RawCityFiles } from "../lib/schema";
import { parseHttpsUrl, isHostAllowed } from "../lib/safe-url";
import { todayIn } from "../lib/format";

const TODAY = "2026-12-12";

const perk = (over: Record<string, unknown> = {}) => ({
  id: "free-thing",
  title: "Free thing",
  category: "food",
  universities: "all",
  audience: "everyone",
  description: "A free thing.",
  howToGet: ["Ask for it."],
  whatToPrepare: [],
  watchOuts: [],
  sourceUrl: "https://www.unimelb.edu.au/thing",
  sourceName: "UniMelb: thing",
  verifiedOn: "2026-12-01",
  isTemporary: false,
  status: "active",
  contentHash: null,
  reviewReason: null,
  ...over,
});

const files = (
  perks: unknown[],
  over: Partial<RawCityFiles> = {},
): RawCityFiles => ({
  folder: "melbourne",
  city: {
    schemaVersion: 1,
    id: "melbourne",
    name: "Melbourne",
    country: "AU",
    timezone: "Australia/Melbourne",
  },
  universities: {
    schemaVersion: 1,
    universities: [
      {
        id: "unimelb",
        name: "The University of Melbourne",
        shortName: "UniMelb",
        website: "https://www.unimelb.edu.au",
      },
    ],
  },
  perks: { schemaVersion: 1, perks },
  allowedDomains: { domains: ["unimelb.edu.au"] },
  ...over,
});

const errorsFor = (perks: unknown[], over?: Partial<RawCityFiles>) => {
  const r = validateCityData(files(perks, over), TODAY);
  return r.ok ? [] : r.errors;
};

describe("validateCityData", () => {
  it("accepts valid data", () => {
    expect(validateCityData(files([perk()]), TODAY).ok).toBe(true);
  });

  it.each([
    "title",
    "category",
    "howToGet",
    "sourceUrl",
    "verifiedOn",
    "status",
  ])("rejects a missing %s", (key) => {
    const p = perk();
    delete (p as Record<string, unknown>)[key];
    expect(errorsFor([p]).join()).toContain(key);
  });

  it("rejects unknown keys (typos)", () => {
    expect(errorsFor([perk({ titel: "x" })]).join()).toMatch(/titel/);
  });

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "data:text/html,hi",
    "http://www.unimelb.edu.au",
    "//www.unimelb.edu.au",
    "https://user:pw@www.unimelb.edu.au",
    "https://127.0.0.1/",
    "https://[::1]/",
  ])("rejects unsafe sourceUrl %s", (url) => {
    expect(errorsFor([perk({ sourceUrl: url })]).join()).toContain("sourceUrl");
  });

  it("rejects a non-allowlisted domain, including look-alikes", () => {
    expect(
      errorsFor([perk({ sourceUrl: "https://evil.com/" })]).join(),
    ).toMatch(/not in data/);
    expect(
      errorsFor([perk({ sourceUrl: "https://notunimelb.edu.au/" })]).join(),
    ).toMatch(/not in data/);
  });

  it("allows example.com only on placeholder perks", () => {
    expect(
      errorsFor([perk({ sourceUrl: "https://example.com/x" })]).join(),
    ).toMatch(/placeholder/);
    expect(
      errorsFor([
        perk({
          sourceUrl: "https://example.com/x",
          placeholder: true,
          title: "[PLACEHOLDER] x",
        }),
      ]),
    ).toEqual([]);
  });

  it("requires a [PLACEHOLDER] title on placeholder perks", () => {
    expect(errorsFor([perk({ placeholder: true })]).join()).toMatch(
      /PLACEHOLDER/,
    );
  });

  it("rejects invalid and future dates", () => {
    expect(errorsFor([perk({ verifiedOn: "2026-02-30" })]).join()).toContain(
      "verifiedOn",
    );
    expect(errorsFor([perk({ verifiedOn: "2026-12-13" })]).join()).toMatch(
      /future/,
    );
  });

  it("requires endsOn iff isTemporary", () => {
    expect(errorsFor([perk({ isTemporary: true })]).join()).toContain("endsOn");
    expect(errorsFor([perk({ endsOn: "2027-01-01" })]).join()).toContain(
      "endsOn",
    );
    expect(
      errorsFor([perk({ isTemporary: true, endsOn: "2027-01-01" })]),
    ).toEqual([]);
  });

  it("requires reviewReason iff needs-review", () => {
    expect(errorsFor([perk({ status: "needs-review" })]).join()).toContain(
      "reviewReason",
    );
    expect(errorsFor([perk({ reviewReason: "expired" })]).join()).toContain(
      "reviewReason",
    );
  });

  it("rejects unknown universities and duplicate ids", () => {
    expect(errorsFor([perk({ universities: ["monash"] })]).join()).toMatch(
      /unknown university id 'monash'/,
    );
    expect(errorsFor([perk(), perk()]).join()).toMatch(/duplicate perk id/);
  });

  it("rejects a city id that differs from its folder", () => {
    expect(errorsFor([perk()], { folder: "sydney" }).join()).toMatch(
      /folder name/,
    );
  });

  it("warns, but does not fail, for an active perk past its end date", () => {
    const r = validateCityData(
      files([perk({ isTemporary: true, endsOn: "2026-01-01" })]),
      TODAY,
    );
    expect(r.ok).toBe(true);
    expect(r.warnings.join()).toMatch(/endsOn/);
  });
});

describe("safe-url", () => {
  it("normalises odd IPv4 forms before rejecting them", () => {
    expect(parseHttpsUrl("https://0x7f.1/")).toBeNull();
    expect(parseHttpsUrl("https://2130706433/")).toBeNull();
  });
  it("matches subdomains but not look-alike suffixes", () => {
    expect(isHostAllowed("library.unimelb.edu.au", ["unimelb.edu.au"])).toBe(
      true,
    );
    expect(isHostAllowed("fakeunimelb.edu.au", ["unimelb.edu.au"])).toBe(false);
  });
});

describe("todayIn", () => {
  it("uses the city timezone, not UTC", () => {
    // 2026-12-12 14:00 UTC is already 13 Dec in Melbourne (UTC+11).
    expect(
      todayIn("Australia/Melbourne", new Date("2026-12-12T14:00:00Z")),
    ).toBe("2026-12-13");
  });
});
