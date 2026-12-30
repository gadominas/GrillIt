// Sample data for GrillIt's screenshots and intro video (repo-site, app-blueprints).
// An invented team on an in-memory GrillIt server: the real Worker (worker/src/index.js) on SQLite (node:sqlite),
// filled here row by row. Every person, idea and comment is made up. Nothing reaches the internet.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const H = 3600e3, D = 24 * H;

// This iPhone: Alex Kim. Everyone else is a teammate on another phone.
const ME = { secret: 'a1'.repeat(32), device: '7c3e9a41-5b2d-4f8e-a1c6-2d9b0e4f7a13' };
const PEOPLE = {
  alex: { name: 'Alex Kim', device: ME.device, secret: ME.secret },
  maya: { name: 'Maya Ortiz' }, jonas: { name: 'Jonas Berg' }, priya: { name: 'Priya Nair' },
  sam: { name: 'Sam Okafor' }, lina: { name: 'Lina Vogel' },
};
for (const [k, p] of Object.entries(PEOPLE)) { p.device = p.device || 'dev-' + k; p.secret = p.secret || (k + '0').repeat(32).slice(0, 64); }

const CH = { platform: 'ch-platform', onboarding: 'ch-onboarding', hack: 'ch-hackweek' };
const CONTEXT = 'Ideas that make our platform teams faster: builds, releases, onboarding and the tools around them. Pilots run inside one quarter, and we add no new paid tools this year.';

const item = (branch, q, src, a, rec, raisedBy = '') => ({ q, why: '', rec: rec || a, a: src === 'open' ? '' : a, src, branch, raisedBy });

// Marked by a person; the others are raw or wip by their version
const STATUS = { 'idea-tokens': 'done', 'idea-oncall': 'cancelled' };
// Icons, as AI would pick them
const ICONS = { 'idea-ci-cache': { e: '🗄️', c: 'blue' }, 'idea-tokens': { e: '🎨', c: 'pink' }, 'idea-wiki': { e: '🧭', c: 'teal' }, 'idea-oncall': { e: '📟', c: 'amber' }, 'idea-welcome': { e: '🎬', c: 'violet' }, 'idea-demo-day': { e: '🎪', c: 'ember' } };
// TL;DRs, by idea and version; every number is in the idea or its card
const TLDR = {
  'idea-ci-cache:2': { gist: 'Stop rebuilding the same modules: a shared cache spares backend pipelines the 20 minutes they repeat on every run.',
    numbers: [{ value: '20 min', label: 'rebuilt on every run today' }, { value: '14 days', label: 'kept, then expired' }],
    flow: [{ icon: '📦', text: 'A pipeline builds a module once' }, { icon: '🗄️', text: 'The result goes to the shared cache' }, { icon: '⚡', text: 'Every later run reuses it' }, { icon: '📈', text: 'Three pilots, then everyone' }],
    points: [{ icon: '👥', label: 'For', text: 'Backend teams, who wait on CI the most.' }, { icon: '💶', label: 'Cost', text: 'Uses the object store we already pay for.' }, { icon: '🛡️', label: 'Safety', text: 'A bad build can only affect its own run; one flag skips the cache.' }],
    provider: 'Claude', model: 'claude-haiku-5-5', by: 'Maya Ortiz', at: 1 },
  'idea-wiki:1': { gist: 'Send every search to the new docs, so people stop landing on pages that moved years ago.',
    numbers: [], flow: [{ icon: '🔎', text: 'Old search is still used' }, { icon: '↪️', text: 'Redirect for a quarter' }, { icon: '🔌', text: 'Switch it off' }],
    points: [{ icon: '👥', label: 'For', text: 'Support and new joiners.' }, { icon: '📉', label: 'Problem', text: 'About one in three results is a dead page.' }],
    provider: 'Claude', model: 'claude-haiku-5-5', by: 'Alex Kim', at: 1 },
};

const IDEAS = [
  { id: 'idea-ci-cache', ch: 'platform', author: 'maya', created: -3 * D, votes: { alex: 1, jonas: 1, priya: 1, sam: 1, lina: 1 },
    versions: [
      { at: -3 * D, title: 'Cache build artefacts across CI runs', body: 'Most pipelines rebuild the same modules on every run. A shared artefact cache would cut waiting time without touching the build scripts.',
        card: [item('Users', 'Who waits on CI the most today?', 'own', 'Backend teams: their pipelines rebuild the same modules on every run, about 20 minutes each.'),
               item('Cost', 'Where does the cache live, and what does it cost?', 'accepted', 'In the object store we already pay for, with a 14-day expiry; storage stays under a few hundred euros a month.'),
               item('Risk', 'What happens when a bad build poisons the cache?', 'open', '', 'Key entries by commit and lockfile hash, and let any pipeline bypass the cache with one flag.')] },
      { at: -2 * H, title: 'Cache build artefacts across CI runs', rewritten: true,
        body: 'Backend pipelines rebuild the same modules on every run, about 20 minutes each. A shared artefact cache in the object store we already pay for would cut that without touching the build scripts.\n\n- Entries are keyed by commit and lockfile hash, so a bad build can\'t leak into other runs\n- Any pipeline can skip the cache with one flag\n- Start with the three slowest pipelines, then widen\n\nOpen questions: who owns the cache once it\'s shared across teams.',
        card: [item('Users', 'Who waits on CI the most today?', 'own', 'Backend teams: their pipelines rebuild the same modules on every run, about 20 minutes each.'),
               item('Risk', 'Jonas asks what happens when a bad build poisons the cache. What does?', 'own', 'Entries are keyed by commit and lockfile hash; a poisoned entry can only affect the run that made it.', '', 'Jonas'),
               item('Rollout', 'Priya suggests starting with the three slowest pipelines. Do you?', 'accepted', 'Yes: start with the three slowest pipelines and compare two weeks before and after.', '', 'Priya'),
               item('Cost', 'Where does the cache live, and what does it cost?', 'accepted', 'In the object store we already pay for, with a 14-day expiry.'),
               item('Escape hatch', 'How does a team turn it off when it misbehaves?', 'own', 'One flag in the pipeline file skips the cache for that run.'),
               item('Ownership', 'Who owns the cache once several teams depend on it?', 'open', '', 'The platform team, with a named owner and an alert on hit rate.'),
               item('Measure', 'How will you know it worked?', 'own', 'Median pipeline time for the three pilots drops by at least a third.')] },
    ],
    comments: [{ by: 'jonas', v: 1, at: -50 * H, body: 'What happens when the cache is poisoned by a bad build?' },
               { by: 'maya', v: 1, at: -46 * H, reply: 0, body: 'Good catch, Jonas: entries are keyed by commit and lockfile hash, so a poisoned entry can only affect the run that made it. Any pipeline can also skip the cache with one flag while we look.',
                 card: [item('Risk', 'Can a bad entry reach another team\'s run?', 'own', 'No: entries are keyed by commit and lockfile hash.', '', 'Jonas'),
                        item('Risk', 'How does a team get out of trouble fast?', 'accepted', 'One flag in the pipeline file skips the cache for that run.', '', 'Jonas')] },
               { by: 'priya', v: 1, at: -30 * H, body: 'Could we start with the three slowest pipelines and see?' },
               { by: 'sam', v: 2, at: -80 * 60e3, body: 'Our release builds would drop by half with this. Count us in for the pilot.' }] },
  { id: 'idea-tokens', ch: 'platform', author: 'jonas', created: -26 * H, votes: { maya: 1, alex: 1, lina: 1 },
    versions: [{ at: -26 * H, title: 'Shared design tokens for every internal tool', rewritten: true,
      body: 'Our internal tools each pick their own colours and spacing. One token file, published as a package, would make them look like one product.\n\nOpen questions: how teams on older stacks consume it.',
      card: [item('Problem', 'What does inconsistency actually cost?', 'own', 'Every new tool spends a week on styling, and users relearn each screen.'),
             item('Scope', 'Tokens only, or components too?', 'accepted', 'Tokens only for now: colours, type and spacing.'),
             item('Users', 'Which tools go first?', 'own', 'The three admin consoles support uses every day.'),
             item('Rollout', 'How do teams on older stacks use it?', 'open', '', 'Ship a plain CSS file next to the package.'),
             item('Owner', 'Who keeps the tokens up to date?', 'accepted', 'The design-systems guild, reviewed monthly.')] }],
    comments: [{ by: 'lina', v: 1, at: -20 * H, body: 'Please include dark mode from the start.' }] },
  { id: 'idea-wiki', ch: 'platform', author: 'alex', created: -2 * D - 3 * H, votes: { maya: 1, sam: 1 },
    versions: [{ at: -2 * D - 3 * H, title: 'Retire the old wiki search', rewritten: true,
      body: 'The old wiki search returns pages that moved years ago. Retiring it and pointing people to the new docs search would stop the wrong answers.\n\nOpen questions: who owns search after the switch, and how long the redirect stays.',
      card: [item('Problem', 'How often does the old search send people to dead pages?', 'own', 'About one in three results points to a page that moved.'),
             item('Users', 'Who still uses it?', 'own', 'Support and new joiners, mostly from old bookmarks.'),
             item('Plan', 'Switch it off, or redirect first?', 'accepted', 'Redirect every query to the new docs search for a quarter, then switch it off.'),
             item('Ownership', 'Who owns search after the switch?', 'open', '', 'The docs platform team.'),
             item('Timing', 'How long does the redirect stay?', 'open', '', 'One quarter, with a banner on the old page.'),
             item('Measure', 'What tells you it worked?', 'own', 'Fewer "page not found" tickets after a month.')] }],
    comments: [{ by: 'priya', v: 1, at: -40 * H, body: 'Isn\'t this the same as the docs platform migration?' },
               { by: 'maya', v: 1, at: -30 * H, body: 'Who owns search after the switch? That\'s the part I\'d want settled.' }] },
  { id: 'idea-oncall', ch: 'platform', author: 'priya', created: -5 * D, votes: { alex: 1, jonas: 1, maya: 1, sam: -1 },
    versions: [{ at: -5 * D, title: 'A shared on-call handover checklist', rewritten: true,
      body: 'Handovers happen in chat and things get lost. A short checklist that every outgoing engineer fills in would carry incidents and open risks across shifts.',
      card: [item('Problem', 'What gets lost in today\'s handovers?', 'own', 'Open incidents that look resolved, and follow-ups nobody owns.'),
             item('Format', 'Where does the checklist live?', 'accepted', 'In the incident tool, as a template on the on-call rotation.'),
             item('Adoption', 'How do you make sure people fill it in?', 'own', 'The incoming engineer accepts the handover only when it\'s filled in.'),
             item('Measure', 'How will you know it helps?', 'accepted', 'Count incidents reopened within 24 hours of a handover.')] }],
    comments: [] },
  { id: 'idea-welcome', ch: 'onboarding', author: 'lina', created: -3 * H, votes: { sam: 1 },
    versions: [{ at: -3 * H, title: 'A welcome video from each team lead', body: 'New customers meet the people behind the product in a two-minute video from each team lead.',
      card: [item('Users', 'Who watches it?', 'own', 'New customer admins, in their first week.'), item('Cost', 'Who records them?', 'accepted', 'Each lead, on their phone, once a year.')] }],
    comments: [] },
  { id: 'idea-demo-day', ch: 'hack', author: 'sam', created: -9 * D, votes: { alex: 1, lina: 1 },
    versions: [{ at: -9 * D, title: 'Demo day in the main hall', body: 'Every hack week team gets five minutes on stage on Friday.',
      card: [item('Format', 'How long per team?', 'accepted', 'Five minutes, no slides required.'), item('Audience', 'Who is invited?', 'own', 'The whole company, and customers who helped test.')] }],
    comments: [] },
];

const MEMBERS = {
  platform: [['alex', 'owner', -60 * D], ['maya', 'coowner', -58 * D], ['jonas', 'member', -50 * D], ['priya', 'member', -45 * D], ['sam', 'member', -30 * D], ['lina', 'member', -20 * D]],
  onboarding: [['lina', 'owner', -40 * D], ['alex', 'member', -39 * D], ['sam', 'member', -12 * D]],
  hack: [['sam', 'owner', -20 * D], ['alex', 'coowner', -19 * D], ['lina', 'member', -18 * D], ['jonas', 'member', -18 * D]],
};
const NAMES = { platform: 'Platform ideas', onboarding: 'Customer onboarding', hack: 'Hack week 2026' };

// A fresh server for one shot: SQLite in memory with the schema and this team in it.
function seed(NOW) {
  const { DatabaseSync } = require('node:sqlite');
  const sql = new DatabaseSync(':memory:');
  sql.exec(fs.readFileSync(path.join(__dirname, '../../worker/schema.sql'), 'utf8'));
  const run = (q, ...a) => sql.prepare(q).run(...a);
  for (const p of Object.values(PEOPLE)) run('INSERT INTO devices (id, secret_hash, created_at) VALUES (?, ?, ?)', p.device, sha(p.secret), NOW - 90 * D);
  const mid = (ch, who) => `m-${ch}-${who}`;
  for (const [ch, list] of Object.entries(MEMBERS)) {
    run('INSERT INTO channels (id, name, created_at) VALUES (?, ?, ?)', CH[ch], NAMES[ch], NOW + list[0][2]);
    for (const [who, role, at] of list) run('INSERT INTO members (id, channel_id, device_id, display_name, role, joined_at) VALUES (?, ?, ?, ?, ?, ?)', mid(ch, who), CH[ch], PEOPLE[who].device, PEOPLE[who].name, role, NOW + at);
  }
  run('INSERT INTO invites (token_hash, channel_id, created_by, created_at) VALUES (?, ?, ?, ?)', sha('unused-invite-token-for-the-screenshots'), CH.platform, mid('platform', 'alex'), NOW - 4 * H);
  run('UPDATE channels SET context = ? WHERE id = ?', CONTEXT, CH.platform);
  for (const i of IDEAS) {
    const last = i.versions[i.versions.length - 1];
    run('INSERT INTO ideas (id, channel_id, author_id, created_at, updated_at, current_version, icon, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', i.id, CH[i.ch], mid(i.ch, i.author), NOW + i.created, NOW + last.at, i.versions.length, JSON.stringify(ICONS[i.id] || { e: '📌', c: 'slate' }), STATUS[i.id] || null);
    i.versions.forEach((v, k) => {
      run('INSERT INTO versions (idea_id, version, title, body, rewritten, created_at, tldr) VALUES (?, ?, ?, ?, ?, ?, ?)', i.id, k + 1, v.title, v.body, v.rewritten ? 1 : 0, NOW + v.at, TLDR[i.id + ':' + (k + 1)] ? JSON.stringify(TLDR[i.id + ':' + (k + 1)]) : null);
      const n = (s) => v.card.filter((x) => x.src === s).length;
      run('INSERT INTO grill_cards (idea_id, version, items, n_own, n_accepted, n_open, provider, model, summary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        i.id, k + 1, JSON.stringify(v.card), n('own'), n('accepted'), n('open'), 'Claude', 'claude-haiku-5-5', '');
    });
    i.comments.forEach((c, k) => {   // a reply answers comment number c.reply; a grilled answer carries its card
      const card = c.card ? JSON.stringify({ items: c.card, counts: { own: c.card.filter((x) => x.src === 'own').length, accepted: c.card.filter((x) => x.src === 'accepted').length, open: c.card.filter((x) => x.src === 'open').length }, provider: 'Claude', model: 'claude-haiku-5-5', summary: '' }) : null;
      run('INSERT INTO comments (id, idea_id, version, member_id, body, created_at, parent_id, card) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', `c-${i.id}-${k}`, i.id, c.v, mid(i.ch, c.by), c.body, NOW + c.at, c.reply != null ? `c-${i.id}-${c.reply}` : null, card);
    });
    for (const [who, v] of Object.entries(i.votes)) run('INSERT INTO votes (idea_id, member_id, value) VALUES (?, ?, ?)', i.id, mid(i.ch, who), v);
  }
  return sql;
}

module.exports = { seed, ME, PEOPLE, CH, NAMES, IDEAS, CONTEXT, sha, H, D };
