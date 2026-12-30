# Changelog

All notable changes to GrillIt. Generated from `releases.json`; edit that file, not this one.

## 1.13.0 (2026-12-30): Where every idea stands

- 🚦 **A status on every card**: Raw for a first version, WIP from the second: it follows the version, so there's nothing to update.
- ✅ **Mark it Done**: When an idea is implemented, tap its status and pick Done. Your whole team sees it.
- ✖️ **Cancel without deleting**: A cancelled idea stays in the list, crossed out. A new version brings it back to work.

**Changes**

- The status is also on the web link's page and in the export for coding agents
- The AI knows which other ideas in the channel are done or cancelled
- Done and Cancelled need the 1.6.0 server: re-run worker/deploy.sh

## 1.12.0 (2026-12-30): Share with a link

- 🔗 **Ideas anyone can read**: Make a short web link: whoever has it reads the idea in a browser, without GrillIt or a password.
- 🎙 **Voice waits for you**: It reads the question and the suggestion, then stops. You accept, answer or leave it open.
- 🔒 **Turn a link off**: Two taps close it for good. Comments, votes and your channel are never on the page.

**Changes**

- The share icon under an idea now holds both the web link and the export for coding agents
- Dictation opens only when you tap 🎤; the Listen for my answer setting is gone
- Web links need the 1.5.0 server: re-run worker/deploy.sh

## 1.11.0 (2026-12-28): Always upright

- 📱 **Always upright**: Turn your iPhone or iPad sideways and GrillIt stays upright in your hand, as if rotation were locked.
- 📌 **Sheets stay put sideways**: With the phone sideways, an open sheet and the bars at the bottom no longer drift when you scroll.
- 🔖 **Your place is kept**: Turn the phone and turn it back: you're at the same spot on the page.

**Changes**

- Sheets keep their full height sideways, and the header and bottom bar clear the notch and the home indicator
- On an iPad in Split View or Slide Over, a window that is already tall is left as it is
- The keyboard, iOS prompts and the share sheet still turn with the phone: iOS draws those

## 1.10.1 (2026-12-23): One compact row

- 🔥 **Icons in one line**: Grill further, vote, comments, listen, export and delete now share a single slim row.
- ✦ **A smaller Ask AI**: The floating button is a round icon, so it covers less of what you read.
- 📖 **More of the idea on screen**: The TL;DR starts higher, right under the row of icons.

**Changes**

- The comments icon opens the field when nobody has commented yet
- Delete still asks: the icon turns into Confirm before the second tap

## 1.10.0 (2026-12-23): Everything within reach

- 🔥 **Actions at the top**: Grill further and the vote sit right under the title, so you never scroll to the end for them.
- ✦ **Ask AI floats along**: The button stays on screen while you read, and moves up when something is read aloud.
- 💬 **Straight to the comments**: One tap takes you to them. On a teammate's idea, Comment opens the field right away.

**Changes**

- Whole idea, Export and Delete are in the same row under the title
- With the Larger text size, that row becomes two, so no label is cut

## 1.9.0 (2026-12-23): From idea to code

- 🎨 **An icon for every idea**: AI picks one when you post, and for the ideas you already have. Tap your own to get another.
- 🔥 **Grill further, your way**: Focus the next questions on security, new features, cost and more, or write your own instructions.
- 🤖 **Export for coding agents**: One Markdown file with what's decided, what's open and the discussion, plus an optional implementation plan.

**Changes**

- Whole idea reads the decisions, open questions and comments too
- Grill further replaces Regrill: with nothing chosen it does the same
- Needs the 1.4.0 server to share icons (re-run worker/deploy.sh); with an older one they stay on your iPhone

## 1.8.0 (2026-12-23): A natural voice

- 🎧 **Natural AI voices**: Questions are now read by OpenAI's voices when you have an OpenAI key. Pick from 13 in Settings › Listening.
- 🖍️ **Follow along**: Each sentence lights up as it's read, with a player to pause, jump, or show the whole text.
- 📖 **Listen to ideas too**: Listen to TL;DR for the gist, or Full idea for everything.

**Changes**

- Settings › Listening: voice engine, voice, speech model, how it should sound, and speed
- Without an OpenAI key, or if the AI voice fails, an iPhone voice reads instead

**Fixes**

- Saying "stop" left the grill showing Listening

## 1.7.0 (2026-12-23): The idea at a glance

- ⚡ **A TL;DR on every idea**: One sentence, key numbers, how it works step by step, and what's still open. The full idea is right below.
- 💬 **Ask AI about an idea**: Ask instead of reading: answers come from the idea, its grill card, comments and channel. Only you see them.
- 👥 **Written once, for everyone**: Posting writes the TL;DR for the whole team, even teammates without an AI key. 🔊 Listen reads it aloud.

**Changes**

- AI settings › What AI does: Write a TL;DR when I post
- Needs the 1.3.0 server to share TL;DRs (re-run worker/deploy.sh); with an older one they stay on your iPhone

## 1.6.0 (2026-12-23): Grill by voice

- 🎙 **Questions read aloud**: Turn on 🎙 Voice: each question and its recommended answer are read out, even with the Ring/Silent switch on.
- 🎤 **Answer by speaking**: Say accept, leave it open, or your own answer; repeat, finish and stop work too.
- 🗣️ **Hey Siri, Grill my idea**: A Siri shortcut carries on your grill without touching the phone. Settings › Voice shows how to set it up.

**Changes**

- 🔊 Read aloud and 🎤 Answer by voice under every question
- Settings › Voice: read questions aloud, listen for my answer, and the Siri shortcut's steps

## 1.5.2 (2026-12-03): Pull to refresh, up to date

- 🔄 **Same pull, same words**: Pull down at the top of a screen to refresh, exactly as before: Pull to refresh, Release to refresh, Refreshing…
- 🧩 **In step with the other apps**: The pull follows the newest shared design, the one the other apps use, so it behaves the same everywhere.
- ✅ **Nothing else changes**: Grills, channels, the widget and your server work exactly as before.

**Changes**

- Pull to refresh 1.1.0: the pill's three labels come from o.text, in English by default; GrillIt keeps the default

## 1.5.1 (2026-11-30): Answers always post

- ✅ **Your answer posts**: An answer the AI wrote without asking you anything couldn't be posted. It now posts as written, edits kept.
- 🔥 **Always at least one question**: When the AI finds nothing to ask, you confirm the answer it would give, or write your own.
- 🧾 **Honest cards**: The confirmation is on the answer's grill card, so the team sees what you decided.

**Fixes**

- Grill this on a comment could reach the answer with 0 questions when the idea's card already covered it, and Post then failed with "Answer at least one question first"
- A new idea's grill could end the same way when the AI found nothing to ask

## 1.5.0 (2026-11-29): Answer a challenge with a grill

- 🔥 **Grill this, on a comment**: On your own idea, tap Grill this under a teammate's comment: a short grill about that challenge alone.
- 💬 **A grilled answer, under the comment**: The AI drafts your answer from your decisions; you edit it and post it, with its grill card one tap away.
- 🧠 **Regrills know what's answered**: The next regrill sees which comments you already answered, and doesn't ask them again.

**Changes**

- Settings › Grilling: questions when grilling a comment, at most 6
- Needs the 1.2.0 server (re-run worker/deploy.sh); with an older one, GrillIt says so before any AI call

## 1.4.0 (2026-11-29): See what changed

- 🟩 **Changes between versions**: Tap from version to version: words added in green, removed ones struck through, and a renamed title.
- 🧩 **The grill card, compared**: New, Reworded, Settled and Changed questions are marked, with what they said before.
- 🎚️ **Show changes, on or off**: One switch beside the versions (or in Settings › Appearance), remembered.

**Fixes**

- A regrill's card kept only its own questions; it now carries over every earlier decision the regrill didn't revisit, so a new version's card is the whole picture

## 1.3.0 (2026-11-29): Never stuck on Loading

- ⏳ **Loading you can see through**: A small animation while it loads; after 8 seconds, Try again and Show what's happening. A failure says why, at once.
- 🧾 **What's happening, live**: A log of start-up, files, server and AI calls as they happen, with Copy, from any slow screen or Settings.
- 📱 **Always portrait**: Turn the iPhone sideways and GrillIt stays upright on the phone, as if rotation were locked.

**Changes**

- A channel's context sits behind a What this channel is for button and opens in its own sheet to read and scroll; owners edit it from there
- Start-up reads its three files side by side, so a slow iCloud no longer stacks up to 30 seconds

**Fixes**

- A channel or idea that failed to load stayed on Loading… until GrillIt was restarted

## 1.2.0 (2026-11-29): Pull to refresh

- ⬇️ **Pull down to refresh**: Pull the channel list or a channel down from the top to load the latest ideas and comments.
- 🔄 **It tells you when to let go**: Release to refresh appears once you've pulled far enough; let go sooner and nothing happens.
- 🧘 **Never in the way**: It doesn't start while you're grilling, over a sheet, or when you swipe sideways.

## 1.1.2 (2026-11-29): Update a channel's context

- ✏️ **Edit, right where you read it**: Owners and co-owners get Edit on the context at the top of the channel.
- 🧭 **Its own editor**: A full-height editor for what the channel is for, with a character count, Save and Remove.
- ⚙️ **Easier to find**: The people icon now reads as Channel settings, with the context first and Edit context under it.

## 1.1.1 (2026-11-29): Room for the whole story

- 📝 **Channel context up to 8,000 characters**: Four times as much as before: purpose, scope, constraints and background, all sent with every grill.
- ↕️ **An editor that grows**: The context box starts taller, grows as you type, and counts characters against the limit.
- 🛰️ **Tells you if the server cut it**: With a server older than 1.1.1, GrillIt says how much was kept and that a redeploy lifts the limit.

**Changes**

- Needs the 1.1.1 server for contexts over 2,000 characters (re-run worker/deploy.sh)

## 1.1.0 (2026-11-29): Grilled against the whole channel

- 🧭 **Say what a channel is for**: Owners write the channel's context once; it shows at the top of the channel and goes with every grill.
- 🔗 **Grilled against every idea in it**: The AI reads the channel's other ideas, what they settled and what's open, and asks about overlaps and conflicts by name.
- 💬 **A comment box that feels right**: One rounded box with a send button inside, that grows as you type; and a little more room under the top bar.

**Changes**

- Settings › Grilling: how many of the channel's ideas the AI reads (40) and how much of each (500 characters)
- The grill says what the AI knows: the channel's context and how many other ideas
- Needs the 1.1.0 server for context and channel ideas (re-run worker/deploy.sh); with an older server, grilling works as before

## 1.0.2 (2026-11-29): Your iPhone is recognised by the server

- 🔑 **Signs in to your server**: GrillIt now sends this iPhone's key with every request, so channels, creator links and invites work instead of ending in "Unknown device".
- 🚀 **One-command server setup**: Whoever runs the server deploys it with worker/deploy.sh: a step-by-step wizard for Cloudflare that is safe to run again.
- 🔥 **Everything else as before**: Your drafts, settings and keys are kept; this iPhone registers once more on its next request.

**Changes**

- worker/deploy.sh: a nine-step deploy wizard (sign-in, D1 database, schema, deploy, admin token, health check, rate-limit rule, first creator code, server address)

**Fixes**

- Every server request went out without its Authorization header: Scriptable's req.headers returns a copy, so adding the device secret to it was lost and the server answered 401 "Unknown device"
- The tests' D1 stand-ins now accept reused and out-of-order ?NNN parameters, as D1 does; node:sqlite rejected them and channel creation crashed in tests only

## 1.0.1 (2026-11-29): Settings look like every other app

- 🎨 **Colour swatches fixed**: Settings › Appearance shows its colour tiles, with their accent dot and a ring on the one you picked, as in the sister apps.
- ✅ **Checked from now on**: The shared tests now compare Settings with the blueprint, so the look can't drift again unnoticed.
- 🔥 **Everything else as before**: Your channels, drafts, settings and keys are kept.

**Fixes**

- Appearance's colour swatches lost five style rules in 1.0.0 and showed as bare squares with large labels

## 1.0.0 (2026-11-29): Get your ideas grilled

- 🔥 **Grilled before it's posted**: AI asks one hard question at a time, each with a recommended answer you accept, replace or leave open.
- 👥 **Ideas channels**: Create a channel with a creator code, invite your team with single-use links, comment and vote.
- ↻ **Regrill with your team**: Comments become questions on the next grill; every regrill is a new version with its own card.
