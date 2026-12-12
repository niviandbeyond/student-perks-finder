/**
 * Turns a year's public holidays into breaks: each long weekend you get for free,
 * and the longest stretch you can make by taking a few days off (work leave,
 * or skipping a class you can catch up on).
 */
export type Break = {
  start: string;
  end: string;
  /** Total days in a row off, weekends included. */
  days: number;
  /** Weekdays you'd need to take off. Empty for a free long weekend. */
  leave: string[];
  /** Public holiday names inside the break. */
  holidays: string[];
};

const DAY_MS = 86_400_000;
const toDay = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;
const toIso = (day: number) =>
  new Date(day * DAY_MS).toISOString().slice(0, 10);
const isWeekend = (day: number) => {
  const w = new Date(day * DAY_MS).getUTCDay();
  return w === 0 || w === 6;
};

/** Breaks around the given holidays, sorted by date. `maxLeave` caps the days you take off for a stretch. */
export function planBreaks(
  holidays: { date: string; name: string }[],
  maxLeave: number,
): Break[] {
  if (!holidays.length) return [];
  const names = new Map(holidays.map((h) => [toDay(h.date), h.name]));
  const off = (d: number) => names.has(d) || isWeekend(d);

  // Runs of consecutive days off, a fortnight either side so edge breaks can grow.
  const first = toDay(holidays[0]!.date) - 14;
  const last = toDay(holidays.at(-1)!.date) + 14;
  const runs: [number, number][] = [];
  for (let d = first; d <= last; d++) {
    if (!off(d)) continue;
    const prev = runs.at(-1);
    if (prev && prev[1] === d - 1) prev[1] = d;
    else runs.push([d, d]);
  }

  const make = (a: number, b: number): Break => {
    const [start, end] = [runs[a]![0], runs[b]![1]];
    const leave: string[] = [];
    const inside: string[] = [];
    for (let d = start; d <= end; d++) {
      if (!off(d)) leave.push(toIso(d));
      const n = names.get(d);
      if (n && !inside.includes(n)) inside.push(n);
    }
    return {
      start: toIso(start),
      end: toIso(end),
      days: end - start + 1,
      leave,
      holidays: inside,
    };
  };

  const out = new Map<string, Break>();
  const add = (b: Break) => out.set(`${b.start}/${b.end}`, b);
  runs.forEach(([s, e], i) => {
    let hasHoliday = false;
    for (let d = s; d <= e; d++) hasHoliday ||= names.has(d);
    if (!hasHoliday) return;
    // A holiday on a weekend gives no extra day, so it's not a "free" break.
    if (e - s + 1 > 2) add(make(i, i));

    // Longest window around this run within the leave budget; fewer leave days wins a tie.
    let best: Break | null = null;
    for (let a = i; a >= 0; a--) {
      for (let b = i; b < runs.length; b++) {
        const cand = make(a, b);
        if (cand.leave.length > maxLeave) break;
        if (
          cand.leave.length &&
          (!best ||
            cand.days > best.days ||
            (cand.days === best.days && cand.leave.length < best.leave.length))
        )
          best = cand;
      }
      if (a > 0 && make(a - 1, i).leave.length > maxLeave) break;
    }
    if (best) add(best);
  });

  return [...out.values()].sort(
    (x, y) => x.start.localeCompare(y.start) || x.leave.length - y.leave.length,
  );
}
