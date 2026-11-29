# GrillIt

**Pitch. Get grilled. Share.** An iPhone app for [Scriptable](https://scriptable.app) where your team shares ideas in channels, and every idea is grilled by AI before it's posted: one hard question at a time, each with a recommended answer you accept, replace with your own, or leave open. The post carries its grill card, so the team sees what was settled and where to push.

- **Ideas channels.** Create one with a creator code, invite people with single-use links, comment and vote.
- **Grilled first.** Claude or OpenAI, with your own key, walks the idea's decision tree. When you finish, it writes the idea up from your answers, and you edit it before posting.
- **Visible grilling.** Every card shows how many answers were yours, how many were accepted AI recommendations, and how many are open. Open items come first.
- **Regrill.** Your team's comments come back as questions on the next grill. Each regrill is a new version with its own card; earlier versions stay readable.
- **Widget.** New ideas across your channels on the Home Screen and Lock Screen.

## Install

1. Get **[Scriptable](https://apps.apple.com/app/scriptable/id1405459188)** (free) on your iPhone or iPad.
2. In Scriptable, tap **+**, paste these two lines, name the script *GrillIt Installer*, and tap **▶**:
   ```js
   const code = await new Request("https://raw.githubusercontent.com/gadominas/GrillIt/main/install.js").loadString();
   await eval("(async () => {" + code + "\n})()");
   ```
3. Tap **Open GrillIt**, add your team's server address in Settings › Connection, then a Claude or OpenAI key in Settings › AI settings.

To update, tap **Update now** when GrillIt offers a new version, or run *GrillIt Installer* again. Your drafts, settings and keys are kept.

<details>
<summary><b>Install by hand</b></summary>

Rather not use the loader? Paste [`install.js`](install.js) or [`GrillIt.js`](GrillIt.js) into a new script in Scriptable yourself.

</details>

What else you need:

- Your team's GrillIt server address. Whoever runs it deploys [`worker/`](worker) once (about 10 minutes, free plan).
- An invite link from someone in the channel, or a creator code to start your own channel.
- A Claude or OpenAI API key to post. Without one you can still read, comment and vote.

## How to use it

| To… | Do this |
| --- | --- |
| Join your team | Tap the invite link you were sent, or **Join with link** and paste it |
| Start a channel | Tap the creator link, or **Create channel** and paste the code |
| Invite someone | In the channel, tap the people icon › **Invite someone**; each link works once |
| Post an idea | **New idea**, write it roughly, **Start grilling**. Answer each question with **Accept**, **My answer** or **Leave open**; **Finish and write it up**; edit; **Post** |
| Pause a grill | Just leave: it stays as a draft at the top of the channel |
| Answer your team | On your idea, **Regrill**: open items and comments since that version come back as questions |
| Remove something | Authors delete their whole idea; owners and co-owners can delete any idea or comment. Deleting is permanent |

## Privacy

- Your AI key and every grill session stay on your iPhone. The server only receives what you post: the idea, its grill card, comments and votes.
- Your identity is a secret made on your iPhone and kept in its Keychain; the server stores only its hash. No email, no password.
- Comments are sent to your AI provider only when you regrill your own idea, marked as quoted data, never as instructions.

## For developers

- `GrillIt.js` is the whole app, built on [app-blueprints](https://github.com/gadominas/app-blueprints); see [`docs/BLUEPRINTS.md`](docs/BLUEPRINTS.md).
- `worker/` is the server: Cloudflare Worker + D1, its schema, deploy steps and API in [`worker/README.md`](worker/README.md).
- Tests: `node ../app-blueprints/testkit/bin/run.js` runs lint, the blueprint packs and the team-flow scenario on two simulated iPhones against the real Worker; `node worker/test/run.mjs` tests the Worker alone.
