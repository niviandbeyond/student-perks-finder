import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EMPTY_PROFILE, scorePrPoints, type PrProfile } from "../lib/pr-points";
import { validatePrPointsFile, type PrPointsFile } from "../lib/schema";

const TODAY = "2026-12-19";
const raw = JSON.parse(
  readFileSync(join(__dirname, "../data/pr-points.json"), "utf8"),
) as PrPointsFile;
const domains = JSON.parse(
  readFileSync(join(__dirname, "../data/allowed-source-domains.json"), "utf8"),
);

const result = validatePrPointsFile(raw, domains, TODAY);
if (!result.ok) throw new Error(result.errors.join("\n"));
const data = result.data;
const test = (id: string) => data.tests.find((t) => t.id === id)!;
const score = (id: string, over: Partial<PrProfile>) =>
  scorePrPoints(test(id), { ...EMPTY_PROFILE, ...over });
const pts = (id: string, over: Partial<PrProfile>, factor: string) =>
  score(id, over).lines.find((l) => l.factor === factor)!.points;

describe("pr-points data file", () => {
  it("validates, with a source and check date on every rule", () => {
    for (const t of data.tests)
      for (const r of t.rules) {
        expect(r.sourceUrl).toMatch(/^https:\/\//);
        expect(r.verifiedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
  });

  it("fails when a rule loses its source", () => {
    const broken = structuredClone(raw);
    delete (
      broken.tests[0]!.rules[0] as Partial<(typeof raw.tests)[0]["rules"][0]>
    ).sourceUrl;
    const r = validatePrPointsFile(broken, domains, TODAY);
    expect(r.ok).toBe(false);
  });

  it("fails when a rule the code needs is missing", () => {
    const broken = structuredClone(raw);
    broken.tests[1]!.rules = broken.tests[1]!.rules.filter(
      (r) => r.id !== "priority-skills",
    );
    const r = validatePrPointsFile(broken, domains, TODAY);
    expect(r.ok ? [] : r.errors).toContainEqual(
      expect.stringContaining("missing rule 'priority-skills'"),
    );
  });

  it("fails on a source outside the allowlist", () => {
    const broken = structuredClone(raw);
    broken.tests[0]!.rules[0]!.sourceUrl = "https://visa-blog.example.org/x";
    const r = validatePrPointsFile(broken, domains, TODAY);
    expect(r.ok ? [] : r.errors).toContainEqual(
      expect.stringContaining("visa-blog.example.org"),
    );
  });

  it("fails on a check date in the future", () => {
    const r = validatePrPointsFile(raw, domains, "2026-12-01");
    expect(r.ok).toBe(false);
  });

  it("allows an unannounced value (null points)", () => {
    const later = structuredClone(raw);
    later.tests[1]!.rules.find((r) => r.id === "priority-skills")!.points =
      null;
    expect(validatePrPointsFile(later, domains, TODAY).ok).toBe(true);
  });
});

describe("age", () => {
  it.each([
    [24, 25, 40],
    [25, 30, 40],
    [29, 30, 40],
    [30, 30, 32],
    [33, 25, 32],
    [36, 25, 24],
    [39, 25, 16],
    [41, 15, 8],
    [43, 15, 4],
    [44, 15, 0],
    [45, 0, 0],
    [20, 25, 35],
  ])("age %i: %i now, %i from July 2027", (age, now, later) => {
    expect(pts("current", { age }, "age")).toBe(now);
    expect(pts("july-2027", { age }, "age")).toBe(later);
  });

  it("scores 0 until an age is entered", () => {
    expect(pts("current", { age: null }, "age")).toBe(0);
  });
});

describe("english", () => {
  it.each([
    ["none", 0, 0],
    ["competent", 0, 0],
    ["proficient", 10, 20],
    ["superior", 20, 40],
  ] as const)("%s: %i now, %i later", (english, now, later) => {
    expect(pts("current", { english }, "english")).toBe(now);
    expect(pts("july-2027", { english }, "english")).toBe(later);
  });
});

describe("work experience", () => {
  it("adds overseas and Australian work now, capped at 20", () => {
    expect(
      pts("current", { overseasYears: 3, australianYears: 1 }, "employment"),
    ).toBe(10);
    expect(
      pts("current", { overseasYears: 8, australianYears: 5 }, "employment"),
    ).toBe(20);
  });

  it("uses skill level from July 2027 and ignores years", () => {
    expect(pts("july-2027", { overseasYears: 8 }, "employment")).toBe(0);
    expect(pts("july-2027", { workLevel: "level-1" }, "employment")).toBe(20);
    expect(pts("july-2027", { workLevel: "level-2" }, "employment")).toBe(10);
  });
});

describe("qualifications", () => {
  it.each([
    ["doctorate", 20, 50],
    ["bachelor", 15, 20],
    ["diploma", 10, 10],
    ["trade", 10, 10],
    ["recognised", 10, 10],
    ["none", 0, 0],
  ] as const)("%s: %i now, %i later", (qualification, now, later) => {
    expect(pts("current", { qualification }, "education")).toBe(now);
    expect(pts("july-2027", { qualification }, "education")).toBe(later);
  });

  it("counts priority skills from July 2027 only, highest item in the group", () => {
    expect(pts("current", { prioritySkills: true }, "education")).toBe(0);
    expect(
      pts(
        "july-2027",
        { prioritySkills: true, qualification: "trade" },
        "education",
      ),
    ).toBe(50);
  });
});

describe("factors that change", () => {
  it("drops specialist education, Professional Year and regional study (189) in July 2027", () => {
    const on = {
      specialistEducation: true,
      professionalYear: true,
      regionalStudy: true,
    };
    expect(pts("current", on, "specialist-education")).toBe(10);
    expect(pts("current", on, "professional-year")).toBe(5);
    expect(pts("current", on, "regional-study")).toBe(5);
    expect(pts("july-2027", on, "specialist-education")).toBe(0);
    expect(pts("july-2027", on, "professional-year")).toBe(0);
    expect(pts("july-2027", on, "regional-study")).toBe(0);
  });

  it("keeps Australian study and community language at 5", () => {
    const on = { australianStudy: true, communityLanguage: true };
    for (const id of ["current", "july-2027"]) {
      expect(pts(id, on, "australian-study")).toBe(5);
      expect(pts(id, on, "community-language")).toBe(5);
    }
  });
});

describe("partner", () => {
  const applying = { partner: "applying" as const, partnerUnder45: true };

  it("single or citizen partner: 10 now, 20 later", () => {
    expect(pts("current", { partner: "none" }, "partner")).toBe(10);
    expect(pts("july-2027", { partner: "none" }, "partner")).toBe(20);
  });

  it("skilled partner now needs competent English and a skills assessment", () => {
    expect(
      pts(
        "current",
        {
          ...applying,
          partnerEnglish: "competent",
          partnerSkillsAssessment: true,
        },
        "partner",
      ),
    ).toBe(10);
    expect(
      pts("current", { ...applying, partnerEnglish: "competent" }, "partner"),
    ).toBe(5);
    expect(
      pts("current", { ...applying, partnerEnglish: "none" }, "partner"),
    ).toBe(0);
  });

  it.each([
    ["doctorate", "superior", 20],
    ["doctorate", "proficient", 15],
    ["doctorate", "competent", 10],
    ["bachelor", "superior", 15],
    ["bachelor", "proficient", 10],
    ["bachelor", "competent", 5],
    ["none", "superior", 10],
    ["none", "proficient", 5],
    ["none", "competent", 0],
  ] as const)(
    "July 2027: partner %s with %s English scores %i",
    (partnerEducation, partnerEnglish, want) => {
      expect(
        pts(
          "july-2027",
          { ...applying, partnerEducation, partnerEnglish },
          "partner",
        ),
      ).toBe(want);
    },
  );

  it("gives no July 2027 partner points at 45 or over, or when not applying", () => {
    expect(
      pts(
        "july-2027",
        {
          ...applying,
          partnerUnder45: false,
          partnerEducation: "doctorate",
          partnerEnglish: "superior",
        },
        "partner",
      ),
    ).toBe(0);
    expect(pts("july-2027", { partner: "other" }, "partner")).toBe(0);
  });
});

describe("totals", () => {
  it("adds every factor", () => {
    const p = {
      age: 27,
      english: "superior" as const,
      overseasYears: 3 as const,
      workLevel: "level-1" as const,
      qualification: "bachelor" as const,
      australianStudy: true,
    };
    // now: 30 + 20 + 5 + 15 + 5 + partner 10 = 85
    expect(score("current", p).total).toBe(85);
    // July 2027: 40 + 40 + 20 + 20 + 5 + partner 20 = 145
    expect(score("july-2027", p).total).toBe(145);
  });

  it("flags an incomplete total when a value isn't announced", () => {
    const later = structuredClone(data);
    later.tests[1]!.rules.find((r) => r.id === "priority-skills")!.points =
      null;
    const s = scorePrPoints(later.tests[1]!, {
      ...EMPTY_PROFILE,
      prioritySkills: true,
    });
    expect(s.incomplete).toBe(true);
    expect(s.lines.find((l) => l.factor === "education")!.points).toBeNull();
  });
});
