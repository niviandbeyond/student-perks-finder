import type { PrRule, PrTest } from "./schema";
import type { PrFactor } from "./pr-points-rules";

// Scores one profile against one points test. Point values come from data/pr-points.json;
// this file only decides which rule applies. It only adds up points.

export type EnglishLevel = "none" | "competent" | "proficient" | "superior";

export type PrProfile = {
  age: number | null;
  english: EnglishLevel;
  /** Years of skilled work outside Australia in the last 10 (current test). */
  overseasYears: 0 | 3 | 5 | 8;
  /** Years of skilled work in Australia in the last 10 (current test). */
  australianYears: 0 | 1 | 3 | 5 | 8;
  /** At least 2 years' work in the last 10, by ANZSCO skill level (new test). */
  workLevel: "none" | "level-2" | "level-1";
  qualification:
    "none" | "recognised" | "trade" | "diploma" | "bachelor" | "doctorate";
  prioritySkills: boolean;
  specialistEducation: boolean;
  australianStudy: boolean;
  professionalYear: boolean;
  communityLanguage: boolean;
  regionalStudy: boolean;
  /** "none": single, or partner is an Australian citizen or PR. "other": partner not applying with you. */
  partner: "none" | "applying" | "other";
  partnerUnder45: boolean;
  partnerEnglish: EnglishLevel;
  /** Suitable skills assessment for an occupation on the same list as yours (current test). */
  partnerSkillsAssessment: boolean;
  partnerEducation: "none" | "bachelor" | "doctorate";
};

export const EMPTY_PROFILE: PrProfile = {
  age: null,
  english: "competent",
  overseasYears: 0,
  australianYears: 0,
  workLevel: "none",
  qualification: "none",
  prioritySkills: false,
  specialistEducation: false,
  australianStudy: false,
  professionalYear: false,
  communityLanguage: false,
  regionalStudy: false,
  partner: "none",
  partnerUnder45: true,
  partnerEnglish: "competent",
  partnerSkillsAssessment: false,
  partnerEducation: "none",
};

export type PrLine = {
  factor: PrFactor;
  /** What counted, in plain words. */
  label: string;
  /** null when the value hasn't been announced. */
  points: number | null;
  /** The rules that produced this line, for the source links. */
  rules: PrRule[];
  /** True when this factor earns no points at all under this test. */
  notInTest?: boolean;
};

export type PrScore = {
  lines: PrLine[];
  /** Sum of the known points. */
  total: number;
  /** True when some line counts but its value isn't announced, so the total is incomplete. */
  incomplete: boolean;
};

const ENGLISH_RANK: Record<EnglishLevel, number> = {
  none: 0,
  competent: 1,
  proficient: 2,
  superior: 3,
};

function rulesById(test: PrTest) {
  const map = new Map(test.rules.map((r) => [r.id, r]));
  return (id: string): PrRule => {
    const r = map.get(id);
    // The schema guarantees every id the code uses, so this only fires on a code bug.
    if (!r) throw new Error(`points test '${test.id}' has no rule '${id}'`);
    return r;
  };
}

function line(factor: PrFactor, rules: PrRule[], label?: string): PrLine {
  if (rules.length === 0)
    return { factor, label: label ?? "No points", points: 0, rules };
  const points = rules.some((r) => r.points === null)
    ? null
    : rules.reduce((s, r) => s + r.points!, 0);
  return {
    factor,
    label: label ?? rules.map((r) => r.label).join(" + "),
    points,
    rules,
  };
}

/** The rule with the most points; an unannounced (null) value wins, since it could be anything. */
function highest(rules: PrRule[]): PrRule[] {
  if (rules.length === 0) return [];
  const unknown = rules.find((r) => r.points === null);
  if (unknown) return [unknown];
  return [rules.reduce((a, b) => (b.points! > a.points! ? b : a))];
}

function ageLine(test: PrTest, age: number | null): PrLine {
  if (age === null) return line("age", [], "Enter your age");
  const band = test.rules.find(
    (r) => r.factor === "age" && age >= r.minAge! && age <= r.maxAge!,
  );
  return band ? line("age", [band]) : line("age", [], `Age ${age}: no points`);
}

const notInTest = (factor: PrFactor, label: string): PrLine => ({
  factor,
  label,
  points: 0,
  rules: [],
  notInTest: true,
});

function scoreCurrent(test: PrTest, p: PrProfile): PrLine[] {
  const rule = rulesById(test);
  const yes = (on: boolean, factor: PrFactor, id: string) =>
    on ? line(factor, [rule(id)]) : line(factor, []);

  const english =
    p.english === "none"
      ? line("english", [], "Below competent English: no points")
      : line("english", [rule(`english-${p.english}`)]);

  const work = [
    ...(p.overseasYears ? [rule(`overseas-${p.overseasYears}`)] : []),
    ...(p.australianYears ? [rule(`australia-${p.australianYears}`)] : []),
  ];
  const cap = rule("employment-cap");
  let employment = line("employment", work);
  if (
    employment.points !== null &&
    cap.points !== null &&
    employment.points > cap.points
  )
    employment = {
      ...employment,
      label: `${employment.label} (capped)`,
      points: cap.points,
      rules: [...work, cap],
    };

  const qualId = {
    none: null,
    recognised: "qual-recognised",
    trade: "qual-diploma-or-trade",
    diploma: "qual-diploma-or-trade",
    bachelor: "qual-bachelor",
    doctorate: "qual-doctorate",
  }[p.qualification];

  const partnerEnglishOk = ENGLISH_RANK[p.partnerEnglish] >= 1;
  const partner =
    p.partner === "none"
      ? line("partner", [rule("partner-single")])
      : p.partner === "applying" &&
          p.partnerUnder45 &&
          partnerEnglishOk &&
          p.partnerSkillsAssessment
        ? line("partner", [rule("partner-skilled")])
        : p.partner === "applying" && partnerEnglishOk
          ? line("partner", [rule("partner-english")])
          : line("partner", []);

  return [
    ageLine(test, p.age),
    english,
    employment,
    line("education", qualId ? [rule(qualId)] : []),
    yes(p.specialistEducation, "specialist-education", "specialist-education"),
    yes(p.australianStudy, "australian-study", "australian-study"),
    yes(p.professionalYear, "professional-year", "professional-year"),
    yes(p.communityLanguage, "community-language", "community-language"),
    yes(p.regionalStudy, "regional-study", "regional-study"),
    partner,
  ];
}

function scoreJuly2027(test: PrTest, p: PrProfile): PrLine[] {
  const rule = rulesById(test);
  const yes = (on: boolean, factor: PrFactor, id: string) =>
    on ? line(factor, [rule(id)]) : line(factor, []);

  const english =
    p.english === "proficient" || p.english === "superior"
      ? line("english", [rule(`english-${p.english}`)])
      : line("english", [], "Competent English or below: no points");

  const education = highest([
    ...(p.prioritySkills ? [rule("priority-skills")] : []),
    ...(p.qualification !== "none" ? [rule(`qual-${p.qualification}`)] : []),
  ]);

  let partnerId: string | null = null;
  if (p.partner === "none") partnerId = "partner-single";
  else if (p.partner === "applying" && p.partnerUnder45) {
    const eng =
      p.partnerEnglish === "superior" || p.partnerEnglish === "proficient"
        ? `-${p.partnerEnglish}`
        : "";
    if (p.partnerEducation !== "none")
      partnerId = `partner-${p.partnerEducation}${eng}`;
    else if (eng) partnerId = `partner${eng}`;
  }

  return [
    ageLine(test, p.age),
    english,
    line(
      "employment",
      p.workLevel === "none" ? [] : [rule(`work-${p.workLevel}`)],
    ),
    line("education", education),
    notInTest("specialist-education", "No points in the new test"),
    yes(p.australianStudy, "australian-study", "australian-study"),
    notInTest("professional-year", "No points in the new test"),
    yes(p.communityLanguage, "community-language", "community-language"),
    notInTest("regional-study", "Only for 190 and 491 visas in the new test"),
    line("partner", partnerId ? [rule(partnerId)] : []),
  ];
}

export function scorePrPoints(test: PrTest, profile: PrProfile): PrScore {
  const lines =
    test.id === "current"
      ? scoreCurrent(test, profile)
      : scoreJuly2027(test, profile);
  return {
    lines,
    total: lines.reduce((s, l) => s + (l.points ?? 0), 0),
    incomplete: lines.some((l) => l.points === null),
  };
}
