<!-- header:start: repo-site/tools/header.js writes this block from docs/site/header.json -->
<div align="center">

<a href="#install"><img src="docs/banner.png" width="100%" alt="Two iPhone screens show a question being grilled with a recommended answer and a channel of ideas with their grill-card counts, beside a flame over grill bars."></a>

<h2>Ideas your team has already pressure-tested</h2>

Write the idea down. Answer the AI's hard questions. Post it with its grill card.

<a href="#install"><img src="docs/button-install.png" height="48" alt="Install GrillIt free"></a>&nbsp;&nbsp;<a href="CHANGELOG.md"><img src="docs/button-whats-new.png" height="48" alt="See what's new in GrillIt"></a>

<sub>Free · iPhone and iPad · Runs in the free Scriptable app · Needs your team's GrillIt server (a free Cloudflare Worker) · Posting uses your own Claude or OpenAI key</sub>

[![Version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fgadominas%2FGrillIt%2Fmain%2Freleases.json&query=%24.releases%5B0%5D.version&label=version&color=FB923C&labelColor=0E1116&style=flat-square)](CHANGELOG.md)
[![Platform](https://img.shields.io/badge/iOS-Scriptable-171B22?style=flat-square&labelColor=0E1116)](https://apps.apple.com/app/scriptable/id1405459188)
[![AI](https://img.shields.io/badge/AI-Claude%20%7C%20OpenAI-171B22?style=flat-square&labelColor=0E1116)](#ai)
[![Blueprints](https://img.shields.io/badge/built%20with-app--blueprints-171B22?style=flat-square&labelColor=0E1116)](docs/BLUEPRINTS.md)
[![Last commit](https://img.shields.io/github/last-commit/gadominas/GrillIt?style=flat-square&labelColor=0E1116&color=171B22&label=updated)](https://github.com/gadominas/GrillIt/commits)

</div>
<!-- header:end -->

## See it in action

<p align="center">
  <a href="docs/media/intro.mp4"><img src="docs/media/intro-card.webp" width="31%" alt="GrillIt in action: a new idea about a backend guild gets three questions from Claude, one accepted, one left open and one answered by hand, then the AI write-up is posted to the channel with its grill card."></a>
</p>
<p align="center"><a href="docs/media/intro.mp4"><b>▶ Watch the full intro</b></a> (0:43)</p>
<p align="center">Or take the tour, with a grill you can try yourself, on the <a href="https://gadominas.github.io/GrillIt/"><b>GrillIt site</b></a>.</p>

## Screenshots

<p align="center">
  <img src="docs/screenshots/01-feed.png" width="31%" alt="A channel called Platform ideas with four ideas, marked WIP, Done, Raw and Cancelled, each showing how many answers were the author's own, how many were accepted AI recommendations and how many are still open.">
  <img src="docs/screenshots/02-grill.png" width="31%" alt="A grill in progress: question 4 asks how to know the buddy month worked, with Claude's recommended answer and the buttons Accept, My answer and Leave open.">
  <img src="docs/screenshots/03-card.png" width="31%" alt="An idea's grill card on version 2: the new open item about cache ownership first, then the author's answers and accepted AI recommendations, each new, reworded or settled question marked, with what it said before">
</p>
<p align="center">
  <img src="docs/screenshots/04-review.png" width="31%" alt="The review after a grill: Claude's write-up of the author's answers in editable title and text fields, with Post to Platform ideas and Ask more questions.">
  <img src="docs/screenshots/05-regrill.png" width="31%" alt="A regrill becoming version 2: the first question is Priya's comment asking whether the idea duplicates the docs platform migration, raised by Priya Nair.">
  <img src="docs/screenshots/06-comments.png" width="31%" alt="The comments on an idea, each marked with the version it was written on, one with a grilled answer under it, and the floating Ask AI button.">
</p>
<p align="center">
  <img src="docs/screenshots/07-channels.png" width="31%" alt="Three channels with the user's role, member and idea counts, the latest idea and a count of new ideas, and the buttons Join with link and Create channel.">
  <img src="docs/screenshots/08-members.png" width="31%" alt="A channel's members sheet with Invite someone, roles, Make co-owner and Remove buttons, an unused invite with Revoke, and Leave this channel.">
  <img src="docs/screenshots/09-launch.png" width="31%" alt="The launch screen: the GrillIt logo, a speech bubble with a flame over grill bars, the name and the tagline Pitch. Get grilled. Share.">
</p>
<p align="center">
  <img src="docs/screenshots/10-settings.png" width="31%" alt="Settings with Appearance (colours, layout, text size, headline font), Your name and the Connection section with the server and this iPhone.">
  <img src="docs/screenshots/11-ai-settings.png" width="31%" alt="AI settings with a Claude key in use, its model, and OpenAI not set.">
  <img src="docs/screenshots/12-update.png" width="31%" alt="The update sheet offering version 1.5.2, Pull to refresh, up to date, with its three highlights, Update now and Later, remind me in 2 days.">
</p>
<p align="center">
  <img src="docs/screenshots/13-dark.png" width="31%" alt="An idea in dark mode: the cache idea's version 2 with bullet points, the AI write-up note and the start of its grill card.">
  <img src="docs/screenshots/14-widget.png" width="62%" alt="The medium Home Screen widget: 2 new ideas to read, with the newest titles, their channels and authors.">
</p>
<p align="center">
  <img src="docs/screenshots/15-tldr.png" width="31%" alt="An idea's TL;DR: one sentence, two key numbers, a four-step flow with icons, three points, and a bar showing 6 of 7 questions settled with the one still open.">
  <img src="docs/screenshots/16-ask.png" width="31%" alt="Ask AI about an idea: the question What are the biggest risks? and Claude's answer, drawn from the idea's grill card and comments.">
</p>
<p align="center">
  <img src="docs/screenshots/17-further.png" width="31%" alt="Grill further: eight things to focus on, with Security and Rollout chosen, and the author's own instructions: Be tough on old links in customer docs.">
  <img src="docs/screenshots/18-export.png" width="31%" alt="The Share sheet: a web link with Share link, Copy link and Turn off, and below it the export for a coding agent with Save .md file, Copy and Share text.">
</p>

> [!NOTE]
> Screenshots are rendered from the app's real interface with invented sample data: an invented team on GrillIt's real server code. The video is recorded from the real script in the Scriptable emulator, not on a phone, with the AI's answers scripted so every recording is the same.

## Highlights

- **Grilled before it's posted.** Claude or OpenAI asks one question at a time, walking the idea's decision tree, each with the answer it recommends. You tap **Accept**, write **My answer**, or **Leave open**.
- **A grill card on every post.** It lists every question and answer and counts them: the author's own, accepted AI recommendations, and still open. Open items come first, so the team knows where to push.
- **Written up from your answers.** When you finish, AI turns your answers into a post. You edit it before it goes out; the post says it started as an AI write-up.
- **Grilled against the whole channel.** Owners say what a channel is for, and every grill sends that context with the channel's other ideas, what they settled and what's still open. The AI holds the idea to the channel's purpose and points out overlaps and conflicts by name.
- **Regrill with your team.** Comments since the last version come back as questions on the next grill, named after whoever raised them. Every regrill is a new version with its own card.
- **Ideas channels.** Create one with a creator code, invite people with single-use links, promote co-owners, comment and vote. Deleting is permanent.
- **Drafts.** Leave a grill halfway and it waits at the top of the channel.
- **The idea at a glance.** Every idea opens with a TL;DR: one sentence, its key numbers, how it works step by step, and a bar showing how much is settled and what's still open. It's written once and the whole team sees it.
- **An icon for every idea.** Picked by AI when you post, the same for the whole team; tap your own idea's icon for another.
- **Grill further, your way.** Point the next questions at security, new features, cost, risks, users, technical design, rollout or success, and add your own instructions.
- **Ready for a coding agent.** Export an idea as one Markdown file that keeps what was decided, what is still open and what was only discussed apart, with an optional implementation plan.
- **Ask instead of reading.** **✦ Ask AI** answers questions about an idea from its text, grill card, comments and channel, with follow-ups. Only you see the conversation.
- **Hear the grill.** 🎙 Voice reads each question and its recommended answer aloud in a natural AI voice, then waits: you accept, leave it open, or give your own answer, typed or spoken. With a Siri shortcut, “Hey Siri, Grill my idea” carries on your grill without touching the phone.
- **See where every idea stands.** Raw at version 1, WIP from version 2, then Done when it's implemented, or Cancelled: on every card in the channel.
- **Share with a link.** Anyone with it reads the idea in a browser: no app, no account, no password. Turn it off whenever you like.
- **Answer a challenge with a grill.** On your own idea, tap **Grill this** on a teammate's comment: a short grill about that comment alone, then an answer drafted from your decisions, posted under the comment with its grill card.
- **See what changed.** Tap between an idea's versions and the changes from the one before are highlighted: words added and removed, a renamed title, new, reworded and settled questions on the grill card. **Show changes** turns it off.
- **Always portrait.** Turn the iPhone sideways and GrillIt stays upright on the phone, as if rotation were locked.
- **Never stuck on Loading.** Loading shows a small animation; after 8 seconds it offers **Try again** and **Show what's happening**, a live log of start-up, files, server and AI calls you can copy. A failure says why, at once.
- **Your team's own server.** A small Cloudflare Worker with a D1 database, deployed once from [`worker/`](worker). It never sees an AI key or a grill.
- **Widget, launch screen, settings, updates.** New ideas on the Home and Lock Screen, a branded launch screen, six palettes, and new versions offered in the app.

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

- Your team's GrillIt server address. Whoever runs it deploys [`worker/`](worker) once: about 10 minutes, on Cloudflare's free plan ([worker/README.md](worker/README.md)).
- An invite link from someone in the channel, or a creator code to start your own.
- A Claude or OpenAI API key to post. Without one you can still read, comment and vote.

## How to use it

| To… | Do this |
| --- | --- |
| Join your team | Tap the invite link you were sent, or **Join with link** and paste it |
| Start a channel | Tap the creator link, or **Create channel** and paste the code |
| Get the gist of an idea | Open it: the **TL;DR** comes first, the full idea under it. **Listen to TL;DR** reads it aloud and the speaker icon under the title (**Whole idea**) reads everything: the text, the decisions, the open questions and the comments (**Next** skips a part), each sentence highlighted as it's read. On an older idea, **✦ Write the TL;DR** makes it for everyone; the author can **Rewrite** it |
| Ask about an idea | The round **✦** button (**Ask AI**) floats over the idea while you read. Pick a suggested question or type your own, then follow up |
| Grill by voice | Turn on **🎙 Voice** at the top of a grill (or Settings › Voice). Each question and its recommendation are read aloud, then GrillIt waits for you: tap **Accept**, **My answer** or **Leave open**, or **🎤 Answer by voice** and say **accept**, **leave it open**, **repeat**, **finish**, **stop**, or just your answer. **Listen to question** reads one question without voice mode. For hands-free, set up the Siri shortcut below |
| Share an idea outside the team | Tap the share icon (an arrow out of a box) under the idea's title, then **Create a web link**. Whoever has the link reads the newest version in a browser: the text, TL;DR, status, decisions, what's still open and the author's name. **Turn off** closes the link for good. The idea's author, the owner and co-owners can do it; it needs server 1.5.0 |
| Comment or vote | Both are in the row of icons under the title: the arrows vote, and the speech bubble jumps to the comments (or opens the field when there are none yet) |
| Answer a comment with a grill | On your own idea, tap **🔥 Grill this** under a teammate's comment. The AI asks only what you need to answer it (at most 6 questions; Settings › Grilling), drafts the answer from your decisions, and you edit and **Post the answer**: it appears under the comment as a grilled answer, with its card behind **Show the grill**. Your next regrill sees the comment as answered |
| See what a regrill changed | Open an idea with more than one version and tap **v2**, **v3**…: added words are green, removed ones struck through, and the grill card marks New, Reworded, Settled and Changed questions. **Show changes** beside the versions (or Settings › Appearance) turns the highlights off |
| Say what a channel is for | Tap **What this channel is for** at the top of the channel to read it in its own sheet; owners and co-owners tap **Edit context** there (or **Say what this channel is for** while it has none). Up to 8,000 characters. Every grill in the channel uses it |
| See what's new | Pull the list down from the top until it says **Release to refresh**, or tap ↻ in the header. Not while grilling |
| Invite someone | In the channel, tap the people icon › **Invite someone**. Each link works once, for one person |
| Post an idea | **New idea**, write it roughly, **Start grilling**. Answer each question, then **Finish and write it up**, edit, and **Post** |
| Pause a grill | Just leave. It stays as a draft at the top of the channel; **Continue** picks it up |
| Grill further | On your own idea, tap **🔥** (**Grill further**) under the title. Pick what the questions should be about (security, new features, users, technical design, cost, risks, rollout, success), write your own instructions, or both. With nothing chosen, it goes through the open items and every comment since that version. Your answers become the next version. The same choice is on the write-up, before you post |
| Hand an idea to a coding agent | The same share icon, **For a coding agent**: **Save .md file**, **Copy** or **Share text**. **✦ Add an implementation plan** adds tasks and checks, drafted by AI and labelled as not reviewed |
| Undo an answer | In a grill, open **answered** and tap **Undo the last answer** |
| Hand a channel over | Make someone a co-owner. When the owner leaves, the longest-standing co-owner becomes owner |
| Mark an idea done or cancelled | Tap the status under its title (**Raw** or **WIP**) and pick **Done** or **Cancelled**. The idea's author, the owner and co-owners can. Raw and WIP follow the version by themselves, and posting a new version puts a done or cancelled idea back to WIP. A cancelled idea stays in the list, crossed out. Marking needs server 1.6.0 |
| Remove something | Authors delete their whole idea; owners and co-owners can delete any idea or comment. Deleting is permanent |

### Hands-free with Siri

One shortcut, made once, lets Siri carry on your latest grill: it reads each question with its recommendation, listens for your answer, and stops when the write-up is ready for you to check and post in GrillIt. The steps are also in **Settings › Voice › Hands-free with Siri**.

1. In **Shortcuts**, tap **+** and name the shortcut **Grill my idea**.
2. Add Scriptable's **Run Script**: script **GrillIt**, parameter `voice`, **Show When Run** off. Add **Set Variable**: *Reply* to its *Shortcut Result*.
3. Add **Repeat** (20 times). Inside it:
   - **If** *Reply* **begins with** `Done`: **Speak Text** *Reply*, then **Stop This Shortcut**. **End If**.
   - **Ask for Input**, Text, prompt *Reply*. (Asked by Siri, it's spoken and your answer is heard.)
   - **Text**: `voice ` followed by *Provided Input*.
   - **Run Script**: **GrillIt**, parameter that *Text*, **Show When Run** off. **Set Variable**: *Reply* to its *Shortcut Result*.
4. Start an idea in GrillIt (or **Grill further**, or **Grill this** on a comment), leave the app, and say **“Hey Siri, Grill my idea”**.

Siri understands the same words as **🎤 Answer by voice**: **accept** (or yes, okay, sounds good), **leave it open** (or skip, not sure), **repeat**, **finish**, **stop**; anything longer is saved as your own answer, word for word. A short "yes" accepts; "yes, but only for backend teams" is your answer. Each turn makes one AI request, so allow a few seconds per question. If iOS ends the shortcut while the AI is still thinking, your answers are saved: say it again and Siri carries on. With the iPhone locked, iOS may ask you to unlock it first. Voice understands its commands in English.

## Widget

It shows how many ideas are new across your channels since you last opened each one, with the newest titles, their channels and authors; a tap opens that idea. It is the shared [widgets](https://github.com/gadominas/app-blueprints/blob/main/blueprints/widgets.md) blueprint, so all the apps' widgets look alike.

1. Long-press the Home Screen, tap **Edit › Add Widget**, choose **Scriptable** and a size.
2. Long-press the widget, tap **Edit Widget**, set **Script** to *GrillIt* and **When Interacting** to *Run Script*.

Lock Screen widgets are added the same way under **Customize › Lock Screen**. The widget asks your server for at most 8 seconds on each refresh (Settings › Widget), and otherwise shows what the app saved last.

## AI

AI does the grilling: it picks the next question, recommends an answer, writes up your answers when you finish, and turns your team's comments into questions when you regrill. Each request carries the channel's context and its other ideas (the newest 40, their text cut to 500 characters, with what they settled and left open; both limits are in Settings › Grilling), so the AI can ask about overlaps and hold the idea to what the channel is for. It runs only while you grill; nothing runs in the background.

It also writes each idea's **TL;DR** when you post (one request; the switch is in **AI settings › What AI does**) and answers questions with **Ask AI**. A number in a TL;DR is shown only if it appears in the idea or its settled answers; the settled bar and the open question are taken from the grill card, not written by AI.

It picks an **icon** for each idea that has none, in one small request per channel (**AI settings › What AI does** turns it off), and drafts an **implementation plan** only when you add one to an export.

**Reading aloud** uses OpenAI's natural voices by default when an OpenAI key is saved, even if Claude does the grilling; OpenAI bills it by use, and **AI settings › Token usage** counts the characters. Without an OpenAI key, or if the AI voice fails, an iPhone voice reads instead. Choose in **Settings › Listening**. Siri always speaks with its own voice.

- **Your own key.** Open **Settings › AI settings**, add a [Claude](https://console.anthropic.com/settings/keys) or [OpenAI](https://platform.openai.com/api-keys) key, pick any model the key can use and tap **Test connection**.
- **Kept safe.** The key is typed into a native iOS prompt, stored in the iOS Keychain and sent only to its own provider. The app's page never sees it, and neither does your team's server.
- **You see the cost.** **AI settings › Token usage** shows tokens per day, feature (grilling, write-ups, regrilling) and model. API use is billed by the provider, separately from any chat subscription.
- **Optional to read.** Without a key you can read, comment and vote; **New idea** and **Grill further** need one.

## Settings

Tap the sliders icon at the top. Changes apply at once and are saved in `settings.json` in iCloud Drive › Scriptable › GrillIt, so updates never reset them.

| Section | What you can change |
| --- | --- |
| Appearance | Colours (Auto or six palettes), layout (Comfortable, Compact, Tiny), text size, headline font |
| You | Your name, as your team sees it in every channel |
| Connection | Test the server, copy diagnostics (no secrets in them) |
| Voice | Read questions aloud, and the Siri shortcut's steps |
| Listening | The voice that reads: ✦ AI voice (13 OpenAI voices, speech model, how it should sound) or an iPhone voice (voice, pitch), speed, and Test the voice |
| Updates | Offer new versions, check now, start-up log |
| AI | Keys, models and token usage |
| Server, Grilling, Feed, Widget | The server address, request time limit, questions per grill, longest answer kept, ideas loaded per channel, widget refresh, each with Reset |
| Built with | The shared blueprints this app follows (read-only) |

## Updates and what's new

GrillIt checks this repository for a new version each time it opens. When one is out, a sheet shows its three best features with **Update now** and **Later**; Later hides the offer for two days. Your data and settings are kept. Every release is in [CHANGELOG.md](CHANGELOG.md). The server in [`worker/`](worker) is updated separately, by whoever runs it.

## Privacy and security

- Drafts, settings and what the server last said are kept in iCloud Drive › Scriptable › GrillIt, or on the iPhone when iCloud isn't used.
- Grill sessions stay on your iPhone. Your team's server receives only what you post: the idea, its grill card, comments and votes.
- Your identity is a secret made on your iPhone and kept in its Keychain; the server stores only its hash. No email, no password. Invite links and creator codes are stored as hashes too, and work once.
- A TL;DR and an icon are stored on your team's server with the idea. An exported file goes only where you save or share it. Questions you ask with Ask AI, and their answers, stay in the open app: they go only to your AI provider, with the idea, its card, comments and the channel's context, and are gone when you close GrillIt.
- With the ✦ AI voice, the text being read goes to OpenAI with your own key; with an iPhone voice it stays on the phone. Dictation and Siri are Apple's, so what you say may be processed by Apple; GrillIt gets only the text, and saves it as your answer. No audio is stored or sent by GrillIt.
- When you grill, the channel's context and its other ideas go to your AI provider with your idea; when you regrill, your teammates' comments do too. All of it is sent as quoted data, never as instructions, and only to the provider of the person grilling.
- Two things use your key without a tap: the TL;DR after you post, and icons, which send the titles and the start of the text of ideas that have none when you open a channel. Each has a switch in **AI settings › What AI does**.
- Adding a plan to an export sends the idea, its decisions, its discussion and the channel's context to your AI provider.
- A web link exists only after someone taps **Create a web link**. Its code is random (12 letters and digits) and is the only key: anyone who gets the link can read the idea until it is turned off or the idea is deleted. The page has no scripts or tracking, asks search engines not to index it, and leaves out comments, votes and the channel. A question can still name the teammate who raised it, so read the card before you share.
- AI keys stay in the iOS Keychain and are only sent to their own provider.
- The update check only downloads `releases.json` from this repository.

## How it works

`GrillIt.js` is the whole app: a WebView interface and a Scriptable side that talks to the AI and to the server. Every grill turn is one request to your AI provider with the idea and the answers so far; the reply is one question and its recommended answer, or "done". The server is a Cloudflare Worker with a D1 database ([schema](worker/schema.sql), [API](worker/README.md#api)): it checks each request's device secret against its hash and the member's role, and recounts every grill card itself.

## Troubleshooting

| Problem | Try this |
| --- | --- |
| "Set the server address in Settings › Connection first" | Ask whoever runs your team's server for its address and paste it under Settings › Server |
| "This invite was already used, revoked or never existed" | Invite links work once. Ask for a new one |
| No **New idea** button | Add a Claude or OpenAI key in Settings › AI settings |
| A grill stops with "That didn't work" | Tap **Try again**; check the key with **Test connection** in AI settings |
| It stays on Loading | After 8 seconds, tap **Try again**. **Show what's happening** (also in Settings › Updates) shows each step live; **Copy log** and send it to whoever runs your server |
| The widget says "Updated …" in amber | It couldn't reach the server lately; open GrillIt once |

## Built with

- **[Scriptable](https://scriptable.app)** by Simon Støvring: one JavaScript file, a WebView for the interface.
- **[app-blueprints](https://github.com/gadominas/app-blueprints)**: the shared in-app updates, settings, AI configuration, launch screen, widgets, pull to refresh, read aloud and sound with the Ring/Silent switch on that every one of these apps uses, so they look and behave alike. **Settings › Built with** lists the versions; [docs/BLUEPRINTS.md](docs/BLUEPRINTS.md) adds the deviations.
- **[Cloudflare Workers and D1](https://developers.cloudflare.com/d1/)** for the team server, and **Claude** or **OpenAI** for the grilling, with your own key.

Maintainers: release notes live in [`releases.json`](releases.json); see [docs/RELEASING.md](docs/RELEASING.md). Screenshots are regenerated with [repo-site](https://github.com/gadominas/app-blueprints/tree/main/repo-site) from [`docs/site/scenario.js`](docs/site/scenario.js).

## Disclaimer

AI recommendations are suggestions, not decisions: the author answers every question and edits every post. Your team's server is run by your team, on its own Cloudflare account; check that posting work ideas there fits your organisation's rules.

A personal project, provided as is, without warranty. Not affiliated with Anthropic, OpenAI or Cloudflare.

## More apps like this

<p>
  <a href="https://github.com/gadominas/StravaFeed"><img src="https://raw.githubusercontent.com/gadominas/StravaFeed/main/docs/icon-1024.png" width="44" alt="Strava Daily Digest"></a>&nbsp;
  <a href="https://github.com/gadominas/BlogPulse"><img src="https://raw.githubusercontent.com/gadominas/BlogPulse/main/docs/icon-1024.png" width="44" alt="BlogPulse"></a>&nbsp;
  <a href="https://github.com/gadominas/VisionX"><img src="https://raw.githubusercontent.com/gadominas/VisionX/main/docs/icon-1024.png" width="44" alt="VisionX"></a>&nbsp;
  <a href="https://github.com/gadominas/Go2FGym"><img src="https://raw.githubusercontent.com/gadominas/Go2FGym/main/docs/icon-1024.png" width="44" alt="Go2FGym"></a>&nbsp;
  <a href="https://github.com/gadominas/Tamo-"><img src="https://raw.githubusercontent.com/gadominas/Tamo-/master/docs/icon-1024.png" width="44" alt="Dienynas+"></a>&nbsp;
  <a href="https://github.com/gadominas/Reading-Stars"><img src="https://raw.githubusercontent.com/gadominas/Reading-Stars/main/docs/icon-1024.png" width="44" alt="Reading Stars"></a>
</p>

<sub>Strava Daily Digest · BlogPulse · VisionX · Go2FGym · Dienynas+ · Reading Stars, all single-file Scriptable apps built on the same blueprints.</sub>

## License

No license has been chosen yet, so default copyright applies: ask before reusing the code.
