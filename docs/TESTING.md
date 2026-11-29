# Testing GrillIt

The app follows the app-blueprints [testing recipe](https://github.com/gadominas/app-blueprints/blob/main/recipes/testing.md): the real script runs in Node with Scriptable's APIs replaced by stand-ins, and its server is the real Worker (`worker/src/index.js`) on an in-memory SQLite database (`tests/fixtures.js`).

```sh
# app-blueprints checked out next to this repository
(cd ../app-blueprints/testkit && npm ci)
node ../app-blueprints/testkit/bin/run.js        # lint, the blueprint packs, tests/cases
node worker/test/run.mjs                         # the Worker alone: 39 checks (Node 22+)
```

| Scenario | What it covers |
| --- | --- |
| Packs | safe-startup, stability-patterns, in-app-updates, widgets, settings |
| 01 team flow | On two iPhones: create a channel from a creator link, invite through the share sheet, grill (accept, own answer), post the AI write-up, join without a key, comment, regrill with the comment as a question, the widget's unread count |

Screenshots and the intro video come from `docs/site/` (repo-site): `scenario.js` and `seed.js` for the cards, `video.js` for the video, recorded with repo-site's `record-video.js` and `video-card.js`.
