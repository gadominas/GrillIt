# GrillIt server

One Cloudflare Worker with a D1 database. It stores channels, members, invites, ideas, versions, grill cards, comments and votes. It never sees an AI key or a grill session: grilling runs on each member's iPhone. Device secrets, invite tokens and creator codes are stored only as SHA-256 hashes; a web link's code is stored as it is, so the app can show the link again. The free Workers and D1 plans cover a team many times over.

## Deploy (once, about 10 minutes)

```sh
worker/deploy.sh
```

The wizard takes nine steps. It signs you in to Cloudflare, creates the D1 database and writes its id into `wrangler.toml`, then applies the schema and deploys. It then generates `ADMIN_TOKEN`, checks `/health` and walks you through the rate-limit rule. It can also issue your first creator code. Each step checks what already exists, so running it again only does what is missing. It asks before rotating the admin token. Your copy of the token and the server address are kept in `worker/.dev.vars`, which git ignores.

To do it by hand instead:

```sh
cd worker
npm install -g wrangler            # or use npx wrangler for each command
wrangler login
wrangler d1 create grillit         # copy the database_id it prints into wrangler.toml
wrangler d1 execute grillit --remote --file=schema.sql
wrangler secret put ADMIN_TOKEN    # a long random string; only you use it, to issue creator codes
wrangler deploy                    # prints https://grillit.<your-subdomain>.workers.dev
```

Then, in Cloudflare › Security › WAF › Rate limiting rules, add one rule for `POST /devices` (for example 10 requests a minute per IP): it is the only request that works without a device secret.

Put the Worker's address in GrillIt › Settings › Connection › Server, or set `API.placeholder` in `GrillIt.js` before you release, so your team doesn't have to type it.

## Creator codes

Only someone with a creator code can create a channel. Issue one per person who should host a channel:

```sh
worker/creator-code.sh "Bohdan, platform team"     # prints the link and copies it; it works once
worker/creator-code.sh revoke <code or link>       # before it is used
```

The script reads the server address and `ADMIN_TOKEN` from `worker/.dev.vars`, which `deploy.sh` writes. The person opens the link on their iPhone, or copies it and taps **Create channel** in GrillIt. By hand:

```sh
curl -s -X POST https://grillit.<your-subdomain>.workers.dev/admin/creator-codes \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"note": "Bohdan, platform team"}'
# → { "code": "…", "link": "https://…/c/…" }   send the link; it works once

curl -s -X POST https://grillit.<your-subdomain>.workers.dev/admin/creator-codes/revoke \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" -d '{"code": "…"}'
```

## Test

```sh
node test/run.mjs     # Node 22+: the Worker against a real SQLite database, 99 checks
```

## Updating

Re-run `./deploy.sh` (or `npx wrangler deploy` from `worker/`). Schema changes apply themselves on the first request (1.1.0 adds `channels.context`, 1.2.0 adds `comments.parent_id` and `comments.card`), so there's nothing to run by hand. 1.6.0 adds `ideas.status`, for ideas marked done or cancelled. 1.5.0 adds `ideas.share_code`, for web links; with an older server the app says it needs an update. 1.4.0 adds `ideas.icon`, so icons are shared (with an older server they stay on the iPhone that picked them). 1.3.0 adds `versions.tldr`, so a TL;DR is shared with the team; with an older server GrillIt keeps it on the iPhone that wrote it. GrillIt 1.5.0's Grill this on a comment needs server 1.2.0; with an older one the app says so before any AI call.

## API

Every request but `/health`, `/devices`, `/i/…`, `/c/…`, `/s/…` and `/admin/…` carries `Authorization: Bearer <device secret>`.

| Method and path | Who | Does |
| --- | --- | --- |
| `GET /health` | anyone | `{ ok, version }` |
| `POST /devices` | anyone | Registers an install from its new secret; stores the hash |
| `GET /i/<token>`, `GET /c/<code>` | anyone | A page that opens GrillIt with the invite or creator code |
| `GET /s/<code>` | anyone with the link | One idea to read in a browser, newest version: text, TL;DR, decisions, open questions, the author's name. No scripts, not cached, not indexed; 404 once turned off |
| `GET /me/channels` | device | My channels with role, counts and the 20 most recent ideas (feeds the widget) |
| `PATCH /me` | device | My display name, in every channel |
| `POST /channels` | holder of a creator code | Creates a channel; the caller is owner |
| `POST /join` | holder of an invite | Joins as member |
| `PATCH /channels/:id` | owner, co-owner | `{ name }` and/or `{ context }`: what the channel is for (8,000 characters); the answer carries the saved text and the limit |
| `GET /channels/:id/brief` | member | What the AI grills against: the channel's context and its other ideas, newest first, each with its current text (`chars`, default 500), what its grill settled and left open; `limit` (default 40, at most 100), `exclude` (the idea being regrilled) |
| `GET /channels/:id/ideas` | member | Ideas, newest first, with card counts, votes and comment counts |
| `POST /channels/:id/ideas` | member | Version 1 and its grill card; refused without a card |
| `GET /channels/:id/members` | member | Members; unused invites for owners and co-owners |
| `POST /channels/:id/invites` | owner, co-owner | A single-use invite link, shown once |
| `DELETE /channels/:id/invites/:id` | owner, co-owner | Revoke an unused invite |
| `PATCH /channels/:id/members/:mid` | owner, co-owner; anyone for `me` | `{ role }` or `{ remove: true }`; an owner who leaves hands over to the longest-standing co-owner |
| `GET /ideas/:id` | member | All versions with cards, and comments |
| `POST /ideas/:id/versions` | author | A regrill: the next version and its card |
| `POST /ideas/:id/comments` | member | `{ body }`; a reply adds `parentId` (a comment on this idea; replies don't nest); a grilled answer also adds `card`, only from the idea's author. Deleting a comment deletes its replies |
| `PUT /ideas/:id/tldr` | member | `{ version, tldr: { gist, numbers, flow, points, provider, model } }`: the version's TL;DR for everyone. Any member writes the first; only the idea's author replaces it (409 otherwise) |
| `PUT /channels/:id/icons` | member | `{ icons: { <idea id>: { e: emoji, c: colour } }, replace }`: sets icons on ideas that have none; with `replace`, also on the caller's own ideas. Answers with the ones it set |
| `PUT /ideas/:id/status` | author, owner, co-owner | `{ status: "done", "cancelled" or null }`; with null the version says it (raw at 1, wip after). A new version sets it back to null |
| `POST /ideas/:id/share`, `DELETE …` | author, owner, co-owner | Makes the idea's web link (`{ link }`; the same one while it exists), or turns it off for good |
| `PUT /ideas/:id/vote` | member | `{ value: 1, -1 or 0 }` |
| `DELETE /ideas/:id` | author, owner, co-owner | Hard delete: every version, card, comment and vote |
| `DELETE /comments/:id` | its author, owner, co-owner | Hard delete |
| `POST /admin/creator-codes`, `…/revoke` | `ADMIN_TOKEN` | Issue or revoke a creator code |
