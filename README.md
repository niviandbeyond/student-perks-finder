# Student Perks Finder

Free and discounted perks for uni students in Melbourne, with the steps to get each one and the catch. Every perk links to its official source.

## Run locally

Needs Node 22 (`.nvmrc`).

```sh
npm install        # also turns on the pre-commit hook
npm run dev        # http://localhost:3000
```

## Checks

| Command                 | What it does                                              |
| ----------------------- | --------------------------------------------------------- |
| `npm run lint`          | ESLint incl. security rules; warnings fail                |
| `npm run typecheck`     | Generates route types, then `tsc`                         |
| `npm test`              | Vitest                                                    |
| `npm run validate:data` | Validates `data/` against the schema and source allowlist |

The pre-commit hook ([.githooks/pre-commit](.githooks/pre-commit)) runs all of these plus gitleaks and `npm audit`. Install gitleaks with `winget install Gitleaks.Gitleaks` (or `brew install gitleaks`).

## Data

Perks live in `data/cities/<city>/perks.json`. The PR points calculator (`/<city>/pr-points`) reads `data/pr-points.json`: every points value has its own official source and check date, and the build fails if a rule the scoring code needs is missing. Sources must be https and on a domain in `data/allowed-source-domains.json`. See [PLAN.md](PLAN.md) for the design.
