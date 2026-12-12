import { SITE } from "./site-config";

/** Prefilled "new issue" link for reporting a wrong or outdated perk. Host is always github.com. */
export function buildFeedbackUrl(
  perk: { id: string; title: string; sourceUrl: string },
  pageUrl?: string,
): string {
  const url = new URL(
    `https://github.com/${SITE.repoOwner}/${SITE.repoName}/issues/new`,
  );
  url.searchParams.set("title", `Perk issue: ${perk.title}`.slice(0, 120));
  url.searchParams.set("labels", "perk-feedback");
  url.searchParams.set(
    "body",
    [
      `Perk id: ${perk.id}`,
      `Official source: ${perk.sourceUrl}`,
      pageUrl ? `Seen on: ${pageUrl}` : "",
      "",
      "What's wrong or out of date?",
      "",
    ]
      .filter((l, i) => l || i > 2)
      .join("\n"),
  );
  return url.href;
}
