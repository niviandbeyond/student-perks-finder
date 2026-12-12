import type { ReactNode } from "react";
import { getCategoryLabel } from "@/lib/categories";
import { buildFeedbackUrl } from "@/lib/feedback-url";
import { formatDate } from "@/lib/format";
import { parseHttpsUrl } from "@/lib/safe-url";
import type { Perk } from "@/lib/schema";
import { CATEGORY_BG } from "./category-colors";

type Props = {
  perk: Perk;
  title: string;
  words: string[];
  saved: boolean;
  done: boolean;
  onSave: (id: string) => void;
  onDone: (id: string) => void;
};

const AUDIENCE = {
  everyone: null,
  domestic: "Domestic only",
  international: "International only",
};
const tag =
  "inline-flex items-center rounded-lg border-2 border-ink px-2 py-0.5 text-xs font-extrabold";

/** Wraps search words in <mark>. Words are regex-escaped first. */
export function highlight(text: string, words: string[]): ReactNode {
  if (!words.length) return text;
  const escaped = words
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  // eslint-disable-next-line security/detect-non-literal-regexp -- built only from escaped search words
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}

export function PerkRow({
  perk: p,
  title,
  words,
  saved,
  done,
  onSave,
  onDone,
}: Props) {
  const audience = AUDIENCE[p.audience];
  return (
    <li
      className={`border-ink bg-paper shadow-brut rounded-2xl border-[3px] transition-colors ${done ? "bg-cream" : ""}`}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 p-4 sm:p-5">
        <details className="group min-w-0">
          <summary className="hover:bg-cream focus-visible:outline-pink -m-2 cursor-pointer list-none rounded-xl p-2 focus-visible:outline-3 [&::-webkit-details-marker]:hidden">
            <span className="flex flex-wrap items-center gap-2">
              <span className={`${tag} ${CATEGORY_BG[p.category]}`}>
                {getCategoryLabel(p.category)}
              </span>
              {audience && (
                <span className={`${tag} bg-paper`}>{audience}</span>
              )}
              {p.status === "needs-review" && (
                <span className={`${tag} bg-lemon`}>Being re-checked</span>
              )}
            </span>
            <span
              className={`mt-2 block text-lg leading-snug font-extrabold sm:text-xl ${done ? "text-soft decoration-pink line-through decoration-2" : ""}`}
            >
              {highlight(title, words)}
            </span>
            <span className="text-soft mt-1 block font-medium">
              {highlight(p.description, words)}
            </span>
            <span className="text-pink mt-3 inline-flex items-center gap-1.5 text-sm font-extrabold">
              <span className="group-open:hidden">
                Show steps and the catch
              </span>
              <span className="hidden group-open:inline">Hide details</span>
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                className="size-4 transition-transform group-open:rotate-180"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
              >
                <path
                  d="m5 8 5 5 5-5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </summary>

          <div className="animate-reveal mt-4 grid gap-5 md:grid-cols-2">
            <div className="border-ink bg-cream rounded-xl border-2 p-4">
              <h4 className="font-display text-xl tracking-wide">
                How to get it
              </h4>
              <ol className="mt-2 space-y-2.5">
                {p.howToGet.map((s, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="border-ink bg-green flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-extrabold">
                      {i + 1}
                    </span>
                    <span className="pt-0.5 font-medium">
                      {highlight(s, words)}
                    </span>
                  </li>
                ))}
              </ol>
              {p.whatToPrepare.length > 0 && (
                <>
                  <h4 className="font-display mt-4 text-xl tracking-wide">
                    Have ready
                  </h4>
                  <ul className="mt-1 list-disc space-y-1 pl-5 font-medium">
                    {p.whatToPrepare.map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <div className="space-y-4">
              {p.watchOuts.length > 0 && (
                <div className="border-ink bg-pink rounded-xl border-2 p-4 text-white">
                  <h4 className="font-display text-xl tracking-wide">
                    The catch
                  </h4>
                  <ul className="mt-1 list-disc space-y-1 pl-5 font-semibold">
                    {p.watchOuts.map((x, i) => (
                      <li key={i}>{highlight(x, words)}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3 text-sm">
                {/* Re-checked at render: data is validated at build, but links never trust it alone. */}
                {parseHttpsUrl(p.sourceUrl) && (
                  <a
                    href={p.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press border-ink bg-teal shadow-brut focus-visible:outline-pink inline-flex min-h-11 items-center gap-1 rounded-xl border-[3px] px-4 font-extrabold focus-visible:outline-3 focus-visible:outline-offset-2"
                  >
                    {p.sourceName}
                    <span aria-hidden>↗</span>
                    <span className="sr-only">(opens in new tab)</span>
                  </a>
                )}
                <span className="text-soft font-semibold">
                  Checked{" "}
                  <time dateTime={p.verifiedOn}>
                    {formatDate(p.verifiedOn)}
                  </time>
                </span>
                <a
                  href={buildFeedbackUrl(p)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-soft hover:text-pink inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
                >
                  Report a problem
                  <span className="sr-only">
                    {" "}
                    with this perk (opens GitHub in a new tab)
                  </span>
                </a>
              </div>
            </div>
          </div>
        </details>

        <div className="flex flex-col items-end gap-2">
          <button
            type="button"
            aria-pressed={saved}
            aria-label={
              saved
                ? `Remove "${title}" from my plan`
                : `Add "${title}" to my plan`
            }
            onClick={() => onSave(p.id)}
            className={`press border-ink font-display shadow-brut focus-visible:outline-pink inline-flex min-h-11 items-center gap-1 rounded-xl border-[3px] px-3.5 text-lg tracking-wide focus-visible:outline-3 focus-visible:outline-offset-2 ${
              saved ? "bg-green" : "bg-paper"
            }`}
          >
            {saved ? "✓ In plan" : "+ Plan"}
          </button>
          {saved && (
            <label className="hover:bg-cream inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-2 font-extrabold select-none">
              <input
                type="checkbox"
                checked={done}
                onChange={() => onDone(p.id)}
                className="accent-pink size-5"
              />
              Done
            </label>
          )}
        </div>
      </div>
    </li>
  );
}
