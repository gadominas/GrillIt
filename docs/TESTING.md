# Testing GrillIt

The app follows the app-blueprints [testing recipe](https://github.com/gadominas/app-blueprints/blob/main/recipes/testing.md): the real script runs in Node with Scriptable's APIs replaced by stand-ins, and its server is the real Worker (`worker/src/index.js`) on an in-memory SQLite database (`tests/fixtures.js`).

```sh
# app-blueprints checked out next to this repository
(cd ../app-blueprints/testkit && npm ci)
node ../app-blueprints/testkit/bin/run.js        # lint, the blueprint packs, tests/cases
node worker/test/run.mjs                         # the Worker alone: 99 checks (Node 22+)
```

| Scenario | What it covers |
| --- | --- |
| Packs | safe-startup, stability-patterns, in-app-updates, widgets, settings |
| 01 team flow | On two iPhones: create a channel from a creator link, set its context, invite through the share sheet, grill (accept, own answer) with the context in the request, post the AI write-up, join without a key, comment, grill the comment and post a grilled answer under it, regrill with the comment as a question (and as answered), grill a second idea against the first, the widget's unread count |
| 05 comment grill, older server | Grill this with a 1.1 server: GrillIt says the server needs updating, and makes no AI call |
| 06 comment grill, nothing to ask | The AI says done at once: the author is asked to confirm its answer, and it posts with a one-question card |
| 07 stuck answer posts | An answer left at review with no question by 1.5.0 posts as written, edits kept, the answer on its card |
| 08 voice | 🎙 Voice reads the question, why and the recommendation, then stops: dictation never opens by itself. 🎤 takes "Accept." and an own answer word for word; the next question is read and waits again; the write-up being ready is said; voice mode is remembered |
| 09 voice by hand | 🔊 reads without listening; 🎤 listens once; "say that again" repeats and stops; "leave it open"; silence answers nothing and says so |
| 10 Siri | The shortcut's turns as Shortcuts runs: no key ends it; "voice" reads the waiting question without a window; "yes" accepts; "repeat that"; the last answer ends with the write-up ready; asked again, it says so |
| 11 TL;DR and Ask AI | Posting writes the TL;DR for the team; an invented number is dropped; AI text is escaped; questions carry the idea, card, comments and channel as quoted data; follow-up, failure and Try again; a teammate without a key reads it |
| 12 TL;DR, older server | Switch off: no request on posting; written by hand it stays on this iPhone, says so, and survives a refresh |
| 13 read aloud | The AI voice by default with an OpenAI key; read to the end it stops, without dictation; TL;DR and full idea marked in place; player, text view, pause, stop; a failed AI voice carries on with the iPhone's; Settings › Listening; characters counted |
| 14 icon, focus, export | The icon is picked after posting, shared, and can be changed; the focus and the author's instructions reach the AI, the grill and the card; the Markdown keeps decided, open and discussed apart; the plan is optional and labelled; Copy gives what is shown |
| 15 web link | The Share sheet shares nothing until asked and says what stays private; the link opens the idea without an account; the same link next time; two taps turn it off; an older server is named |
| 16 status | Raw at version 1, WIP from version 2; Done and Cancelled by hand, for everyone; a new version is WIP again; the Markdown and the AI know; a cancelled idea is crossed out, not hidden; an older server is named and the old status comes back |
| 02 older server | The 1.1 app with a 1.0 server (no `/brief`): grilling works, without the channel's ideas, and says so |

Screenshots and the intro video come from `docs/site/` (repo-site): `scenario.js` and `seed.js` for the cards, `video.js` for the video, recorded with repo-site's `record-video.js` and `video-card.js`.
