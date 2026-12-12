import { getCategoryLabel } from "@/lib/categories";
import { formatDate } from "@/lib/format";
import { parseHttpsUrl } from "@/lib/safe-url";
import type { Perk } from "@/lib/schema";
import { CATEGORY_DOT } from "./category-style";

type Props = {
  perk: Perk;
  saved: boolean;
  onToggleSave: (id: string) => void;
};

const AUDIENCE_LABEL = {
  everyone: null,
  domestic: "Domestic students",
  international: "International students",
} as const;

export function PerkCard({ perk: p, saved, onToggleSave }: Props) {
  const audience = AUDIENCE_LABEL[p.audience];

  return (
    <article className="border-line bg-surface flex flex-col rounded-2xl border p-6 shadow-[0_1px_2px_rgb(10_34_54/0.04)] transition-shadow hover:shadow-[0_8px_30px_-12px_rgb(10_34_54/0.18)]">
      <div className="flex items-start justify-between gap-4">
        <p className="text-ink-soft flex items-center gap-2 text-xs font-medium tracking-wide uppercase">
          <span
            aria-hidden
            className={`size-2 rounded-full ${CATEGORY_DOT[p.category]}`}
          />
          {getCategoryLabel(p.category)}
        </p>
        <button
          type="button"
          aria-pressed={saved}
          aria-label={
            saved ? `Remove "${p.title}" from saved` : `Save "${p.title}"`
          }
          onClick={() => onToggleSave(p.id)}
          className={`focus-visible:outline-accent -mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 ${
            saved
              ? "text-accent"
              : "text-ink-faint hover:bg-paper hover:text-ink"
          }`}
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="size-5"
            fill={saved ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path
              d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <h3 className="text-ink mt-2 font-serif text-xl leading-snug font-semibold">
        {p.title}
      </h3>
      {audience && (
        <p className="mt-2">
          <span className="bg-accent-soft text-accent rounded-full px-2.5 py-0.5 text-xs font-medium">
            {audience} only
          </span>
        </p>
      )}
      {p.status === "needs-review" && (
        <p className="mt-2 text-xs font-medium text-amber-800">
          Being re-checked
        </p>
      )}

      <p className="text-ink-soft mt-3 leading-relaxed">{p.description}</p>

      <details className="group border-line mt-5 border-t pt-1">
        <summary className="text-ink hover:text-accent focus-visible:outline-accent flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
          How to get it
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            className="size-4 transition-transform group-open:rotate-180"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              d="m5 8 5 5 5-5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </summary>
        <div className="space-y-5 pt-2 pb-1 text-sm leading-relaxed">
          <ol className="space-y-3">
            {p.howToGet.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="border-accent/30 text-accent flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold">
                  {i + 1}
                </span>
                <span className="text-ink">{step}</span>
              </li>
            ))}
          </ol>
          {p.whatToPrepare.length > 0 && (
            <div>
              <h4 className="text-ink-soft text-xs font-semibold tracking-wide uppercase">
                Have ready
              </h4>
              <ul className="text-ink marker:text-ink-faint mt-2 list-disc space-y-1 pl-5">
                {p.whatToPrepare.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </details>

      {p.watchOuts.length > 0 && (
        <div className="mt-4 rounded-r-lg border-l-2 border-amber-500 bg-amber-50/70 py-2.5 pr-3 pl-4 text-sm leading-relaxed">
          <p className="font-semibold text-amber-900">Good to know</p>
          <ul className="text-ink mt-1 space-y-1">
            {p.watchOuts.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-5 text-sm">
        {/* Re-checked at render: data is validated at build, but links never trust it alone. */}
        {parseHttpsUrl(p.sourceUrl) && (
          <a
            href={p.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent decoration-accent/30 hover:decoration-accent focus-visible:outline-accent inline-flex min-h-11 items-center gap-1 font-medium underline underline-offset-4 focus-visible:outline-2"
          >
            {p.sourceName}
            <span aria-hidden>↗</span>
            <span className="sr-only">(opens in new tab)</span>
          </a>
        )}
        <span className="text-ink-faint text-xs">
          Checked{" "}
          <time dateTime={p.verifiedOn}>{formatDate(p.verifiedOn)}</time>
        </span>
      </div>
    </article>
  );
}
