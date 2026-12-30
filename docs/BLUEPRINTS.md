# Blueprints

This app follows the shared blueprints in https://github.com/gadominas/app-blueprints.
The script's `BLUEPRINTS` block is the source of truth; this table mirrors it and adds deviations.

| Blueprint | Version | Since app version | Deviations |
| --- | --- | --- | --- |
| [stability-patterns](https://github.com/gadominas/app-blueprints/blob/stability-patterns-v1.0.2/blueprints/stability-patterns.md) | 1.0.2 | 1.0.0 | none |
| [in-app-updates](https://github.com/gadominas/app-blueprints/blob/in-app-updates-v1.1.1/blueprints/in-app-updates.md) | 1.1.1 | 1.0.0 | none |
| [settings](https://github.com/gadominas/app-blueprints/blob/settings-v2.0.1/blueprints/settings.md) | 2.0.1 | 1.0.0 | App sections are **You** (display name) and **Connection** (server status, device, diagnostics); the server address itself is a `text` tunable in the **Server** group, so it gets Reset like every other tunable |
| [ai-configuration](https://github.com/gadominas/app-blueprints/blob/ai-configuration-v1.0.2/blueprints/ai-configuration.md) | 1.0.2 | 1.0.0 | Two jobs run by themselves, each with its switch in **What AI does**: `autoTldr` (a TL;DR after posting) and `autoIcons` (icons for ideas without one, when a channel is opened and after posting). Feature tags: `grill`, `regrill`, `grill-rewrite`, `grill-comment`, `grill-comment-reply`, `tldr`, `ask`, `speech`, `icon`, `plan`, `test` |
| [launch-screen](https://github.com/gadominas/app-blueprints/blob/launch-screen-v1.0.2/blueprints/launch-screen.md) | 1.0.2 | 1.0.0 | The Pop part is a flame path rather than a circle; the Detail part is the flame's core |
| [widgets](https://github.com/gadominas/app-blueprints/blob/widgets-v1.2.1/blueprints/widgets.md) | 1.2.1 | 1.0.0 | `widgetModel()` asks the server for at most `widgetFetchBudget` seconds (default 8), like BlogPulse's scan, and never registers the device or writes the app's files |
| [ai-invitation](https://github.com/gadominas/app-blueprints/blob/ai-invitation-v1.2.2/blueprints/ai-invitation.md) | 1.2.2 | 1.0.0 | `window.canInvite()` holds the invitation while a grill is on screen |
| [audio-playback](https://github.com/gadominas/app-blueprints/blob/audio-playback-v1.0.2/blueprints/audio-playback.md) | 1.0.2 | 1.6.0 | Since 1.8.0 its helpers come with the read-aloud snippet. The session is given up (`audioOff()`) before dictation, which needs the microphone |
| [read-aloud](https://github.com/gadominas/app-blueprints/blob/read-aloud-v1.2.4/blueprints/read-aloud.md) | 1.2.4 | 1.8.0 | Without the optional reader and page fetching (ideas are already in the app). Kinds: `question` (new, orange **QUESTION** label), `tldr`, `article` (labelled **WHOLE IDEA**: text, decisions, open questions and comments, as items **Next** can skip), `test`. **The AI voice is the default when an OpenAI key is saved** (`speechEngine()`); the blueprint starts with the iPhone voice. Voice mode reads a question and stops: since 1.12.0 it no longer opens dictation, so `speak()` is the blueprint's again. `stopSpeaking()` re-renders the view it read in place. The progress bar follows the portrait lock. The Listen button for the whole idea is a bare speaker icon in the idea's icon row (the owner asked for icons only); VoiceOver and the player still name what is read |
| [pull-to-refresh](https://github.com/gadominas/app-blueprints/blob/pull-to-refresh-v1.1.0/blueprints/pull-to-refresh.md) | 1.1.0 | 1.5.2 | First app on the blueprint (1.2.0). 1.5.2: on 1.1.0, whose `o.text` GrillIt leaves out, so the pill speaks the default English. Starts on the same screens as the header's ↻ (not while grilling). 1.3.0: `atTop()` reads `window.__scrollTop()` and touches go through `window.__touchPoint()` when the page provides them, so it keeps working while GrillIt holds portrait with the phone sideways (the body is then the scroller and touches arrive turned), never over the launch screen, the update offer, the AI invitation or a sheet; refreshes the channels plus the open channel and idea, as ↻ does; the Scriptable side's `refresh` now answers the request so the pill goes when the new state is in |
| [portrait-only](https://github.com/gadominas/app-blueprints/blob/portrait-only-v1.0.0/blueprints/portrait-only.md) | 1.0.0 | 1.11.0 | First app on the blueprint (its Always portrait since 1.3.0 is where it came from). 1.11.0: the old head script, CSS and hand-turned touches (`__touchPoint`, the seek bar) replaced by `PORTRAIT_HEAD`; fixed parts no longer scroll away sideways |

## Recipes

| Recipe | Version | Since app version | Deviations |
| --- | --- | --- | --- |
| [safe-startup](https://github.com/gadominas/app-blueprints/blob/safe-startup-v1.1.0/recipes/safe-startup.md) | 1.1.0 | 1.0.0 | Data files: `cache.json` (what the server last said), `drafts.json` (unfinished grills), `usage.json`, read side by side (1.3.0) so slow iCloud waits don't add up. The start-up log is also live in the page ("What's happening", with Copy), and every loading state offers Try again after 8 s |
| [portable-bridge](https://github.com/gadominas/app-blueprints/blob/portable-bridge-v1.0.0/recipes/portable-bridge.md) | 1.0.0 | 1.0.0 | none |
| [testing](https://github.com/gadominas/app-blueprints/blob/testing-v1.3.0/recipes/testing.md) | 1.3.0 | 1.6.0 | Dictation answers (1.3.0) were added for GrillIt 1.6.0's voice scenarios (08, 09); scenario 10 drives the Siri shortcut as separate Shortcuts runs. The settings pack's look check (1.2.3) was found in GrillIt 1.0.0 and passes. The app's service fixture is the real Worker (`worker/src/index.js`) on an in-memory SQLite database |

## Not yet a blueprint

**shared-backend 0.1.0 (draft).** The device secret in the Keychain, one `apiCall` for every server request, single-use invite links that open the app, roles, and the Worker with D1. It isn't in the `BLUEPRINTS` block because app-blueprints doesn't have it yet; GrillIt 1.0.0 is meant to become its reference implementation. Usage analytics is not applied.
