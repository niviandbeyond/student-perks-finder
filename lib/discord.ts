import { createPublicKey, verify } from "node:crypto";
import { parseHttpsUrl } from "./safe-url";

const MAX_AGE_SECONDS = 300;

/** Discord's Ed25519 request signature check, plus a 5-minute window against replays. */
export function verifyDiscordSignature(
  body: string,
  signatureHex: string | null,
  timestamp: string | null,
  publicKeyHex: string,
  nowSeconds = Date.now() / 1000,
): boolean {
  if (
    !signatureHex ||
    !timestamp ||
    !/^[0-9a-f]{128}$/i.test(signatureHex) ||
    !/^\d{1,12}$/.test(timestamp) ||
    !/^[0-9a-f]{64}$/i.test(publicKeyHex) ||
    Math.abs(nowSeconds - Number(timestamp)) > MAX_AGE_SECONDS
  )
    return false;
  const key = createPublicKey({
    key: {
      kty: "OKP",
      crv: "Ed25519",
      x: Buffer.from(publicKeyHex, "hex").toString("base64url"),
    },
    format: "jwk",
  });
  return verify(
    null,
    Buffer.from(timestamp + body),
    key,
    Buffer.from(signatureHex, "hex"),
  );
}

export type BotAction =
  | { kind: "ping" }
  | { kind: "denied" }
  | { kind: "add"; url: string; uni: string }
  | { kind: "approve" | "reject"; pr: number }
  | { kind: "bad"; message: string };

type Interaction = {
  type?: number;
  member?: { user?: { id?: string } };
  user?: { id?: string };
  data?: {
    name?: string;
    custom_id?: string;
    options?: { name?: string; value?: unknown }[];
  };
};

/** Decides what a verified interaction asks for. Only the owner's Discord account may act. */
export function readInteraction(i: Interaction, ownerId: string): BotAction {
  if (i.type === 1) return { kind: "ping" };
  const userId = i.member?.user?.id ?? i.user?.id;
  if (!ownerId || userId !== ownerId) return { kind: "denied" };
  if (i.type === 2 && i.data?.name === "addperk") {
    const opt = (n: string) => {
      const v = i.data?.options?.find((o) => o.name === n)?.value;
      return typeof v === "string" ? v.trim() : "";
    };
    const url = opt("url");
    const uni = opt("uni").toLowerCase();
    if (!parseHttpsUrl(url))
      return { kind: "bad", message: "That isn't a plain https:// link." };
    if (uni && !uni.split("-").every((part) => /^[a-z0-9]+$/.test(part)))
      return { kind: "bad", message: "uni should be an id like `monash`." };
    return { kind: "add", url, uni };
  }
  const m = /^(approve|reject):(\d{1,7})$/.exec(i.data?.custom_id ?? "");
  if (i.type === 3 && m)
    return { kind: m[1] as "approve" | "reject", pr: Number(m[2]) };
  return { kind: "bad", message: "I don't know that command." };
}
