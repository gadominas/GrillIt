# Changelog

All notable changes to GrillIt. Generated from `releases.json`; edit that file, not this one.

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
