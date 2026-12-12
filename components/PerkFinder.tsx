"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CATEGORIES, type CategoryId } from "@/lib/categories";
import { filterPerks, normalizeText } from "@/lib/perks";
import type { Perk, University } from "@/lib/schema";
import { PerkRow } from "./PerkRow";
import { useChoice, useIdSet } from "./use-saved";

const AUDIENCES = ["everyone", "domestic", "international"] as const;
const AUDIENCE_LABEL = {
  everyone: "Any student",
  domestic: "Domestic",
  international: "International",
};

type Props = {
  perks: Perk[];
  universities: University[];
  region: { id: string; name: string };
  /** The university whose page this is; its own perks come first. */
  uni?: University;
};

// shortcut: search and category live in component state, not the URL; mirror to ?q=&cat= when shareable filtered links are needed.
export function PerkFinder({ perks, universities, region, uni }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [planOnly, setPlanOnly] = useState(false);
  const [copied, setCopied] = useState(false);
  const [audience, setAudience] = useChoice(
    "student-perks:audience",
    AUDIENCES,
    "everyone",
  );
  const [saved, toggleSaved] = useIdSet("student-perks:saved");
  const [done, toggleDone] = useIdSet("student-perks:done");
  const searchRef = useRef<HTMLInputElement>(null);
  const searchId = useId();

  // "/" jumps to search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const savedSet = new Set(saved);
  const doneSet = new Set(done);
  const words = normalizeText(query).split(" ").filter(Boolean);
  const matching = filterPerks(perks, {
    query,
    category: "all",
    audience,
    university: uni?.id ?? "all",
  }).filter((p) => !planOnly || savedSet.has(p.id));
  const shown =
    category === "all"
      ? matching
      : matching.filter((p) => p.category === category);
  const own = shown.filter((p) => p.universities !== "all");
  const general = shown.filter((p) => p.universities === "all");
  const plan = perks.filter((p) => savedSet.has(p.id));
  const planDone = plan.filter((p) => doneSet.has(p.id)).length;

  // On a uni page, "Deakin: free counselling" reads as "Free counselling" under "Only at Deakin".
  const displayTitle = (p: Perk) => {
    if (
      !uni ||
      p.universities === "all" ||
      !p.title.startsWith(`${uni.shortName}: `)
    )
      return p.title;
    const rest = p.title.slice(uni.shortName.length + 2);
    return rest.charAt(0).toUpperCase() + rest.slice(1);
  };

  const reset = () => {
    setQuery("");
    setCategory("all");
    setPlanOnly(false);
  };

  const list = (items: Perk[]) => (
    <ul className="mt-5 space-y-4">
      {items.map((p) => (
        <PerkRow
          key={p.id}
          perk={p}
          title={displayTitle(p)}
          words={words}
          saved={savedSet.has(p.id)}
          done={doneSet.has(p.id)}
          onSave={toggleSaved}
          onDone={toggleDone}
        />
      ))}
    </ul>
  );

  return (
    <>
      {/* Chooser: the first thing a student does */}
      <section aria-labelledby="where" className="mt-10">
        <h2 id="where" className="font-display text-3xl tracking-wide">
          Where do you study?
        </h2>
        <nav aria-label="Universities" className="mt-4 flex flex-wrap gap-2">
          {[{ id: "", shortName: "All universities" }, ...universities].map(
            (u) => {
              const active = (uni?.id ?? "") === u.id;
              return (
                <Link
                  key={u.id || "all"}
                  href={`/${region.id}${u.id ? `/${u.id}` : ""}`}
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  className={`press border-ink shadow-brut focus-visible:outline-ink inline-flex min-h-11 items-center rounded-xl border-[3px] px-4 font-extrabold focus-visible:outline-3 focus-visible:outline-offset-2 ${
                    active ? "bg-pink text-white" : "bg-paper hover:bg-cream"
                  }`}
                >
                  {u.shortName}
                </Link>
              );
            },
          )}
        </nav>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span id="im" className="font-display text-3xl tracking-wide">
            I&apos;m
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
                {AUDIENCE_LABEL[a]}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="border-ink bg-sun-light/95 sticky top-0 z-20 -mx-5 mt-10 border-y-[3px] px-5 py-3 backdrop-blur">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <label htmlFor={searchId} className="sr-only">
              Search perks
            </label>
            <svg
              aria-hidden
              viewBox="0 0 20 20"
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <circle cx="9" cy="9" r="6" />
              <path d="m14 14 3 3" strokeLinecap="round" />
            </svg>
            <input
              ref={searchRef}
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search: myki, counselling, food, Office…"
              className="border-ink bg-paper shadow-brut placeholder:text-soft focus:outline-pink h-12 w-full rounded-xl border-[3px] pr-12 pl-11 text-base font-semibold placeholder:font-medium focus:outline-3 focus:outline-offset-2"
            />
            <kbd
              aria-hidden
              className="border-ink absolute top-1/2 right-4 hidden -translate-y-1/2 rounded border-2 px-1.5 text-xs font-bold sm:block"
            >
              /
            </kbd>
          </div>
          <button
            type="button"
            aria-pressed={planOnly}
            onClick={() => setPlanOnly((v) => !v)}
            className={`press border-ink font-display shadow-brut focus-visible:outline-pink inline-flex min-h-12 items-center justify-center gap-3 rounded-xl border-[3px] px-5 text-xl tracking-wide focus-visible:outline-3 focus-visible:outline-offset-2 ${
              planOnly ? "bg-green" : "bg-paper"
            }`}
          >
            My list
            <span className="font-sans text-base font-extrabold tabular-nums">
              {planDone}/{plan.length}
            </span>
            <span
              aria-hidden
              className="border-ink bg-paper h-3 w-16 overflow-hidden rounded-full border-2"
            >
              <span
                className="bg-pink block h-full transition-[width] duration-500"
                style={{
                  width: `${plan.length ? (planDone / plan.length) * 100 : 0}%`,
                }}
              />
            </span>
          </button>
        </div>

        <div
          role="group"
          aria-label="Category"
          className="-mx-5 mt-3 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0"
        >
          {[{ id: "all" as const, label: "All" }, ...CATEGORIES].map((c) => {
            const n =
              c.id === "all"
                ? matching.length
                : matching.filter((p) => p.category === c.id).length;
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                disabled={!n && !active}
                onClick={() => setCategory(c.id)}
                className={`border-ink focus-visible:outline-pink inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border-2 px-3 text-sm font-extrabold transition-colors focus-visible:outline-3 disabled:opacity-40 ${
                  active ? "bg-ink text-white" : "bg-paper hover:bg-cream"
                }`}
              >
                {c.label}
                <span className="tabular-nums opacity-60">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      {!plan.length && !planOnly && (
        <p className="border-ink bg-paper mt-6 rounded-xl border-2 px-4 py-3 font-semibold">
          <strong>Tip:</strong> press <strong>+ Save</strong> on perks you want
          to claim. They collect in <strong>My list</strong> so you can work
          through them and tick each one Done. Kept on this device only, no
          account needed.
        </p>
      )}

      <p aria-live="polite" className="sr-only">
        {shown.length} perks shown
      </p>

      {planOnly && plan.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={async () => {
              const text = plan
                .map(
                  (p) =>
                    `${doneSet.has(p.id) ? "[x]" : "[ ]"} ${p.title}\n    ${p.sourceUrl}`,
                )
                .join("\n");
              await navigator.clipboard.writeText(
                `My student perks list\n\n${text}\n`,
              );
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="press border-ink bg-paper shadow-brut focus-visible:outline-pink inline-flex min-h-11 items-center rounded-xl border-[3px] px-4 font-extrabold focus-visible:outline-3 focus-visible:outline-offset-2"
          >
            {copied ? "✓ Copied" : "Copy my list"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="press border-ink bg-paper shadow-brut focus-visible:outline-pink inline-flex min-h-11 items-center rounded-xl border-[3px] px-4 font-extrabold focus-visible:outline-3 focus-visible:outline-offset-2"
          >
            Print
          </button>
          <span role="status" className="sr-only">
            {copied ? "List copied to clipboard" : ""}
          </span>
        </div>
      )}

      {!shown.length && (
        <div className="border-ink bg-paper shadow-brut-lg mt-10 rounded-2xl border-[3px] px-6 py-14 text-center">
          <p className="font-display text-4xl tracking-wide">
            {planOnly && !plan.length
              ? "Your list is empty"
              : "Nothing matches"}
          </p>
          <p className="text-soft mx-auto mt-2 max-w-md font-semibold">
            {planOnly && !plan.length
              ? "Press “+ Save” on any perk you want to claim. It stays on this device. Tick it Done once you've claimed it."
              : "Try fewer words, another category, or “Any student”."}
          </p>
          <button
            type="button"
            onClick={reset}
            className="press border-ink bg-pink font-display shadow-brut mt-6 inline-flex min-h-11 items-center rounded-xl border-[3px] px-5 text-xl tracking-wide text-white"
          >
            Show all perks
          </button>
        </div>
      )}

      {uni && own.length > 0 && (
        <section aria-labelledby="own" className="mt-10">
          <h2
            id="own"
            className="font-display text-4xl tracking-wide sm:text-5xl"
          >
            Only at {uni.shortName}
          </h2>
          {list(own)}
        </section>
      )}

      {general.length > 0 && (
        <section aria-labelledby="general" className="mt-12">
          <h2
            id="general"
            className="font-display text-4xl tracking-wide sm:text-5xl"
          >
            {uni
              ? `Plus, for every student in ${region.name}`
              : `For every student in ${region.name}`}
          </h2>
          {list(general)}
        </section>
      )}

      {!uni && own.length > 0 && (
        <section aria-labelledby="own" className="mt-12">
          <h2
            id="own"
            className="font-display text-4xl tracking-wide sm:text-5xl"
          >
            At specific universities
          </h2>
          <p className="mt-1 font-semibold">
            Each one says which uni it&apos;s for. Pick yours above to see only
            those.
          </p>
          {list(own)}
        </section>
      )}
    </>
  );
}
