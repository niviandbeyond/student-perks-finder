export {}; // module, for top-level await
// One-off: registers the /addperk slash command. Run after creating the Discord app:
//   DISCORD_APP_ID=... DISCORD_BOT_TOKEN=... npx tsx scripts/register-discord-commands.ts
const { DISCORD_APP_ID: app, DISCORD_BOT_TOKEN: token } = process.env;
if (!app || !token) throw new Error("set DISCORD_APP_ID and DISCORD_BOT_TOKEN");

const res = await fetch(
  `https://discord.com/api/v10/applications/${app}/commands`,
  {
    method: "PUT",
    headers: {
      authorization: `Bot ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify([
      {
        name: "addperk",
        description: "Draft a perk from an official page, for you to approve",
        // Hidden from everyone but server admins; the site also checks your user id.
        default_member_permissions: "0",
        options: [
          {
            type: 3,
            name: "url",
            description: "https link to the official page",
            required: true,
          },
          {
            type: 3,
            name: "uni",
            description: "Only for one uni? Its id, e.g. monash",
            required: false,
          },
        ],
      },
    ]),
  },
);
const out = await res.text();
console.log(res.status, out);
if (!res.ok) process.exit(1);
