import { after } from "next/server";
import { readInteraction, verifyDiscordSignature } from "@/lib/discord";
import { logEvent } from "@/lib/log";
import { SITE } from "@/lib/site-config";

// Discord sends slash commands and button clicks here. Every request must carry Discord's
// signature, and only DISCORD_OWNER_ID may act. Slow work runs in after(): Discord wants a reply in 3 s.
const MAX_BODY = 16_384;
const REPO = `${SITE.repoOwner}/${SITE.repoName}`;
// Only pull requests the bots open can be merged from Discord, never a fork's.
const BOT_BRANCH = /^(add-perk|data-check)\//;

const json = (body: unknown) => Response.json(body);
const say = (content: string) =>
  json({ type: 4, data: { content, flags: 64 } });

function github(path: string, init?: RequestInit) {
  return fetch(`https://api.github.com/repos/${REPO}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${process.env.GITHUB_BOT_TOKEN}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "user-agent": "student-perk-finder-bot",
    },
    signal: AbortSignal.timeout(15_000),
  });
}

function editOriginal(token: string, body: object) {
  return fetch(
    `https://discord.com/api/v10/webhooks/${process.env.DISCORD_APP_ID}/${token}/messages/@original`,
    {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ allowed_mentions: { parse: [] }, ...body }),
      signal: AbortSignal.timeout(10_000),
    },
  );
}

async function decide(pr: number, approve: boolean): Promise<string> {
  const res = await github(`/pulls/${pr}`);
  if (!res.ok) return `Couldn't find PR #${pr} (GitHub ${res.status}).`;
  const p = (await res.json()) as {
    state: string;
    merged: boolean;
    head: { ref: string; sha: string; repo: { full_name: string } | null };
  };
  if (p.merged) return `PR #${pr} was already merged.`;
  if (p.state !== "open") return `PR #${pr} is already closed.`;
  if (p.head.repo?.full_name !== REPO || !BOT_BRANCH.test(p.head.ref))
    return `PR #${pr} wasn't opened by the bot, so it can't be approved here.`;
  const done = approve
    ? // sha pins the merge to the commit that was posted, so a later push can't sneak in.
      await github(`/pulls/${pr}/merge`, {
        method: "PUT",
        body: JSON.stringify({ merge_method: "squash", sha: p.head.sha }),
      })
    : await github(`/pulls/${pr}`, {
        method: "PATCH",
        body: JSON.stringify({ state: "closed" }),
      });
  if (!done.ok)
    return `GitHub refused (${done.status}). Open PR #${pr} on GitHub to see why.`;
  return approve
    ? `✅ Approved: merged PR #${pr}. The site and Supabase update in a few minutes.`
    : `❌ Rejected: closed PR #${pr}.`;
}

export async function POST(req: Request) {
  const publicKey = process.env.DISCORD_PUBLIC_KEY;
  if (!publicKey) return new Response(null, { status: 404 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY)
    return new Response(null, { status: 413 });
  const body = await req.text();
  if (
    body.length > MAX_BODY ||
    !verifyDiscordSignature(
      body,
      req.headers.get("x-signature-ed25519"),
      req.headers.get("x-signature-timestamp"),
      publicKey,
    )
  )
    return new Response("bad signature", { status: 401 });

  const interaction = JSON.parse(body) as Parameters<
    typeof readInteraction
  >[0] & {
    token: string;
    message?: { content?: string };
  };
  const action = readInteraction(
    interaction,
    process.env.DISCORD_OWNER_ID ?? "",
  );
  const token = interaction.token;

  switch (action.kind) {
    case "ping":
      return json({ type: 1 });
    case "denied":
      logEvent("warn", "discord_denied", {});
      return say("Only the site owner can use this bot.");
    case "bad":
      return say(action.message);
    case "add":
      after(async () => {
        const res = await github("/dispatches", {
          method: "POST",
          body: JSON.stringify({
            event_type: "add-perk",
            client_payload: { url: action.url, uni: action.uni },
          }),
        }).catch(() => null);
        await editOriginal(token, {
          content: res?.ok
            ? `Reading <${action.url}>… the draft perk will appear here with Approve / Reject in a minute or two.`
            : `Couldn't start the job (GitHub ${res?.status ?? "unreachable"}).`,
        });
      });
      return json({ type: 5 });
    case "approve":
    case "reject":
      after(async () => {
        const result = await decide(action.pr, action.kind === "approve").catch(
          () => "GitHub didn't answer. Try again in a minute.",
        );
        const before = interaction.message?.content ?? "";
        const finished = /^[✅❌]/u.test(result);
        await editOriginal(token, {
          content: `${before.slice(0, 1990 - result.length)}\n\n${result}`,
          // Keep the buttons when it failed, so it can be retried.
          ...(finished ? { components: [] } : {}),
        });
        logEvent("info", "discord_decision", { pr: action.pr, result });
      });
      return json({ type: 6 });
  }
}
