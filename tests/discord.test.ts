import { generateKeyPairSync, sign } from "node:crypto";
import { describe, expect, it } from "vitest";
import { readInteraction, verifyDiscordSignature } from "../lib/discord";

const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const pubHex = Buffer.from(
  publicKey.export({ format: "jwk" }).x!,
  "base64url",
).toString("hex");
const now = 1_800_000_000;
const ts = String(now);
const body = '{"type":1}';
const sig = (b: string, t = ts) =>
  sign(null, Buffer.from(t + b), privateKey).toString("hex");

describe("verifyDiscordSignature", () => {
  it("accepts a correct signature", () =>
    expect(verifyDiscordSignature(body, sig(body), ts, pubHex, now)).toBe(
      true,
    ));
  it("rejects a changed body", () =>
    expect(
      verifyDiscordSignature('{"type":2}', sig(body), ts, pubHex, now),
    ).toBe(false));
  it("rejects a replay older than 5 minutes", () =>
    expect(verifyDiscordSignature(body, sig(body), ts, pubHex, now + 301)).toBe(
      false,
    ));
  it("rejects missing or malformed headers", () => {
    expect(verifyDiscordSignature(body, null, ts, pubHex, now)).toBe(false);
    expect(verifyDiscordSignature(body, "zz", ts, pubHex, now)).toBe(false);
    expect(verifyDiscordSignature(body, sig(body), null, pubHex, now)).toBe(
      false,
    );
  });
});

describe("readInteraction", () => {
  const owner = "111";
  const add = (user: string, url: string, uni?: string) => ({
    type: 2,
    member: { user: { id: user } },
    data: {
      name: "addperk",
      options: [
        { name: "url", value: url },
        ...(uni ? [{ name: "uni", value: uni }] : []),
      ],
    },
  });

  it("answers Discord's ping from anyone", () =>
    expect(readInteraction({ type: 1 }, owner)).toEqual({ kind: "ping" }));
  it("refuses anyone but the owner", () => {
    expect(readInteraction(add("222", "https://a.edu.au/x"), owner).kind).toBe(
      "denied",
    );
    expect(
      readInteraction(
        { type: 3, user: { id: "222" }, data: { custom_id: "approve:5" } },
        owner,
      ).kind,
    ).toBe("denied");
  });
  it("refuses everyone when no owner is configured", () =>
    expect(readInteraction(add("", "https://a.edu.au/x"), "").kind).toBe(
      "denied",
    ));
  it("reads /addperk from the owner", () =>
    expect(
      readInteraction(add(owner, "https://a.edu.au/x", "Monash"), owner),
    ).toEqual({ kind: "add", url: "https://a.edu.au/x", uni: "monash" }));
  it("rejects non-https and IP links", () => {
    expect(readInteraction(add(owner, "http://a.edu.au"), owner).kind).toBe(
      "bad",
    );
    expect(readInteraction(add(owner, "https://10.0.0.1/"), owner).kind).toBe(
      "bad",
    );
  });
  it("reads approve and reject buttons, nothing else", () => {
    const click = (id: string) =>
      readInteraction(
        { type: 3, user: { id: owner }, data: { custom_id: id } },
        owner,
      );
    expect(click("approve:42")).toEqual({ kind: "approve", pr: 42 });
    expect(click("reject:7")).toEqual({ kind: "reject", pr: 7 });
    expect(click("approve:../1").kind).toBe("bad");
  });
});
