"use client";

import { formatDate } from "@/lib/format";
import type { SettleIn } from "@/lib/schema";
import { ExternalLink, Panel, SectionTitle, Tag } from "./ui";
import { useChoice } from "./use-saved";

type Step = SettleIn["steps"][number];

// Same key as the perk finder, so the choice carries across pages.
const AUDIENCES = ["international", "domestic"] as const;
const LABEL = {
  international: "International student",
  domestic: "Domestic student",
};

function StepCard({ s, n }: { s: Step; n: number }) {
  return (
    <Panel as="li" className="p-4 sm:p-5">
      <details className="group">
        <summary className="hover:bg-cream focus-visible:outline-pink -m-2 flex cursor-pointer list-none gap-4 rounded-xl p-2 focus-visible:outline-3 [&::-webkit-details-marker]:hidden">
          <span className="border-ink bg-green font-display flex size-11 shrink-0 items-center justify-center rounded-full border-[3px] text-2xl">
            {n}
          </span>
          <span className="min-w-0">
            <span className="block text-lg leading-snug font-extrabold sm:text-xl">
              {s.title}
            </span>
            <span className="text-soft mt-1 block font-medium">{s.why}</span>
            <span className="text-pink mt-2 inline-block text-sm font-extrabold">
              <span className="group-open:hidden">Show how</span>
              <span className="hidden group-open:inline">Hide</span>
            </span>
          </span>
        </summary>

        <div className="animate-reveal mt-4 grid gap-5 md:grid-cols-2">
          <div className="border-ink bg-cream rounded-xl border-2 p-4">
            <h4 className="font-display text-xl tracking-wide">How</h4>
            <ol className="mt-1 list-decimal space-y-1.5 pl-5 font-medium">
              {s.steps.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ol>
            {s.bring.length > 0 && (
              <>
                <h4 className="font-display mt-4 text-xl tracking-wide">
                  Have ready
                </h4>
                <ul className="mt-1 list-disc space-y-1 pl-5 font-medium">
                  {s.bring.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div className="space-y-4">
            {s.watchOuts.length > 0 && (
              <div className="border-ink bg-pink rounded-xl border-2 p-4 text-white">
                <h4 className="font-display text-xl tracking-wide">
                  The catch
                </h4>
                <ul className="mt-1 list-disc space-y-1 pl-5 font-semibold">
                  {s.watchOuts.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="flex flex-wrap items-center gap-3 text-sm font-semibold">
              <ExternalLink href={s.sourceUrl} tone="teal">
                {s.sourceName}
              </ExternalLink>
              {s.moreSources?.map((m) => (
                <ExternalLink
                  key={m.url}
                  href={m.url}
                  className="text-soft hover:text-pink"
                >
                  {m.name}
                </ExternalLink>
              ))}
              <span className="text-soft">
                Checked{" "}
                <time dateTime={s.verifiedOn}>{formatDate(s.verifiedOn)}</time>
              </span>
            </p>
          </div>
        </div>
      </details>
    </Panel>
  );
}

export function SettleInGuide({ steps }: { steps: Step[] }) {
  // The perk finder also allows "everyone"; here a student is one or the other.
  const [stored, setAudience] = useChoice(
    "student-perks:audience",
    ["everyone", ...AUDIENCES] as const,
    "international",
  );
  const audience = stored === "everyone" ? "international" : stored;
  const mine = steps.filter(
    (s) => s.audience === "everyone" || s.audience === audience,
  );
  const before = mine.filter((s) => s.when === "before-arrival");
  const after = mine.filter((s) => s.when === "after-arrival");

  return (
    <>
      <div className="mt-10 flex flex-wrap items-center gap-3">
        <span id="im" className="font-display text-3xl tracking-wide">
          I&apos;m a
        </span>
        <div
          role="radiogroup"
          aria-labelledby="im"
          className="border-ink bg-paper shadow-brut flex rounded-xl border-[3px] p-1"
        >
          {AUDIENCES.map((a) => (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={audience === a}
              onClick={() => setAudience(a)}
              className={`focus-visible:outline-pink min-h-10 rounded-lg px-3 text-sm font-extrabold transition-colors focus-visible:outline-3 sm:px-4 ${
                audience === a ? "bg-ink text-white" : "hover:bg-cream"
              }`}
            >
              {LABEL[a]}
            </button>
          ))}
        </div>
      </div>

      {before.length > 0 && (
        <section aria-labelledby="before" className="mt-10">
          <div className="flex flex-wrap items-center gap-3">
            <SectionTitle id="before">
              Before you come to Australia
            </SectionTitle>
            <Tag className="bg-lemon">Do these at home</Tag>
          </div>
          <ol className="mt-4 space-y-4">
            {before.map((s, i) => (
              <StepCard key={s.id} s={s} n={i + 1} />
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="after" className="mt-12">
        <div className="flex flex-wrap items-center gap-3">
          <SectionTitle id="after">
            {audience === "domestic"
              ? "When you start uni"
              : "After you arrive in Australia"}
          </SectionTitle>
          <Tag className="bg-sky">In this order</Tag>
        </div>
        <ol className="mt-4 space-y-4">
          {after.map((s, i) => (
            <StepCard key={s.id} s={s} n={before.length + i + 1} />
          ))}
        </ol>
      </section>
    </>
  );
}
