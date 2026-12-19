import { z } from "zod";
import { CATEGORY_IDS } from "./categories";
import { todayIn as todayInTz } from "./format";
import { isHostAllowed, parseHttpsUrl } from "./safe-url";
import { PR_FACTORS, PR_RULE_IDS, PR_TEST_IDS } from "./pr-points-rules";

const slug = z
  .string()
  .max(80)
  .refine(
    (s) => s.split("-").every((part) => /^[a-z0-9]+$/.test(part)),
    "must be a lowercase slug like 'my-perk'",
  );
const isoDate = z.iso.date();
const text = (max: number) => z.string().trim().min(1).max(max);
const steps = z.array(text(300));
const httpsUrl = z
  .string()
  .refine(
    (s) => parseHttpsUrl(s) !== null,
    "must be a plain https:// URL (no credentials or IP address)",
  );

export const citySchema = z.strictObject({
  schemaVersion: z.literal(1),
  id: slug,
  name: text(80),
  country: z
    .string()
    .regex(/^[A-Z]{2}$/, "must be an ISO country code like 'AU'"),
  timezone: z.string().refine((tz) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }, "must be an IANA timezone like 'Australia/Melbourne'"),
});

export const universitySchema = z.strictObject({
  id: slug,
  name: text(120),
  shortName: text(30),
  website: httpsUrl,
});

export const universitiesFileSchema = z.strictObject({
  schemaVersion: z.literal(1),
  universities: z.array(universitySchema).min(1),
});

export const perkSchema = z
  .strictObject({
    id: slug,
    title: text(80),
    category: z.enum(CATEGORY_IDS),
    universities: z.union([z.literal("all"), z.array(slug).min(1)]),
    // Who can get it by residency status.
    audience: z.enum(["everyone", "domestic", "international"]),
    description: text(240),
    howToGet: steps.min(1),
    whatToPrepare: steps,
    watchOuts: steps,
    sourceUrl: httpsUrl,
    sourceName: text(80),
    verifiedOn: isoDate,
    isTemporary: z.boolean(),
    endsOn: isoDate.optional(),
    status: z.enum(["active", "needs-review", "ended"]),
    contentHash: z
      .string()
      .regex(/^sha256:[0-9a-f]{64}$/, "must be 'sha256:<64 hex chars>'")
      .nullable(),
    reviewReason: z
      .enum([
        "content-changed",
        "source-broken",
        "expired",
        "source-unreadable",
      ])
      .nullable(),
    placeholder: z.literal(true).optional(),
  })
  .superRefine((p, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (p.isTemporary !== (p.endsOn !== undefined))
      issue(
        "endsOn",
        "endsOn is required when isTemporary is true, and not allowed otherwise",
      );
    if ((p.status === "needs-review") !== (p.reviewReason !== null))
      issue(
        "reviewReason",
        "reviewReason must be set when status is 'needs-review', and null otherwise",
      );
    if (p.placeholder && !p.title.startsWith("[PLACEHOLDER]"))
      issue(
        "title",
        "placeholder perks must have a title starting with '[PLACEHOLDER]'",
      );
    if (
      Array.isArray(p.universities) &&
      new Set(p.universities).size !== p.universities.length
    )
      issue("universities", "university ids must be unique");
  });

export const perksFileSchema = z.strictObject({
  schemaVersion: z.literal(1),
  perks: z.array(perkSchema),
});

export const allowedDomainsSchema = z.strictObject({
  domains: z
    .array(
      z
        .string()
        .max(253)
        .refine((d) => {
          const labels = d.split(".");
          return (
            labels.length >= 2 &&
            labels.every((l) => /^[a-z0-9-]+$/.test(l)) &&
            /^[a-z]{2,}$/.test(labels.at(-1)!)
          );
        }, "must be a lowercase hostname"),
    )
    .min(1)
    .refine(
      (d) => !d.includes("example.com"),
      "example.com must never be allowlisted",
    ),
});

export type City = z.infer<typeof citySchema>;
export type University = z.infer<typeof universitySchema>;
export type Perk = z.infer<typeof perkSchema>;
export type CityData = {
  city: City;
  universities: University[];
  perks: Perk[];
};

export type RawCityFiles = {
  folder: string;
  city: unknown;
  universities: unknown;
  perks: unknown;
  allowedDomains: unknown;
};

export type ValidationResult =
  | { ok: true; data: CityData; warnings: string[] }
  | { ok: false; errors: string[]; warnings: string[] };

function formatIssues(file: string, error: z.ZodError): string[] {
  return error.issues.map(
    (i) => `${file}: ${i.path.map(String).join(".") || "(root)"}: ${i.message}`,
  );
}

function duplicates(ids: string[]): string[] {
  return [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
}

/** Validates one city's files, including cross-file rules. `today` defaults to today in the city's timezone. */
export function validateCityData(
  raw: RawCityFiles,
  today?: string,
): ValidationResult {
  const dir = `data/cities/${raw.folder}`;
  const city = citySchema.safeParse(raw.city);
  const unis = universitiesFileSchema.safeParse(raw.universities);
  const perks = perksFileSchema.safeParse(raw.perks);
  const domains = allowedDomainsSchema.safeParse(raw.allowedDomains);
  const errors = [
    ...(city.success ? [] : formatIssues(`${dir}/city.json`, city.error)),
    ...(unis.success
      ? []
      : formatIssues(`${dir}/universities.json`, unis.error)),
    ...(perks.success ? [] : formatIssues(`${dir}/perks.json`, perks.error)),
    ...(domains.success
      ? []
      : formatIssues("data/allowed-source-domains.json", domains.error)),
  ];
  if (!city.success || !unis.success || !perks.success || !domains.success)
    return { ok: false, errors, warnings: [] };

  const warnings: string[] = [];
  const allowed = domains.data.domains;
  const universities = unis.data.universities;
  const perkList = perks.data.perks;
  const now = today ?? todayInTz(city.data.timezone);
  const uniIds = new Set(universities.map((u) => u.id));

  if (city.data.id !== raw.folder)
    errors.push(
      `${dir}/city.json: id: '${city.data.id}' must equal the folder name '${raw.folder}'`,
    );
  for (const id of duplicates(universities.map((u) => u.id)))
    errors.push(`${dir}/universities.json: duplicate university id '${id}'`);
  for (const id of duplicates(perkList.map((p) => p.id)))
    errors.push(`${dir}/perks.json: duplicate perk id '${id}'`);

  universities.forEach((u, i) => {
    if (!isHostAllowed(parseHttpsUrl(u.website)!.hostname, allowed))
      errors.push(
        `${dir}/universities.json: universities.${i}.website: domain is not in data/allowed-source-domains.json`,
      );
  });

  perkList.forEach((p, i) => {
    const at = `${dir}/perks.json: perks.${i} ('${p.id}')`;
    const host = parseHttpsUrl(p.sourceUrl)!.hostname;
    const isExample = host === "example.com" || host.endsWith(".example.com");
    if (isExample ? !p.placeholder : !isHostAllowed(host, allowed))
      errors.push(
        isExample
          ? `${at}.sourceUrl: example.com is only allowed on placeholder perks`
          : `${at}.sourceUrl: domain '${host}' is not in data/allowed-source-domains.json`,
      );
    if (Array.isArray(p.universities))
      for (const u of p.universities.filter((u) => !uniIds.has(u)))
        errors.push(`${at}.universities: unknown university id '${u}'`);
    if (p.verifiedOn > now)
      errors.push(
        `${at}.verifiedOn: ${p.verifiedOn} is in the future (today is ${now})`,
      );
    if (p.status === "active" && p.endsOn && p.endsOn < now)
      warnings.push(
        `${at}: active but endsOn ${p.endsOn} has passed (the checker will flag it)`,
      );
  });

  return errors.length
    ? { ok: false, errors, warnings }
    : {
        ok: true,
        data: { city: city.data, universities, perks: perkList },
        warnings,
      };
}

export const holidaysFileSchema = z
  .strictObject({
    sourceUrl: httpsUrl,
    sourceName: text(200),
    verifiedOn: isoDate,
    notes: z.array(text(400)),
    days: z.array(z.strictObject({ date: isoDate, name: text(80) })).min(1),
  })
  .refine(
    (h) => h.days.every((d, i) => i === 0 || h.days[i - 1]!.date < d.date),
    "days must be sorted by date with no duplicates",
  );

export type Holidays = z.infer<typeof holidaysFileSchema>;

export const settleInFileSchema = z.strictObject({
  steps: z
    .array(
      z.strictObject({
        id: slug,
        title: text(120),
        audience: z.enum(["everyone", "domestic", "international"]),
        when: z.enum(["before-arrival", "after-arrival"]),
        why: text(300),
        steps: steps.min(1),
        bring: z.array(text(300)),
        watchOuts: z.array(text(300)),
        sourceUrl: httpsUrl,
        sourceName: text(120),
        /** Other official pages a step's facts come from. */
        moreSources: z
          .array(z.strictObject({ url: httpsUrl, name: text(120) }))
          .optional(),
        verifiedOn: isoDate,
      }),
    )
    .min(1)
    .refine(
      (s) => new Set(s.map((x) => x.id)).size === s.length,
      "step ids must be unique",
    ),
});

export type SettleIn = z.infer<typeof settleInFileSchema>;

/** Optional per-region files beside perks.json: name → schema, and where its source URLs are. */
export const REGION_FILES = {
  "holidays.json": {
    schema: holidaysFileSchema,
    urls: (d: Holidays) => [d.sourceUrl],
  },
  "settle-in.json": {
    schema: settleInFileSchema,
    urls: (d: SettleIn) =>
      d.steps.flatMap((s) => [
        s.sourceUrl,
        ...(s.moreSources ?? []).map((m) => m.url),
      ]),
  },
} as const;
export type RegionFile = keyof typeof REGION_FILES;
type RegionData<F extends RegionFile> = z.infer<
  (typeof REGION_FILES)[F]["schema"]
>;

/** Validates one optional region file, including the source-domain allowlist. */
export function validateRegionFile<F extends RegionFile>(
  folder: string,
  name: F,
  raw: unknown,
  allowedDomains: unknown,
): { ok: true; data: RegionData<F> } | { ok: false; errors: string[] } {
  const file = `data/cities/${folder}/${name}`;
  const spec = REGION_FILES[name];
  const parsed = spec.schema.safeParse(raw);
  const d = allowedDomainsSchema.safeParse(allowedDomains);
  if (!parsed.success)
    return { ok: false, errors: formatIssues(file, parsed.error) };
  if (!d.success)
    return {
      ok: false,
      errors: formatIssues("data/allowed-source-domains.json", d.error),
    };
  const data = parsed.data as RegionData<F>;
  const errors = (spec.urls as (x: RegionData<F>) => string[])(data)
    .map((u) => parseHttpsUrl(u)!.hostname)
    .filter((host) => !isHostAllowed(host, d.data.domains))
    .map(
      (host) =>
        `${file}: source domain '${host}' is not in data/allowed-source-domains.json`,
    );
  return errors.length ? { ok: false, errors } : { ok: true, data };
}

// PR points test (national, not per region). Every rule carries its own official source and check date;
// points is null where the value hasn't been published, and the UI says "not yet announced".
const sourced = {
  sourceUrl: httpsUrl,
  sourceName: text(120),
  verifiedOn: isoDate,
};

const prRuleSchema = z
  .strictObject({
    id: slug,
    factor: z.enum(PR_FACTORS),
    label: text(120),
    points: z.number().int().min(0).max(100).nullable(),
    minAge: z.number().int().min(0).max(100).optional(),
    maxAge: z.number().int().min(0).max(100).optional(),
    legalRef: text(60).optional(),
    note: text(200).optional(),
    ...sourced,
  })
  .superRefine((r, ctx) => {
    const isAge = r.factor === "age";
    const hasRange = r.minAge !== undefined && r.maxAge !== undefined;
    if (
      isAge !== hasRange ||
      (r.minAge === undefined) !== (r.maxAge === undefined)
    )
      ctx.addIssue({
        code: "custom",
        path: ["minAge"],
        message:
          "age rules need minAge and maxAge; other rules must have neither",
      });
    if (hasRange && r.minAge! > r.maxAge!)
      ctx.addIssue({
        code: "custom",
        path: ["maxAge"],
        message: "maxAge must not be below minAge",
      });
  });

export const prPointsFileSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    visa: text(120),
    notes: z.array(text(400)).min(1),
    keyDates: z.array(
      z.strictObject({ date: isoDate, text: text(300), ...sourced }),
    ),
    tests: z
      .array(
        z.strictObject({
          id: z.enum(PR_TEST_IDS),
          name: text(40),
          appliesTo: text(120),
          rules: z.array(prRuleSchema).min(1),
        }),
      )
      .length(PR_TEST_IDS.length),
  })
  .superRefine((f, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });
    PR_TEST_IDS.forEach((id) => {
      const ti = f.tests.findIndex((t) => t.id === id);
      if (ti < 0) return issue(["tests"], `missing test '${id}'`);
      const have = f.tests[ti]!.rules.map((r) => r.id);
      const want: readonly string[] = PR_RULE_IDS[id];
      for (const r of want.filter((r) => !have.includes(r)))
        issue(["tests", ti, "rules"], `missing rule '${r}'`);
      for (const r of have.filter((r) => !want.includes(r)))
        issue(["tests", ti, "rules"], `unknown rule '${r}'`);
      for (const r of have.filter((r, i) => have.indexOf(r) !== i))
        issue(["tests", ti, "rules"], `duplicate rule '${r}'`);
      const ages = f.tests[ti]!.rules.filter((r) => r.factor === "age").sort(
        (a, b) => a.minAge! - b.minAge!,
      );
      ages.forEach((a, i) => {
        if (i > 0 && a.minAge! <= ages[i - 1]!.maxAge!)
          issue(["tests", ti, "rules"], `age bands overlap at '${a.id}'`);
      });
    });
  });

export type PrPointsFile = z.infer<typeof prPointsFileSchema>;
export type PrTest = PrPointsFile["tests"][number];
export type PrRule = PrTest["rules"][number];

/** Every source URL in the points file, for the domain allowlist check. */
export function prPointsUrls(f: PrPointsFile): string[] {
  return [
    ...f.keyDates.map((d) => d.sourceUrl),
    ...f.tests.flatMap((t) => t.rules.map((r) => r.sourceUrl)),
  ];
}

/** Validates data/pr-points.json, including the source-domain allowlist and future check dates. */
export function validatePrPointsFile(
  raw: unknown,
  allowedDomains: unknown,
  today: string,
): { ok: true; data: PrPointsFile } | { ok: false; errors: string[] } {
  const file = "data/pr-points.json";
  const parsed = prPointsFileSchema.safeParse(raw);
  const d = allowedDomainsSchema.safeParse(allowedDomains);
  if (!parsed.success)
    return { ok: false, errors: formatIssues(file, parsed.error) };
  if (!d.success)
    return {
      ok: false,
      errors: formatIssues("data/allowed-source-domains.json", d.error),
    };
  const errors = prPointsUrls(parsed.data)
    .map((u) => parseHttpsUrl(u)!.hostname)
    .filter((host) => !isHostAllowed(host, d.data.domains))
    .map(
      (host) =>
        `${file}: source domain '${host}' is not in data/allowed-source-domains.json`,
    );
  const dates = [
    ...parsed.data.keyDates.map((k) => k.verifiedOn),
    ...parsed.data.tests.flatMap((t) => t.rules.map((r) => r.verifiedOn)),
  ];
  for (const v of new Set(dates.filter((v) => v > today)))
    errors.push(
      `${file}: verifiedOn ${v} is in the future (today is ${today})`,
    );
  return errors.length
    ? { ok: false, errors }
    : { ok: true, data: parsed.data };
}
