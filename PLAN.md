# Student Perks Finder — Implementation Plan

Planned with Fable on 2026-12-12; to be implemented with Opus, one phase at a time after approval.
Target: `C:\repos\student-perks-finder`.

## 1. Prerequisites

| Item     | Action                                                                                                                                                                                                                        |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node     | Upgrade 14.17 → **Node 22 LTS** (nvm-windows or the MSI installer). Pin with `.nvmrc` (`22`) and `"engines": { "node": ">=22.18 <23" }`. Node 22 reaches end-of-life around April 2027; moving to 24 later is a small change. |
| npm      | npm 10 bundled with Node 22; commit `package-lock.json`; CI uses `npm ci`.                                                                                                                                                    |
| git      | `git init -b main`; `.gitattributes` with `* text=auto eol=lf` so Prettier and CRLF do not fight on Windows.                                                                                                                  |
| gh CLI   | Optional. Without it, create the repo in the GitHub web UI.                                                                                                                                                                   |
| Accounts | GitHub (public repo gives free secret scanning and Dependabot) and Vercel Hobby (non-commercial use only).                                                                                                                    |
| Later    | Discord webhook URL (Phase 4); Gemini API key (Phase 5, optional).                                                                                                                                                            |

## 2. Folder structure

```
student-perks-finder/
├─ app/
│  ├─ layout.tsx                 # root layout: <html lang="en-AU">, skip link, Header/Footer
│  ├─ globals.css                # Tailwind import + @theme design tokens
│  ├─ not-found.tsx
│  ├─ robots.ts  sitemap.ts      # Phase 5
│  └─ [city]/
│     ├─ page.tsx                # university selector + general perks
│     └─ [university]/page.tsx   # uni perks + general perks
├─ components/                   # UI only, props-driven
│  ├─ Layout.tsx Header.tsx Footer.tsx Disclaimer.tsx
│  ├─ UniversitySelector.tsx CategoryTabs.tsx SearchBar.tsx
│  ├─ PerkExplorer.tsx           # the only stateful client component
│  ├─ PerkList.tsx PerkCard.tsx EmptyState.tsx
│  └─ Badge.tsx Button.tsx ExternalLink.tsx
├─ lib/
│  ├─ categories.ts              # single source of truth for categories
│  ├─ schema.ts                  # Zod schemas + cross-file checks
│  ├─ load-data.ts               # server-only fs loader, validates on load
│  ├─ perks.ts                   # select / filter / search / group (pure)
│  ├─ feedback-url.ts            # prefilled GitHub issue URL builder
│  ├─ safe-url.ts                # https-only URL guard, shared by schema and ExternalLink
│  ├─ format.ts                  # date formatting (en-AU)
│  ├─ site-config.ts             # site name, repo owner/name, site URL
│  └─ csp.ts                     # builds the CSP string for next.config
├─ types/index.ts                # z.infer re-exports + UI-only types
├─ data/
│  ├─ allowed-source-domains.json
│  └─ cities/melbourne/{city.json, universities.json, perks.json}
├─ scripts/
│  ├─ validate-data.ts           # build gate
│  ├─ csp-hashes.ts              # post-build inline-script hashing + verify
│  └─ check-perks/
│     ├─ index.ts                # orchestrator (check stage)
│     ├─ safe-fetch.ts  ip-guard.ts  robots.ts
│     ├─ extract-text.ts  hash.ts
│     ├─ apply-flags.ts          # the only code that mutates perks.json
│     ├─ report.ts               # report.json + PR body markdown
│     ├─ notify-discord.ts
│     └─ ai-summary.ts           # Phase 5
├─ tests/                        # Vitest: lib/*.test.ts, scripts/*.test.ts, fixtures/
├─ .github/
│  ├─ workflows/{ci.yml, check-perks.yml, gitleaks.yml}
│  ├─ dependabot.yml
│  └─ ISSUE_TEMPLATE/perk-feedback.yml
├─ next.config.ts  tsconfig.json  eslint.config.mjs  .prettierrc  vitest.config.ts
├─ postcss.config.mjs  .nvmrc  .gitattributes  .gitignore  .env.example
└─ README.md  SECURITY.md  CONTRIBUTING.md  LICENSE
```

## 3. Data model

Types are inferred from Zod (`z.infer`), so schema and types cannot drift. All objects are strict: an unknown key (a typo) fails the build.

```ts
// lib/categories.ts — single source of truth; Zod enum, tab labels and order derive from it
export const CATEGORIES = [
  { id: "transport", label: "Transport" },
  { id: "food", label: "Food" },
  { id: "tech", label: "Laptops & Tech" },
  { id: "study", label: "Library & Study" },
  { id: "health", label: "Health & Wellbeing" },
  { id: "money", label: "Money & Admin" },
  { id: "work", label: "Work & Careers" },
] as const;

type City = {
  schemaVersion: 1;
  id: Slug;
  name: string;
  country: string;
  timezone: string;
};
type University = {
  id: Slug;
  name: string;
  shortName: string;
  website: HttpsUrl;
};

type Perk = {
  id: Slug;
  title: string; // ≤ 80
  category: CategoryId;
  universities: "all" | Slug[]; // non-empty, unique
  description: string; // ≤ 240
  howToGet: string[]; // ordered steps, ≥ 1
  whatToPrepare: string[];
  watchOuts: string[];
  sourceUrl: HttpsUrl;
  sourceName: string; // meaningful link text
  verifiedOn: IsoDate; // not in the future
  isTemporary: boolean;
  endsOn?: IsoDate; // required iff isTemporary
  status: "active" | "needs-review" | "ended";
  contentHash: string | null; // "sha256:<hex>"; null until first check
  reviewReason: "content-changed" | "source-broken" | "expired" | null; // bot-written
  placeholder?: true; // sample data marker
};
```

**Improvements over the brief**

| Change                                    | Reason                                                                                                                                                                                                  |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Slug ids, unique per file                 | Stable URLs, issue links and bot references.                                                                                                                                                            |
| `schemaVersion` on each file              | Later migrations can be detected.                                                                                                                                                                       |
| City from folder, not a perk field        | Avoids contradictory data.                                                                                                                                                                              |
| `city.json` with `timezone`               | Adding a city = adding a folder; expiry evaluated in local time.                                                                                                                                        |
| Steps/prepare/watch-outs as string arrays | Real accessible lists; no markdown or HTML in data.                                                                                                                                                     |
| `sourceName`                              | Meaningful link text (WCAG 2.4.4).                                                                                                                                                                      |
| `reviewReason` enum                       | The bot writes only enum values, never prose. No `flaggedOn` date: it would change every day an unmerged PR stays open, re-triggering Discord daily (review fix 2); the PR and git history record when. |
| `placeholder` flag                        | "Sample data" banner; cron skips it; easy to find before launch.                                                                                                                                        |
| Nullable, prefixed `contentHash`          | First run sets a baseline without flagging.                                                                                                                                                             |
| No `lastCheckedAt`                        | Writing it daily would open a PR every day.                                                                                                                                                             |

**Validation rules** (`npm run validate:data`, also on load during build)

- URL: protocol exactly `https:`; no credentials; no IP-literal host; ≤ 2048 chars; hostname equal to, or a subdomain of, an entry in `allowed-source-domains.json`. Rejects `javascript:`, `data:`, `http:`, protocol-relative. `example.com` is accepted only on perks with `placeholder: true` and is never on the allowlist (review fix 4).
- Dates: strict ISO calendar dates; `verifiedOn` not in the future, where "today" is computed in the city's timezone from `city.json`, not the build server's UTC clock (review fix 1). The cron's expiry check uses the same `todayIn(timezone)` helper.
- `endsOn` present iff `isTemporary`.
- `reviewReason` non-null iff `status === 'needs-review'`.
- Cross-file: uni ids in perks must exist; ids unique; folder name equals `city.id`.
- `placeholder: true` requires a `[PLACEHOLDER]` title.
- Warning only: `active` with past `endsOn` (the cron flags it; it must not block deploys).

**Sample data:** 3 real universities (University of Melbourne, Monash, RMIT) with name and official homepage only. 5 perks, all `placeholder: true`, `[PLACEHOLDER]` text, `https://example.com/...` sources. No real perk, price or rule is claimed.

**Display:** `active` shown; `needs-review` shown with a "Being re-checked" badge; `ended` hidden.

## 4. Routing and static generation

| Route                  | Rendering                    | Content                                                   |
| ---------------------- | ---------------------------- | --------------------------------------------------------- |
| `/`                    | 307 redirect to `/melbourne` | Becomes a city list when a second city exists.            |
| `/[city]`              | SSG, `dynamicParams = false` | University selector + general perks.                      |
| `/[city]/[university]` | SSG                          | Uni perks merged with general perks, grouped by category. |

- Merge: perks where `universities === 'all'` or includes the uni; uni-specific first within a category; badge "Your university" / "All Melbourne students".
- Search/filter state in `useState`, mirrored to `?q=&cat=` via `history.replaceState` (not `useSearchParams`, which would drop the list from prerendered HTML).
- University choice in the URL path: shareable, static, no cookies.
- Build gate: `"build": "npm run lint && npm run validate:data && next build && npm run csp:verify"` (Next 16 no longer lints during build).

## 5. Components

Only `PerkExplorer` is `'use client'`. "Shared" components have no hooks.

| Component          | Kind       | Key props                                                                                       |
| ------------------ | ---------- | ----------------------------------------------------------------------------------------------- |
| Layout             | Server     | children, siteName, nav, footerLinks, disclaimer                                                |
| Header             | Server     | siteName, cityName?, homeHref                                                                   |
| Footer             | Server     | links, disclaimer, repoUrl                                                                      |
| Disclaimer         | Shared     | text, variant                                                                                   |
| UniversitySelector | Server     | universities, cityId, selectedId?, label — a `<nav>` of links, no JS                            |
| PerkExplorer       | **Client** | perks, categories, labels, feedbackRepo                                                         |
| SearchBar          | Shared     | value, onChange, label, placeholder, id                                                         |
| CategoryTabs       | Shared     | categories, selected, onSelect, counts — toggle buttons with `aria-pressed`                     |
| PerkList           | Shared     | groups, emptyState                                                                              |
| PerkCard           | Shared     | perk, labels, feedbackUrls                                                                      |
| Badge              | Shared     | tone, children                                                                                  |
| Button             | Shared     | variant, size, href? or onClick?                                                                |
| ExternalLink       | Shared     | href, children, newTabLabel — https re-check, `rel="noopener noreferrer"`, "(opens in new tab)" |
| EmptyState         | Shared     | title, message, action?                                                                         |

Accessibility: skip link, landmarks, heading order, visible focus, 44px targets, ≥ 4.5:1 contrast, reduced motion, `aria-live` result count, `<time>` dates, system fonts.

## 6. `/lib` and tests

| Module          | Exports                                                               |
| --------------- | --------------------------------------------------------------------- |
| categories.ts   | CATEGORIES, CATEGORY_IDS, getCategoryLabel                            |
| safe-url.ts     | parseHttpsUrl                                                         |
| schema.ts       | city/universities/perks schemas, validateCityData                     |
| load-data.ts    | listCityIds, loadCity                                                 |
| perks.ts        | selectPerksForUniversity, filterPerks, groupByCategory, normalizeText |
| feedback-url.ts | buildFeedbackUrl (URL + URLSearchParams, issue form template)         |
| format.ts       | formatDate                                                            |
| csp.ts          | buildCsp                                                              |

Search: case- and diacritic-insensitive, multi-token AND, no library.

Tests (Vitest): perks (merge, filter, group, search edge cases); schema (each missing field, unknown key, unsafe URL schemes incl. `JAVASCRIPT:`, `//host`, credentials, IP literal, non-allowlisted domain, invalid dates, temporary rule, unknown uni, duplicate ids, placeholder rule); feedback-url (special chars, emoji, newline round-trip; host always github.com); safe-url; csp (no unsafe-inline/eval in production script-src). Phase 4 adds ip-guard, safe-fetch, robots, extract-text, hash, apply-flags, notify-discord.

## 7. CSP strategy

App Router emits inline `<script>` tags for hydration. Nonces need per-request rendering, which defeats static generation.

| Option                                | Verdict                                                                       |
| ------------------------------------- | ----------------------------------------------------------------------------- |
| A. Nonce + dynamic rendering          | Rejected: loses SSG/CDN caching, slower, uses free-tier function invocations. |
| B. `'unsafe-inline'` for scripts      | Fallback only.                                                                |
| C. **Hash-based CSP on static pages** | **Recommended.**                                                              |

How C works: deterministic build id (git SHA) → after `next build`, `scripts/csp-hashes.ts` hashes every inline script per route → `next.config.ts` emits per-route CSP headers → build again → `csp:verify` recomputes and fails the build on mismatch. Phase 3 starts with a spike; if unstable, ship B with every other directive strict and document it in SECURITY.md.

Production policy:

```
default-src 'self'; script-src 'self' <sha256 hashes>; style-src 'self';
img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none';
base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
```

Other headers: HSTS `max-age=63072000; includeSubDomains`; `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()`; `X-Frame-Options: DENY`; `Cross-Origin-Opener-Policy: same-origin`; `poweredByHeader: false`.

## 8. Cron design (Phase 4)

`check-perks.yml`: daily schedule + manual run, concurrency group, three jobs:

| Job     | Permissions / secrets                                  | Does                                                           |
| ------- | ------------------------------------------------------ | -------------------------------------------------------------- |
| check   | contents: read, no secrets                             | Fetches pages, writes report + modified perks.json as artifact |
| propose | contents: write, pull-requests: write                  | Re-validates, key-guard, opens/updates PR                      |
| notify  | contents: read, DISCORD_WEBHOOK_URL (+ GEMINI_API_KEY) | Posts to Discord with PR link                                  |

- **ip-guard.ts:** `node:net` BlockList — loopback, RFC 1918, link-local (169.254.169.254), CGNAT, multicast, reserved, IPv6 ULA/link-local, IPv4-mapped IPv6.
- **safe-fetch.ts:** `node:https` with custom `lookup` (blocks DNS rebinding); https/443 only; allowlisted host; max 3 redirects, each target host must equal or be a subdomain of an allowlist entry (plain string check, no public-suffix list — review fix 3), each re-validated; 10 s connect / 20 s total timeouts; 2 MB streamed cap; html/plain only; identifying User-Agent; ≥ 2 s delay per host; 2 retries on 5xx.
- **robots.ts:** robots-parser; disallowed URLs skipped and reported.
- **extract-text.ts:** htmlparser2, never executes; skips script/style/nav/header/footer/aside/form; prefers main/article; too-short text = "unverifiable", not changed.
- **apply-flags.ts:** null hash → baseline; mismatch → needs-review/content-changed; 404/410/5xx → source-broken; past endsOn → expired. Key guard: only `status`, `contentHash`, `reviewReason` may change.
- **PR:** `peter-evans/create-pull-request` pinned to SHA, fixed branch `bot/perk-check` (no duplicates), label `perk-review`, never auto-merged. Needs repo setting "Allow GitHub Actions to create pull requests". PRs from GITHUB_TOKEN don't trigger CI, so `propose` runs validation itself.
- **Discord:** only when the PR is created/updated; one embed per perk (title, reason, source, PR link); chunked; `allowed_mentions: { parse: [] }`; webhook never logged.
- Note: GitHub disables scheduled workflows after 60 days of repo inactivity.

## 9. CI workflows

All actions pinned to commit SHAs; top-level `permissions: {}`.

| File            | Trigger        | Steps                                                                                                  |
| --------------- | -------------- | ------------------------------------------------------------------------------------------------------ |
| ci.yml          | PR, push main  | npm ci → format:check → lint → typecheck → test → validate:data → build → npm audit --audit-level=high |
| gitleaks.yml    | PR, push main  | gitleaks on full history                                                                               |
| check-perks.yml | daily + manual | section 8                                                                                              |
| dependabot.yml  | weekly         | npm + github-actions, grouped minor/patch                                                              |

Repo settings: secret scanning + push protection; branch protection on main requiring ci and gitleaks. Vercel deploys main via its Git integration (no deploy token in Actions).

## 10. Phases

**Phase 1 — Setup, types, schema, sample data.** Scaffold, strict tsconfig, ESLint/Prettier, categories/schema/safe-url/load-data, sample data, validate script, Vitest. _Acceptance:_ lint, typecheck, test, validate:data pass; breaking data fails with a readable message. _OWASP:_ Injection, Insecure Design, Software & Data Integrity.

**Phase 2 — Components, pages, accessibility.** All components, both routes, perks.ts + feedback-url.ts with tests, issue form, design tokens, placeholder banner. _Acceptance:_ routes static; list visible without JS; search/filter + shareable URL; feedback links prefilled; keyboard + axe clean. _OWASP:_ Injection/XSS; Broken Access Control (N/A by design).

**Phase 3 — Security headers, CSP, CI, GitHub + Vercel.** CSP spike, headers, ci/gitleaks/dependabot, SECURITY.md draft, repo + Vercel. _Acceptance:_ headers match; no CSP errors; CI green; bad PR fails; Lighthouse 90+ mobile. _OWASP:_ Security Misconfiguration, Vulnerable Components, Cryptographic Failures, Data Integrity.

**Phase 4 — Cron checker.** check-perks scripts + tests, workflow, `--dry-run`. _Acceptance:_ SSRF tests pass; one PR only; Discord message correct. _OWASP:_ SSRF, Data Integrity, Logging & Monitoring, exceptional conditions.

**Phase 5 — AI summary (optional) + polish.** Gemini via REST, no tools, untrusted delimited input, capped/stripped output labelled "AI summary — unverified", non-fatal, no write access. SEO metadata, sitemap, robots, OG image, README, SECURITY.md, CONTRIBUTING.md, LICENSE. _OWASP:_ Injection (prompt injection), Insecure Design.

## 11. Key architecture decisions

1. **JSON in git as the database** — free, no backend, every change is a reviewable PR.
2. **Static generation everywhere** — fast, cheap, almost no server attack surface.
3. **University in the URL path** — shareable, indexable static page per university.
4. **One client component** — only filtering needs JS; the rest ships as HTML.
5. **useState + history.replaceState** — shareable URLs without losing prerendered HTML.
6. **Zod as the single schema** — types, build validation and bot validation from one definition.
7. **Categories in one const** — tabs, validation and grouping can't disagree.
8. **Tailwind v4 `@theme` tokens** — in v4 this is the Tailwind config.
9. **Feedback via prefilled GitHub issues** — no database, login or spam endpoint.
10. **Hash-based CSP** — pages stay static and injected inline scripts are still blocked.
11. **Source-domain allowlist at build and fetch** — new domains are deliberate, reviewed changes.
12. **Bot proposes, human publishes** — checker only flips status/hash in a PR.
13. **Three-job cron with split permissions** — code reading untrusted pages has no secrets or write access.
14. **Zero-dependency SSRF guard** — less supply-chain risk where it matters most.
15. **Lint + validation inside `npm run build`** — Vercel and CI enforce the same gate.
16. **Placeholder flag** — fake data can't be mistaken for real perks.

## 12. Dependencies

| Package                                                       | Type | Why                          |
| ------------------------------------------------------------- | ---- | ---------------------------- |
| next, react, react-dom                                        | prod | Framework                    |
| zod                                                           | prod | Schema validation            |
| tailwindcss, @tailwindcss/postcss                             | dev  | Styling and tokens           |
| typescript, @types/*                                          | dev  | Strict typing                |
| eslint, eslint-config-next                                    | dev  | Linting incl. jsx-a11y       |
| prettier, prettier-plugin-tailwindcss, eslint-config-prettier | dev  | Formatting                   |
| vitest                                                        | dev  | Tests (node env, no jsdom)   |
| tsx                                                           | dev  | Runs TS scripts sharing lib/ |
| htmlparser2                                                   | dev  | Non-executing HTML tokenizer |
| robots-parser                                                 | dev  | robots.txt matching          |

Deliberately not used: UI kit, state library, search library, date library, HTTP client, Discord/Gemini SDKs, jsdom, cheerio.

## 13. Open questions

1. GitHub owner/repo name; public or private?
2. If hash-based CSP proves unstable, accept `'unsafe-inline'` for scripts only (documented)?
3. Discord webhook ready for Phase 4, or ship notifications off until the secret exists?
4. Gemini in Phase 5: build or skip?
5. Custom domain, or `*.vercel.app`?
6. Licence: MIT assumed.
