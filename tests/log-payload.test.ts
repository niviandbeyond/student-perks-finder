import { describe, expect, it } from "vitest";
import {
  isSameOrigin,
  MAX_BODY_BYTES,
  parseClientLog,
} from "../lib/log-payload";

const ok = { kind: "window_error", message: "boom", path: "/victoria?q=x" };

describe("parseClientLog", () => {
  it("accepts a valid report and drops the query string", () => {
    expect(parseClientLog(JSON.stringify(ok))).toEqual({
      ...ok,
      path: "/victoria",
      stack: undefined,
      digest: undefined,
    });
  });
  it.each([
    ["not json", "{"],
    ["array", "[]"],
    ["unknown kind", JSON.stringify({ ...ok, kind: "hack" })],
    ["missing message", JSON.stringify({ ...ok, message: "" })],
    ["absolute path", JSON.stringify({ ...ok, path: "https://evil.com" })],
    ["oversized", JSON.stringify({ ...ok, stack: "x".repeat(MAX_BODY_BYTES) })],
  ])("rejects %s", (_, raw) => expect(parseClientLog(raw)).toBeNull());
  it("strips control characters so a report can't forge log lines", () => {
    const r = parseClientLog(
      JSON.stringify({ ...ok, message: 'a\r\n{"level":"info"}' }),
    );
    expect(r?.message).not.toMatch(/[\r\n]/);
  });
  it("truncates long fields and sanitises the digest", () => {
    const r = parseClientLog(
      JSON.stringify({
        ...ok,
        message: "m".repeat(900),
        digest: "12<script>34",
      }),
    );
    expect(r?.message.length).toBe(500);
    expect(r?.digest).toBe("12script34");
  });
});

describe("isSameOrigin", () => {
  it("matches only the same host", () => {
    expect(isSameOrigin("https://perks.example", "perks.example")).toBe(true);
    expect(isSameOrigin("https://evil.example", "perks.example")).toBe(false);
    expect(isSameOrigin(null, "perks.example")).toBe(false);
    expect(isSameOrigin("not a url", "perks.example")).toBe(false);
  });
});
