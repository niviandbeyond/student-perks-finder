import { describe, expect, it } from "vitest";
import { planBreaks } from "../lib/breaks";

const easter2027 = [
  { date: "2027-03-26", name: "Good Friday" },
  { date: "2027-03-27", name: "Saturday before Easter Sunday" },
  { date: "2027-03-28", name: "Easter Sunday" },
  { date: "2027-03-29", name: "Easter Monday" },
];

describe("planBreaks", () => {
  it("finds the free Easter long weekend", () => {
    const [free] = planBreaks(easter2027, 0);
    expect(free).toMatchObject({
      start: "2027-03-26",
      end: "2027-03-29",
      days: 4,
      leave: [],
    });
  });

  it("bridges to the next weekend: 4 days off gives 10 in a row", () => {
    const stretch = planBreaks(easter2027, 4).find((b) => b.leave.length);
    expect(stretch).toMatchObject({
      start: "2027-03-26",
      end: "2027-04-04",
      days: 10,
      leave: ["2027-03-30", "2027-03-31", "2027-04-01", "2027-04-02"],
    });
  });

  it("joins Christmas and New Year into one break", () => {
    const b = planBreaks(
      [
        { date: "2026-12-25", name: "Christmas Day" },
        { date: "2026-12-26", name: "Boxing Day" },
        { date: "2026-12-28", name: "Boxing Day (extra day off)" },
        { date: "2027-01-01", name: "New Year's Day" },
      ],
      3,
    ).find((x) => x.leave.length);
    expect(b).toMatchObject({
      start: "2026-12-25",
      end: "2027-01-03",
      days: 10,
      leave: ["2026-12-29", "2026-12-30", "2026-12-31"],
    });
    expect(b?.holidays).toContain("New Year's Day");
  });

  it("skips a holiday that falls on a weekend with no day off", () => {
    expect(planBreaks([{ date: "2027-04-25", name: "ANZAC Day" }], 4)).toEqual(
      [],
    );
  });

  it("respects the leave budget", () => {
    expect(planBreaks(easter2027, 2).every((b) => b.leave.length <= 2)).toBe(
      true,
    );
  });
});
