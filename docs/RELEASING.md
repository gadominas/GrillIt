# Releasing GrillIt

Every change reaches phones through in-app updates (app-blueprints › in-app-updates), so a release is three small steps.

1. **Script:** bump `const VERSION = '…';` in `GrillIt.js`; update the `BLUEPRINTS` block if a blueprint changed, then `node ../app-blueprints/tools/about.js --write GrillIt.js`.
2. **Tests:** `node ../app-blueprints/testkit/bin/run.js` (lint, packs, scenarios) and `node worker/test/run.mjs` all pass.
3. **Release notes:** add the version at the top of `releases.json` with three user-facing highlights, run `node tools/changelog.js`.

Commit the script first and `releases.json` last, so no phone is offered a version whose script isn't there yet. Then tag the last commit (`git tag -a 1.0.1 -m "GrillIt 1.0.1"`) and push the tag: native builds pin to it.

A server change (`worker/`) ships separately: `wrangler deploy` from `worker/`. Keep it backwards compatible with the last app version still in use, and apply schema changes with `wrangler d1 execute grillit --remote --file=…` before deploying code that needs them.
