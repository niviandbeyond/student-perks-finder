import { describe, expect, it } from "vitest";
import { applyFlags, mergeChanges } from "../scripts/check-perks/apply-flags";
import { extractText, hashText } from "../scripts/check-perks/extract-text";
import { isBlockedIp } from "../scripts/check-perks/ip-guard";
import { checkUrl } from "../scripts/check-perks/safe-fetch";
import type { Perk } from "../lib/schema";

describe("ip-guard", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "::1",
    "fd00::1",
    "fe80::1",
    "::ffff:10.0.0.1",
    "::ffff:127.0.0.1",
    "not-an-ip",
  ])("blocks %s", (ip) => expect(isBlockedIp(ip)).toBe(true));
  it.each(["1.1.1.1", "203.2.218.214", "2606:4700:4700::1111"])(
    "allows public %s",
    (ip) => expect(isBlockedIp(ip)).toBe(false),
  );
});

describe("checkUrl", () => {
  const allowed = ["monash.edu"];
  it("allows allowlisted https hosts and subdomains", () => {
    expect(checkUrl("https://www.monash.edu/x", allowed)).toBeNull();
  });
  it.each([
    "http://www.monash.edu/",
    "https://www.monash.edu:8443/",
    "https://evil.com/",
    "https://monash.edu.evil.com/",
    "https://127.0.0.1/",
    "https://user:pw@monash.edu/",
  ])("rejects %s", (url) => expect(checkUrl(url, allowed)).not.toBeNull());
});

describe("extractText", () => {
  it("skips scripts, nav and footers, and never runs anything", () => {
    const html = `<html><body><nav>Menu</nav><script>alert(1)</script><main><h1>Counselling</h1><p>${"Free sessions. ".repeat(20)}</p></main><footer>©</footer></body></html>`;
    const t = extractText(html);
    expect(t).toContain("Counselling");
    expect(t).not.toMatch(/Menu|alert|©/);
  });
  it("hashes the same text the same way regardless of whitespace", () => {
    const a = extractText(
      `<main><p>${"Hello   world. ".repeat(20)}</p></main>`,
    );
    const b = extractText(
      `<main>\n<p>${"Hello world. ".repeat(20)}</p>\n</main>`,
    );
    expect(hashText(a)).toBe(hashText(b));
    expect(hashText(a)).toMatch(/^sha256:[0-9a-f]{64}$/);
  });
});

const perk: Perk = {
  id: "p",
  title: "P",
  category: "food",
  universities: "all",
  audience: "everyone",
  description: "d",
  howToGet: ["x"],
  whatToPrepare: [],
  watchOuts: [],
  sourceUrl: "https://www.monash.edu/",
  sourceName: "s",
  verifiedOn: "2026-12-01",
  isTemporary: false,
  status: "active",
  contentHash: null,
  reviewReason: null,
};
const H1 = `sha256:${"a".repeat(64)}`;
const H2 = `sha256:${"b".repeat(64)}`;

describe("applyFlags", () => {
  it("records a baseline on the first check without flagging", () => {
    expect(
      applyFlags(perk, { kind: "ok", hash: H1 }, "2026-12-12")?.to,
    ).toEqual({ contentHash: H1 });
  });
  it("does nothing when the page is unchanged", () => {
    expect(
      applyFlags(
        { ...perk, contentHash: H1 },
        { kind: "ok", hash: H1 },
        "2026-12-12",
      ),
    ).toBeNull();
  });
  it("flags a changed page", () => {
    expect(
      applyFlags(
        { ...perk, contentHash: H1 },
        { kind: "ok", hash: H2 },
        "2026-12-12",
      )?.to,
    ).toEqual({
      status: "needs-review",
      reviewReason: "content-changed",
      contentHash: H2,
    });
  });
  it("flags 404 and 5xx as broken, but not a timeout", () => {
    expect(
      applyFlags(
        perk,
        { kind: "broken", status: 404, error: "HTTP 404" },
        "2026-12-12",
      )?.to.reviewReason,
    ).toBe("source-broken");
    expect(
      applyFlags(
        perk,
        { kind: "broken", status: 503, error: "HTTP 503" },
        "2026-12-12",
      )?.to.reviewReason,
    ).toBe("source-broken");
    expect(
      applyFlags(
        perk,
        { kind: "broken", error: "connect timeout" },
        "2026-12-12",
      ),
    ).toBeNull();
  });
  it("flags expired temporary perks", () => {
    const temp = { ...perk, isTemporary: true, endsOn: "2026-12-01" };
    expect(
      applyFlags(temp, { kind: "ok", hash: H1 }, "2026-12-12")?.to.reviewReason,
    ).toBe("expired");
  });
  it("leaves unverifiable pages alone", () => {
    expect(
      applyFlags(perk, { kind: "unverifiable", reason: "short" }, "2026-12-12"),
    ).toBeNull();
  });
});

describe("mergeChanges key guard", () => {
  it("refuses to change any key except status, contentHash and reviewReason", () => {
    expect(() =>
      mergeChanges(
        [perk],
        [{ id: "p", from: {}, to: { title: "hacked" } as never, why: "" }],
      ),
    ).toThrow(/refusing/);
  });
});
