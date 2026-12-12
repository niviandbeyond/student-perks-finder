// Posts a message to the bot's Discord channel, with Approve / Reject buttons when a PR is given.
// Usage: tsx scripts/discord-post.mts <message.md> [pr-number] [pr-url]
// Env: DISCORD_BOT_TOKEN, DISCORD_CHANNEL_ID. Missing env = skip quietly (Discord is optional).
import { readFileSync } from "node:fs";

const [file = "", pr = "", prUrl = ""] = process.argv.slice(2);
const { DISCORD_BOT_TOKEN: token, DISCORD_CHANNEL_ID: channel } = process.env;
if (!token || !channel) {
  console.log("Discord not configured; skipping.");
  process.exit(0);
}
if (!/^\d+$/.test(channel) || (pr && !/^\d{1,7}$/.test(pr)))
  throw new Error("bad channel id or PR number");

// eslint-disable-next-line security/detect-non-literal-fs-filename -- path comes from our own workflow
const text = readFileSync(file, "utf8");
const buttons = pr
  ? [
      {
        type: 1,
        components: [
          { type: 2, style: 3, label: "Approve", custom_id: `approve:${pr}` },
          { type: 2, style: 4, label: "Reject", custom_id: `reject:${pr}` },
          ...(prUrl.startsWith("https://github.com/")
            ? [{ type: 2, style: 5, label: "See changes", url: prUrl }]
            : []),
        ],
      },
    ]
  : [];

const res = await fetch(
  `https://discord.com/api/v10/channels/${channel}/messages`,
  {
    method: "POST",
    headers: {
      authorization: `Bot ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      content: text.length > 2000 ? `${text.slice(0, 1990)}\n…` : text,
      components: buttons,
      // Text from web pages must never ping anyone.
      allowed_mentions: { parse: [] },
    }),
  },
);
if (!res.ok) throw new Error(`Discord ${res.status}: ${await res.text()}`);
console.log("Posted to Discord.");
