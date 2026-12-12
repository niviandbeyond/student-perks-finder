"use client";

import { useState, useSyncExternalStore } from "react";
import { planBreaks, type Break } from "@/lib/breaks";
import { todayIn } from "@/lib/format";
import type { Holidays } from "@/lib/schema";
import { Panel, SectionTitle, Tag } from "./ui";

const LEAVE_OPTIONS = [0, 1, 2, 3, 4] as const;

const dayFmt = new Intl.DateTimeFormat("en-AU", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const fmt = (iso: string) => dayFmt.format(new Date(`${iso}T00:00:00Z`));
const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
const noop = () => () => {};

function BreakCard({
  b,
  next,
  today,
}: {
  b: Break;
  next: boolean;
  today: string | null;
}) {
  const free = b.leave.length === 0;
  return (
    <Panel as="li" tone={next ? "lemon" : "paper"} className="p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-extrabold">
            {fmt(b.start)} – {fmt(b.end)}
          </p>
          <p className="text-soft font-semibold">{b.holidays.join(" · ")}</p>
        </div>
        <p className="font-display text-right text-4xl leading-none tracking-wide">
          {b.days}
          <span className="block font-sans text-sm font-extrabold">
            days in a row
          </span>
        </p>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {next && today && (
          <Tag className="bg-pink text-white">
            {b.start <= today
              ? "On now"
              : `Next up · in ${daysBetween(today, b.start)} days`}
          </Tag>
        )}
        {free ? (
          <Tag className="bg-green">Free: no days off needed</Tag>
        ) : (
          <>
            <Tag className="bg-sky">
              Take {b.leave.length} day{b.leave.length > 1 ? "s" : ""} off
            </Tag>
            <span className="text-sm font-bold">
              {b.leave.map(fmt).join(", ")}
            </span>
          </>
        )}
      </div>
    </Panel>
  );
}

export function HolidayPlanner({
  holidays,
  timeZone,
}: {
  holidays: Holidays;
  timeZone: string;
}) {
  const [maxLeave, setMaxLeave] = useState<number>(2);
  // Today is read on the client only, so the prerendered page shows every break.
  const today = useSyncExternalStore(
    noop,
    () => todayIn(timeZone),
    () => null,
  );

  const breaks = planBreaks(holidays.days, maxLeave).filter(
    (b) => !today || b.end >= today,
  );
  const nextKey = breaks[0] && `${breaks[0].start}/${breaks[0].end}`;
  const years = [...new Set(breaks.map((b) => b.start.slice(0, 4)))];
  const leaveTotal = new Set(breaks.flatMap((b) => b.leave)).size;

  return (
    <>
      <section aria-labelledby="leave" className="mt-10">
        <h2 id="leave" className="font-display text-3xl tracking-wide">
          Days I can take off
        </h2>
        <p className="mt-1 font-semibold">
          From a part-time job, or classes you can catch up on. We find the
          longest break each holiday can give you.
        </p>
        <div
          role="radiogroup"
          aria-labelledby="leave"
          className="border-ink bg-paper shadow-brut mt-3 inline-flex rounded-xl border-[3px] p-1"
        >
          {LEAVE_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={maxLeave === n}
              onClick={() => setMaxLeave(n)}
              className={`focus-visible:outline-pink min-h-10 min-w-11 rounded-lg px-3 font-extrabold transition-colors focus-visible:outline-3 ${
                maxLeave === n ? "bg-ink text-white" : "hover:bg-cream"
              }`}
            >
              {n === 0 ? "None" : n}
            </button>
          ))}
        </div>
      </section>

      <p aria-live="polite" className="mt-6 text-lg font-extrabold">
        {breaks.length} breaks ahead
        {maxLeave > 0 &&
          leaveTotal > 0 &&
          ` · the stretch ideas use ${leaveTotal} days off in total (pick the ones you want)`}
      </p>

      {years.map((y) => (
        <section key={y} aria-labelledby={`y${y}`} className="mt-8">
          <SectionTitle id={`y${y}`}>{y}</SectionTitle>
          <ul className="mt-4 space-y-4">
            {breaks
              .filter((b) => b.start.startsWith(y))
              .map((b) => {
                const key = `${b.start}/${b.end}`;
                return (
                  <BreakCard
                    key={key}
                    b={b}
                    next={key === nextKey}
                    today={today}
                  />
                );
              })}
          </ul>
        </section>
      ))}
    </>
  );
}
