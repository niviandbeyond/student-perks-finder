import { describe, expect, it } from "vitest";
import { buildFeedbackUrl } from "../lib/feedback-url";

describe("buildFeedbackUrl", () => {
  const perk = {
    id: "a",
    title: "Café & 🎓 perk\nline2 <b>",
    sourceUrl: "https://www.monash.edu/x?y=1",
  };
  it("always points at github.com issues for this repo", () => {
    const u = new URL(buildFeedbackUrl(perk));
    expect(u.origin).toBe("https://github.com");
    expect(u.pathname).toBe("/niviandbeyond/student-perks-finder/issues/new");
  });
  it("round-trips special characters, emoji and newlines", () => {
    const u = new URL(buildFeedbackUrl(perk, "https://example.org/victoria"));
    expect(u.searchParams.get("title")).toBe(
      "Perk issue: Café & 🎓 perk\nline2 <b>",
    );
    expect(u.searchParams.get("body")).toContain(
      "Official source: https://www.monash.edu/x?y=1",
    );
    expect(u.searchParams.get("body")).toContain(
      "Seen on: https://example.org/victoria",
    );
  });
  it("caps the title length", () => {
    const u = new URL(buildFeedbackUrl({ ...perk, title: "x".repeat(500) }));
    expect(u.searchParams.get("title")!.length).toBe(120);
  });
});
