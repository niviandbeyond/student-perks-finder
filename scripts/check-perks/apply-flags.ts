import type { Perk } from "../../lib/schema";

export type CheckOutcome =
  | { kind: "ok"; hash: string }
  | { kind: "broken"; status?: number; error: string }
  | { kind: "unverifiable"; reason: string }
  | { kind: "skipped"; reason: string };

export type Change = {
  id: string;
  from: Partial<Perk>;
  to: Partial<Perk>;
  why: string;
};

const BROKEN = (o: Extract<CheckOutcome, { kind: "broken" }>) =>
  o.status === 404 || o.status === 410 || (o.status ?? 0) >= 500;

/**
 * Decides the new status/hash for one perk. Only status, contentHash and reviewReason may change:
 * the bot proposes, a human publishes.
 */
export function applyFlags(
  perk: Perk,
  outcome: CheckOutcome,
  today: string,
): Change | null {
  const set = (
    to: Pick<Partial<Perk>, "status" | "contentHash" | "reviewReason">,
    why: string,
  ): Change => ({
    id: perk.id,
    from: {
      status: perk.status,
      contentHash: perk.contentHash,
      reviewReason: perk.reviewReason,
    },
    to,
    why,
  });
  if (perk.status === "ended" || perk.placeholder) return null;
  if (perk.status === "active" && perk.endsOn && perk.endsOn < today)
    return set(
      { status: "needs-review", reviewReason: "expired" },
      `ended on ${perk.endsOn}`,
    );
  if (outcome.kind === "broken" && BROKEN(outcome) && perk.status === "active")
    return set(
      { status: "needs-review", reviewReason: "source-broken" },
      outcome.error,
    );
  if (outcome.kind !== "ok") return null;
  if (perk.contentHash === null)
    return set({ contentHash: outcome.hash }, "first check: baseline recorded");
  if (perk.contentHash !== outcome.hash && perk.status === "active")
    return set(
      {
        status: "needs-review",
        reviewReason: "content-changed",
        contentHash: outcome.hash,
      },
      "source page changed",
    );
  return null;
}

/** Applies changes to a perks list, refusing to touch any key other than the three allowed. */
export function mergeChanges(perks: Perk[], changes: Change[]): Perk[] {
  const allowed = new Set(["status", "contentHash", "reviewReason"]);
  const byId = new Map(changes.map((c) => [c.id, c]));
  return perks.map((p) => {
    const c = byId.get(p.id);
    if (!c) return p;
    for (const k of Object.keys(c.to))
      if (!allowed.has(k))
        throw new Error(`refusing to change '${k}' on ${p.id}`);
    return { ...p, ...c.to };
  });
}
