"use client";

import { useId, useState, type ReactNode } from "react";
import { formatDate } from "@/lib/format";
import {
  EMPTY_PROFILE,
  scorePrPoints,
  type PrLine,
  type PrProfile,
} from "@/lib/pr-points";
import type { PrFactor } from "@/lib/pr-points-rules";
import type { PrPointsFile, PrRule } from "@/lib/schema";
import { ExternalLink, Panel, SectionTitle, Tag } from "./ui";

const FACTOR_LABEL: Record<PrFactor, string> = {
  age: "Age",
  english: "English",
  employment: "Work experience",
  education: "Qualifications",
  "specialist-education": "Specialist education",
  "australian-study": "Australian study",
  "professional-year": "Professional Year",
  "community-language": "Community language",
  "regional-study": "Regional study",
  partner: "Partner",
};

const field =
  "border-ink bg-paper focus-visible:outline-pink mt-1 block min-h-11 w-full rounded-xl border-[3px] px-3 font-semibold focus-visible:outline-3";

function Select<T extends string | number>({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string;
  hint?: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="font-extrabold">
        {label}
      </label>
      {hint && <p className="text-soft text-sm font-medium">{hint}</p>}
      <select
        id={id}
        className={field}
        value={String(value)}
        onChange={(e) =>
          onChange(options.find(([v]) => String(v) === e.target.value)![0])
        }
      >
        {options.map(([v, text]) => (
          <option key={String(v)} value={String(v)}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

function Check({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="hover:bg-cream flex min-h-11 cursor-pointer items-start gap-3 rounded-xl p-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-pink focus-visible:outline-pink mt-1 size-5 shrink-0 focus-visible:outline-3"
      />
      <span>
        <span className="block font-extrabold">{label}</span>
        {hint && (
          <span className="text-soft block text-sm font-medium">{hint}</span>
        )}
      </span>
    </label>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-ink space-y-4 rounded-xl border-2 p-4">
      <legend className="font-display px-1 text-2xl tracking-wide">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

const ENGLISH = [
  ["none", "Below competent"],
  ["competent", "Competent"],
  ["proficient", "Proficient"],
  ["superior", "Superior"],
] as const;

function Points({ line }: { line: PrLine | undefined }) {
  if (!line) return <span className="text-soft">–</span>;
  if (line.points === null)
    return <span className="font-extrabold">Not yet announced</span>;
  return (
    <span className={line.notInTest ? "text-soft" : ""}>
      <span className="font-display text-2xl tracking-wide">{line.points}</span>
      <span className="text-soft block text-xs font-semibold">
        {line.label}
      </span>
    </span>
  );
}

function SourceList({ rules }: { rules: PrRule[] }) {
  return (
    <ul className="mt-2 space-y-2 text-sm font-medium">
      {rules.map((r) => (
        <li key={r.id} className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-extrabold">
            {r.label}: {r.points === null ? "not yet announced" : `${r.points}`}
          </span>
          {r.legalRef && <span className="text-soft">({r.legalRef})</span>}
          {r.note && <span className="text-soft">{r.note}</span>}
          <ExternalLink href={r.sourceUrl} className="min-h-0 text-sm">
            {r.sourceName}
          </ExternalLink>
          <span className="text-soft">
            Checked{" "}
            <time dateTime={r.verifiedOn}>{formatDate(r.verifiedOn)}</time>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function PrPointsCalculator({ data }: { data: PrPointsFile }) {
  const [p, setP] = useState<PrProfile>(EMPTY_PROFILE);
  const set =
    <K extends keyof PrProfile>(k: K) =>
    (v: PrProfile[K]) =>
      setP((old) => ({ ...old, [k]: v }));
  const ageId = useId();

  const scores = data.tests.map((t) => ({
    test: t,
    score: scorePrPoints(t, p),
  }));
  const factors = scores[0]!.score.lines.map((l) => l.factor);

  return (
    <>
      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <Panel className="space-y-5 p-4 sm:p-6">
          <SectionTitle>Your details</SectionTitle>
          <p className="text-soft font-medium">
            Points are counted at the time of invitation. Nothing you enter
            leaves this page.
          </p>

          <Group title="About you">
            <div>
              <label htmlFor={ageId} className="font-extrabold">
                Age
              </label>
              <input
                id={ageId}
                type="number"
                inputMode="numeric"
                min={16}
                max={60}
                className={field}
                value={p.age ?? ""}
                onChange={(e) => {
                  const n = Number.parseInt(e.target.value, 10);
                  set("age")(
                    Number.isFinite(n) && n >= 0 && n <= 100 ? n : null,
                  );
                }}
              />
            </div>
            <Select
              label="English test level"
              value={p.english}
              options={ENGLISH}
              onChange={set("english")}
            />
          </Group>

          <Group title="Work in your occupation">
            <p className="text-soft text-sm font-medium">
              The two tests count work differently, so there are questions for
              each.
            </p>
            <Select
              label="Skilled work outside Australia, last 10 years"
              hint="Counts now"
              value={p.overseasYears}
              options={[
                [0, "Less than 3 years"],
                [3, "3 to 4 years"],
                [5, "5 to 7 years"],
                [8, "8 years or more"],
              ]}
              onChange={set("overseasYears")}
            />
            <Select
              label="Skilled work in Australia, last 10 years"
              hint="Counts now"
              value={p.australianYears}
              options={[
                [0, "Less than 1 year"],
                [1, "1 to 2 years"],
                [3, "3 to 4 years"],
                [5, "5 to 7 years"],
                [8, "8 years or more"],
              ]}
              onChange={set("australianYears")}
            />
            <Select
              label="At least 2 years' work in the last 10, by ANZSCO skill level"
              hint="Counts from 1 July 2027"
              value={p.workLevel}
              options={[
                ["none", "Neither"],
                ["level-1", "Skill Level 1"],
                ["level-2", "Skill Level 2"],
              ]}
              onChange={set("workLevel")}
            />
          </Group>

          <Group title="Study">
            <Select
              label="Highest qualification"
              value={p.qualification}
              options={[
                ["none", "None of these"],
                ["doctorate", "Doctorate"],
                ["bachelor", "Bachelor degree or higher"],
                ["diploma", "Diploma from an Australian institution"],
                ["trade", "Trade qualification from an Australian institution"],
                [
                  "recognised",
                  "Other qualification my skills assessor recognises",
                ],
              ]}
              onChange={set("qualification")}
            />
            <Check
              label="I meet the priority skills requirement"
              hint="From 1 July 2027. The occupations haven't been announced yet."
              checked={p.prioritySkills}
              onChange={set("prioritySkills")}
            />
            <Check
              label="Australian masters by research or doctorate in STEM or ICT"
              hint="Counts now only"
              checked={p.specialistEducation}
              onChange={set("specialistEducation")}
            />
            <Check
              label="I meet the Australian study requirement"
              checked={p.australianStudy}
              onChange={set("australianStudy")}
            />
            <Check
              label="I studied in regional Australia"
              hint="Counts now. From July 2027 only for 190 and 491 visas."
              checked={p.regionalStudy}
              onChange={set("regionalStudy")}
            />
            <Check
              label="I finished a Professional Year in Australia"
              hint="Counts now only"
              checked={p.professionalYear}
              onChange={set("professionalYear")}
            />
            <Check
              label="I hold a NAATI community language credential"
              checked={p.communityLanguage}
              onChange={set("communityLanguage")}
            />
          </Group>

          <Group title="Partner">
            <Select
              label="Your partner situation"
              value={p.partner}
              options={[
                ["none", "Single, or partner is an Australian citizen or PR"],
                ["applying", "Partner is applying for the visa with me"],
                ["other", "Partner is not applying with me"],
              ]}
              onChange={set("partner")}
            />
            {p.partner === "applying" && (
              <>
                <Check
                  label="My partner is under 45"
                  checked={p.partnerUnder45}
                  onChange={set("partnerUnder45")}
                />
                <Select
                  label="Partner's English test level"
                  value={p.partnerEnglish}
                  options={ENGLISH}
                  onChange={set("partnerEnglish")}
                />
                <Check
                  label="My partner has a suitable skills assessment"
                  hint="For an occupation on the same list as mine. Counts now."
                  checked={p.partnerSkillsAssessment}
                  onChange={set("partnerSkillsAssessment")}
                />
                <Select
                  label="Partner's highest qualification"
                  hint="Counts from 1 July 2027"
                  value={p.partnerEducation}
                  options={[
                    ["none", "Below a bachelor degree"],
                    ["bachelor", "Bachelor degree or higher"],
                    ["doctorate", "Doctorate"],
                  ]}
                  onChange={set("partnerEducation")}
                />
              </>
            )}
          </Group>
        </Panel>

        <Panel tone="ink" className="p-4 sm:p-6 lg:sticky lg:top-4">
          <h2 className="font-display text-3xl tracking-wide">Your points</h2>
          <dl className="mt-4 grid grid-cols-2 gap-3" aria-live="polite">
            {scores.map(({ test, score }) => (
              <div
                key={test.id}
                className="bg-paper text-ink rounded-xl border-[3px] border-white p-3"
              >
                <dt className="text-sm font-extrabold">{test.name}</dt>
                <dd className="font-display text-5xl tracking-wide">
                  {score.total}
                  {score.incomplete && (
                    <span className="block font-sans text-xs font-bold">
                      plus values not yet announced
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm font-semibold">
            A points total, added up from the official tables below.
          </p>
        </Panel>
      </div>

      <section aria-labelledby="breakdown" className="mt-12">
        <div className="flex flex-wrap items-center gap-3">
          <SectionTitle id="breakdown">Side by side</SectionTitle>
          <Tag className="bg-lemon">{data.visa}</Tag>
        </div>
        <Panel className="mt-4 overflow-x-auto p-2 sm:p-4">
          <table className="w-full min-w-[32rem] text-left">
            <caption className="sr-only">
              Points per factor now and from 1 July 2027
            </caption>
            <thead>
              <tr className="border-ink border-b-[3px]">
                <th scope="col" className="p-2 font-extrabold">
                  Factor
                </th>
                {scores.map(({ test }) => (
                  <th key={test.id} scope="col" className="p-2 font-extrabold">
                    {test.name}
                    <span className="text-soft block text-xs font-semibold">
                      {test.appliesTo}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {factors.map((f) => (
                <tr key={f} className="border-ink/20 border-b-2 align-top">
                  <th scope="row" className="p-2 font-extrabold">
                    {FACTOR_LABEL[f]}
                  </th>
                  {scores.map(({ test, score }) => (
                    <td key={test.id} className="p-2">
                      <Points line={score.lines.find((l) => l.factor === f)} />
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <th
                  scope="row"
                  className="font-display p-2 text-2xl tracking-wide"
                >
                  Total
                </th>
                {scores.map(({ test, score }) => (
                  <td
                    key={test.id}
                    className="font-display p-2 text-3xl tracking-wide"
                  >
                    {score.total}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </Panel>
      </section>

      <section aria-labelledby="dates" className="mt-12">
        <SectionTitle id="dates">Key dates</SectionTitle>
        <ol className="mt-4 space-y-3">
          {data.keyDates.map((k) => (
            <Panel as="li" key={k.date} className="p-4">
              <time
                dateTime={k.date}
                className="font-display text-2xl tracking-wide"
              >
                {formatDate(k.date)}
              </time>
              <p className="font-medium">{k.text}</p>
              <p className="flex flex-wrap items-center gap-3 text-sm font-semibold">
                <ExternalLink href={k.sourceUrl}>{k.sourceName}</ExternalLink>
                <span className="text-soft">
                  Checked{" "}
                  <time dateTime={k.verifiedOn}>
                    {formatDate(k.verifiedOn)}
                  </time>
                </span>
              </p>
            </Panel>
          ))}
        </ol>
      </section>

      <section aria-labelledby="sources" className="mt-12">
        <SectionTitle id="sources">Where every number comes from</SectionTitle>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {data.tests.map((t) => (
            <Panel key={t.id} className="p-4">
              <details>
                <summary className="hover:bg-cream focus-visible:outline-pink -m-2 cursor-pointer rounded-xl p-2 font-extrabold focus-visible:outline-3">
                  {t.name}: {t.rules.length} rules
                </summary>
                <SourceList rules={t.rules} />
              </details>
            </Panel>
          ))}
        </div>
        <Panel tone="pink" as="section" className="mt-6 p-4">
          <h3 className="font-display text-2xl tracking-wide">Read this</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 font-semibold">
            {data.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </Panel>
      </section>
    </>
  );
}
