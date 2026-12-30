// Screenshot scenario for GrillIt (repo-site, app-blueprints).
//
//   node ../app-blueprints/repo-site/tools/capture.js .            # every card
//   node ../app-blueprints/repo-site/tools/capture.js . --only=01-feed
//
// Each shot runs GrillIt's real script against GrillIt's real server code (worker/src/index.js) on an in-memory
// SQLite database filled with an invented team (docs/site/seed.js). Grills in progress are seeded as drafts, so the
// AI is never called. Nothing reaches the internet.
'use strict';
const fs = require('fs');
const path = require('path');
process.env.TZ = 'Europe/Vilnius';   // widget runs format times in Node: the scenario's time zone
const { seed, ME, CH, CONTEXT, H, D } = require('./seed');

const NOW = Date.UTC(2026, 10, 26, 6, 12);   // Thursday 26 November 2026, 08:12 in Vilnius (UTC+2)
const SERVER = 'https://grillit.example-team.workers.dev';
const ICLOUD = '/var/mobile/Library/Mobile Documents/iCloud~dk~simonbs~Scriptable/Documents';
const APPDIR = ICLOUD + '/GrillIt';
const MODEL = 'claude-haiku-5-5';
const REPO = path.join(__dirname, '..', '..');

// The Worker, imported once (it's an ES module), run against this shot's database
let workerP = null;
const worker = () => workerP || (workerP = import(path.join(REPO, 'worker', 'src', 'index.js')).then((m) => m.default));
// D1 accepts ?NNN reused or out of order (as SQLite does); node:sqlite does not, so rewrite each to a plain ? in order,
// as worker/test/run.mjs does. A bare ? takes the next number after the largest so far, as in SQLite.
const norm = (q, a) => { let max = 0; const args = []; const out = q.replace(/\?(\d*)/g, (_, n) => { const i = n ? +n : max + 1; max = Math.max(max, i); args.push(a[i - 1]); return '?'; }); return [out, args]; };
function d1(sql) {
  const exec = (q, a, how) => { const [nq, na] = norm(q, a); return sql.prepare(nq)[how](...na); };
  return {
    prepare(q) {
      const st = { args: [], bind(...a) { st.args = a; return st; },
        first: async () => { const r = exec(q, st.args, 'get'); return r ? { ...r } : null; },
        all: async () => ({ results: exec(q, st.args, 'all').map((r) => ({ ...r })) }),
        run: async () => ({ meta: { changes: Number(exec(q, st.args, 'run').changes) } }) };
      return st;
    },
    async batch(sts) { sql.exec('BEGIN'); try { for (const s of sts) await s.run(); sql.exec('COMMIT'); } catch (e) { sql.exec('ROLLBACK'); throw e; } },
  };
}
function serverRoute(sql) {
  const env = { DB: d1(sql), ADMIN_TOKEN: 'demo-admin', SCRIPT_NAME: 'GrillIt' };
  return { match: SERVER, respond: async (req) => {
    const w = await worker();
    const h = req.headers || {};
    const auth = h.Authorization || h.authorization;
    const res = await w.fetch(new Request(req.url, { method: req.method || 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, auth ? { Authorization: auth } : {}), body: req.body || undefined }), env);
    return { status: res.status, body: await res.text(), contentType: 'application/json' };
  } };
}

// ── This iPhone's saved state ──
const dayKey = (t) => { const d = new Date(t + 2 * H); return d.toISOString().slice(0, 10); };
function usage() {
  const days = {};
  const per = [0, 18, 9, 0, 31, 22, 4, 0, 12, 27, 35, 8, 19, 24];
  per.forEach((k, i) => { if (k) days[dayKey(NOW - (13 - i) * D)] = { calls: Math.round(k / 3), in: k * 1400, out: k * 260 }; });
  const tot = Object.values(days).reduce((a, x) => ({ calls: a.calls + x.calls, in: a.in + x.in, out: a.out + x.out }), { calls: 0, in: 0, out: 0 });
  const part = (f) => ({ calls: Math.round(tot.calls * f), in: Math.round(tot.in * f), out: Math.round(tot.out * f) });
  return { since: NOW - 30 * D, p: { anthropic: Object.assign({}, tot, {
    models: { [MODEL]: tot },
    features: { grill: part(0.62), 'grill-rewrite': part(0.21), regrill: part(0.15), test: part(0.02) }, days }) } };
}
const settings = (extra = {}) => Object.assign({
  cfg: { serverUrl: SERVER }, displayName: 'Alex Kim', channel: CH.platform, aiProvider: 'anthropic', checkUpdates: true,
  theme: 'auto', density: 'comfortable', font: 'sans', textSize: 1,
  lastSeen: { [CH.platform]: NOW - 5 * H, [CH.onboarding]: NOW - 26 * H, [CH.hack]: NOW - 1 * H },
  aiInvite: { off: true },
  models: { anthropic: { at: NOW - 2 * D, list: [{ id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5' }, { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5' }, { id: 'claude-opus-5-5', name: 'Claude Opus 5.5' }] } },
}, extra);
const cache = () => ({ at: NOW - 20 * 60e3, feeds: {}, ideas: {}, channels: [
  { id: CH.platform, name: 'Platform ideas', role: 'owner', memberId: 'm-platform-alex', recent: [] },
  { id: CH.onboarding, name: 'Customer onboarding', role: 'member', memberId: 'm-onboarding-alex', recent: [] },
  { id: CH.hack, name: 'Hack week 2026', role: 'coowner', memberId: 'm-hack-alex', recent: [] }] });

// ── Grills in progress (drafts.json) ──
const it = (branch, q, src, a, rec) => ({ q, why: '', rec: rec || a, a: src === 'open' ? '' : a, src, branch, raisedBy: '' });
const BUDDY = {
  id: 'd-buddy', ch: CH.platform, ideaId: null, version: 1, title: 'Pair every new joiner with a buddy for their first month',
  body: 'New engineers take weeks to find their way around our services. A buddy from another team for the first month would answer the small questions nobody writes down.',
  items: [it('Users', 'Who gets a buddy: every new joiner, or engineers only?', 'accepted', 'Engineers first, for two hiring cohorts; widen if it works.'),
          it('Cost', 'How much of the buddy\'s time does it take?', 'own', 'An hour a week for four weeks, booked as onboarding time.'),
          it('Matching', 'Same team or another team?', 'open', '', 'Another team, so the joiner learns how the pieces fit.')],
  current: { q: 'How will you know the buddy month worked?', why: 'Without a measure, the pilot can\'t end in a decision.',
    rec: 'Compare time to first merged change and a three-question survey at day 30 with the last two cohorts.', branch: 'Success', raisedBy: '' },
  state: 'asking', error: '', rewrite: null, prev: null, provider: 'anthropic', model: MODEL, createdAt: NOW - 40 * 60e3, updatedAt: NOW - 6 * 60e3,
  brief: { name: 'Platform ideas', context: CONTEXT, ideas: [{ id: 'idea-ci-cache' }, { id: 'idea-tokens' }, { id: 'idea-wiki' }, { id: 'idea-oncall' }], total: 4, at: NOW - 40 * 60e3 },
};
const REVIEW = Object.assign({}, BUDDY, {
  id: 'd-review', state: 'review', current: null,
  items: BUDDY.items.concat([it('Success', 'How will you know the buddy month worked?', 'accepted', 'Compare time to first merged change and a three-question survey at day 30 with the last two cohorts.'),
    it('Rollout', 'Who runs the pilot?', 'own', 'I do, with the two engineering managers hiring this quarter.')]),
  rewrite: { provider: 'anthropic', title: 'A first-month buddy for every new engineer',
    body: 'New engineers take weeks to find their way around our services. For the next two hiring cohorts, each one gets a buddy from another team for their first month: an hour a week, booked as onboarding time.\n\nWe\'ll compare time to first merged change and a three-question survey at day 30 with the last two cohorts. I\'ll run the pilot with the two engineering managers hiring this quarter.\n\nOpen questions: whether buddies come from the same team or another one.' },
});
const REGRILL = {
  id: 'd-regrill', ch: CH.platform, ideaId: 'idea-wiki', version: 2, title: 'Retire the old wiki search',
  body: 'The old wiki search returns pages that moved years ago. Retiring it and pointing people to the new docs search would stop the wrong answers.',
  items: [], state: 'asking', error: '', rewrite: null, provider: 'anthropic', model: MODEL,
  prev: { version: 1, items: [], comments: [{ author: 'Priya Nair', version: 1, body: 'Isn\'t this the same as the docs platform migration?' }, { author: 'Maya Ortiz', version: 1, body: 'Who owns search after the switch?' }] },
  current: { q: 'Priya asks whether this is the same as the docs platform migration. Is it?', why: 'If it overlaps, the team will fund only one of them.',
    rec: 'No: the migration moves pages; this retires the search that still points at the old ones. Ship it as the migration\'s last step.', branch: 'Overlap', raisedBy: 'Priya Nair' },
  createdAt: NOW - 10 * 60e3, updatedAt: NOW - 9 * 60e3,
  brief: { name: 'Platform ideas', context: CONTEXT, ideas: [{ id: 'idea-ci-cache' }, { id: 'idea-tokens' }, { id: 'idea-oncall' }], total: 3, at: NOW - 10 * 60e3 },
};

module.exports = {
  app: { name: 'GrillIt', script: 'GrillIt.js', accent: '#FB923C' },   // accent = WIDGET.accent in the script
  now: NOW, locale: 'en_US', timezone: 'Europe/Vilnius',
  settle: 3200,
  fixtures: (shot) => {
    const sql = seed(NOW);
    const files = {
      [APPDIR + '/settings.json']: JSON.stringify(settings(shot.settings || {})),
      [APPDIR + '/cache.json']: JSON.stringify(cache()),
      [APPDIR + '/drafts.json']: JSON.stringify(Object.fromEntries((shot.drafts || []).map((d) => [d.id, d]))),
      [APPDIR + '/usage.json']: JSON.stringify(usage()),
    };
    return {
      files,
      keychain: Object.assign({ GRILLIT_ANTHROPIC_KEY: 'sk-ant-demo-0000000000001234', GRILLIT_DEVICE_SECRET: ME.secret, GRILLIT_DEVICE_ID: ME.device }, shot.keychain),   // the film adds a demo OpenAI key (promo.js)
      alerts: [],
      routes: [
        serverRoute(sql),
        // Ask AI (shot 16): a scripted answer, true to the sample idea
        { match: 'api.anthropic.com/v1/messages', respond: async () => ({ json: { id: 'msg_demo', type: 'message', role: 'assistant', model: MODEL, usage: { input_tokens: 2100, output_tokens: 120 },
          content: [{ type: 'text', text: 'Two risks come up, and one is still open:\n\n- **A bad build poisoning the cache.** Jonas asked; Maya answered that entries are keyed by commit and lockfile hash, so only that run is affected.\n- **Nobody owning it.** Who runs the cache once several teams depend on it is **still undecided**.\n\nAny pipeline can skip the cache with one flag, which limits the damage while both are watched.' }] } }) },
        { match: /releases\.json/, respond: { file: path.join(REPO, 'releases.json') } },
        { match: /icon-1024\.png/, respond: { file: path.join(REPO, 'docs', 'icon-1024.png') } },
      ],
    };
  },
  shots: [
    { id: '01-feed', label: 'Ideas, grilled first', caption: 'Every idea shows how it was grilled: answered, accepted, still open.' },
    { id: '02-grill', label: 'One question at a time', caption: 'Accept the recommended answer, write your own, or leave it open.',
      drafts: [BUDDY], run: async (h) => { await h.tap('[data-act="grill-resume"]'); await h.wait(600); } },
    { id: '03-card', label: 'The grill card travels', caption: 'Open items first, and what changed since the last version.',
      run: async (h) => { await h.tap('[data-act="idea"][data-v="idea-ci-cache"]'); await h.wait(900); await h.scrollTo('.gcard', 70); } },
    { id: '04-review', label: 'Written up from your answers', caption: 'AI turns your answers into a post. You edit it before it goes out.',
      drafts: [REVIEW], run: async (h) => { await h.tap('[data-act="grill-resume"]'); await h.wait(600); await h.scrollTo('.gh h2', 66); } },
    { id: '05-regrill', label: 'Comments become questions', caption: 'A regrill asks you about what your team raised, by name.',
      drafts: [REGRILL], run: async (h) => { await h.tap('[data-act="grill-resume"][data-v="d-regrill"]'); await h.wait(600); } },
    { id: '06-comments', label: 'Push on the open items', caption: 'Challenge an idea; its author answers with a grill.',
      run: async (h) => { await h.tap('[data-act="idea"][data-v="idea-ci-cache"]'); await h.wait(900); await h.scrollTo('#cmts-h', 70); } },
    { id: '07-channels', label: 'Your team\'s channels', caption: 'Join with an invite link, or start one with a creator code.',
      settings: { channel: '' } },
    { id: '08-members', label: 'Invite with one-time links', caption: 'Owners invite and promote co-owners; each link works once.',
      run: async (h) => { await h.tap('[data-act="chsettings"]'); await h.wait(900); } },
    { id: '09-launch', label: 'Launch screen', caption: 'The bubble draws itself and the flame lights up.', settle: 2000, after: 0 },
    { id: '10-settings', label: 'Settings', caption: 'Colours, layout and text size, your name and your team\'s server.',
      run: async (h) => { await h.tap('[data-act="cfgopen"]'); } },
    { id: '11-ai-settings', label: 'Your own AI key', caption: 'Claude or OpenAI, kept in the Keychain; every token counted.',
      settings: { textSize: 0.92 }, run: async (h) => { await h.tap('[data-act="cfgopen"]'); await h.tap('#cfgsheet [data-act="aiopen"]'); await h.wait(500); } },
    { id: '12-update', label: 'Updates itself', caption: 'New versions arrive with their three best changes.',
      script: 'docs/site/raw/GrillIt-0.9.0.js', settle: 5200 },
    { id: '13-dark', label: 'Dark mode', caption: 'Follows the iPhone, or pick one of six palettes.', dark: true,
      run: async (h) => { await h.tap('[data-act="idea"][data-v="idea-ci-cache"]'); await h.wait(900); } },
    { id: '14-widget', label: 'Home Screen widget', caption: 'New ideas across your channels, one tap away.', widget: 'medium' },
    { id: '15-tldr', label: 'The idea at a glance', caption: 'A TL;DR for the whole team, and what is still open.',
      run: async (h) => { await h.tap('[data-act="idea"][data-v="idea-ci-cache"]'); await h.wait(900); await h.scrollTo('.tldr', 66); } },
    { id: '16-ask', label: 'Ask instead of reading', caption: 'Answers from the idea, its card, comments and channel.',
      run: async (h) => { await h.tap('[data-act="idea"][data-v="idea-ci-cache"]'); await h.wait(900); await h.tap('[data-act="ask-open"]'); await h.wait(500); await h.tap('[data-act="ask-sugg"]:nth-child(3)'); await h.wait(1500); } },
    { id: '17-further', label: 'Grill further, your way', caption: 'Pick a focus, add your own instructions, or both.',
      run: async (h) => { await h.tap('[data-act="idea"][data-v="idea-wiki"]'); await h.wait(900); await h.tap('[data-act="focus-open"]'); await h.wait(400); await h.type('#fn', 'Be tough on old links in customer docs.', 5); await h.tap('#focussheet [data-v="security"]'); await h.tap('#focussheet [data-v="rollout"]'); await h.wait(400); } },
    { id: '18-export', label: 'Share it, or build it', caption: 'A web link anyone can read, and one file for a coding agent.',
      run: async (h) => { await h.tap('[data-act="idea"][data-v="idea-ci-cache"]'); await h.wait(900); await h.tap('[data-act="export-open"]'); await h.wait(700); await h.tap('[data-act="share-link"]'); await h.wait(1200); } },
  ],
  // Shots read their drafts and settings from here
  NOW, SERVER,
};
