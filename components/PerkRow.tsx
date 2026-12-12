import type { ReactNode } from "react";
import { getCategoryLabel } from "@/lib/categories";
import { buildFeedbackUrl } from "@/lib/feedback-url";
import { formatDate } from "@/lib/format";
import type { Perk } from "@/lib/schema";
import { CATEGORY_BG } from "./category-colors";
import { Button, ExternalLink, Panel, Tag } from "./ui";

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

function Steps({ items, words }: { items: string[]; words: string[] }) {
  return (
    <ol className="mt-2 space-y-2.5">
      {items.map((s, i) => (
        <li key={i} className="flex gap-3">
          <span className="border-ink bg-green flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-extrabold">
            {i + 1}
          </span>
          <span className="pt-0.5 font-medium">{highlight(s, words)}</span>
        </li>
      ))}
    </ol>
  );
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
    <Panel as="li" tone={done ? "cream" : "paper"}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 p-4 sm:p-5">
        <details className="group min-w-0">
          <summary className="hover:bg-cream focus-visible:outline-pink -m-2 cursor-pointer list-none rounded-xl p-2 focus-visible:outline-3 [&::-webkit-details-marker]:hidden">
            <span className="flex flex-wrap items-center gap-2">
              <Tag className={CATEGORY_BG[p.category]}>
                {getCategoryLabel(p.category)}
              </Tag>
              {audience && <Tag className="bg-paper">{audience}</Tag>}
              {p.status === "needs-review" && (
                <Tag className="bg-lemon">Being re-checked</Tag>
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
              <Steps items={p.howToGet} words={words} />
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
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <ExternalLink href={p.sourceUrl} tone="teal">
                  {p.sourceName}
                </ExternalLink>
                <span className="text-soft font-semibold">
                  Checked{" "}
                  <time dateTime={p.verifiedOn}>
                    {formatDate(p.verifiedOn)}
                  </time>
                </span>
                <ExternalLink
                  href={buildFeedbackUrl(p)}
                  className="text-soft hover:text-pink"
                >
                  Report a problem
                </ExternalLink>
              </div>
            </div>
          </div>
        </details>

        <div className="flex flex-col items-end gap-2">
          <Button
            tone={saved ? "green" : "paper"}
            size="lg"
            aria-pressed={saved}
            aria-label={
              saved
                ? `Remove "${title}" from my list`
                : `Save "${title}" to my list`
            }
            onClick={() => onSave(p.id)}
            className="px-3.5! text-lg!"
          >
            {saved ? "✓ Saved" : "+ Save"}
          </Button>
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
    </Panel>
  );
}
