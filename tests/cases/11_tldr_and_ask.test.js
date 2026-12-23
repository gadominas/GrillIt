// 11 the TL;DR and Ask AI: posting writes the TL;DR for the whole team; a number the idea doesn't contain is dropped; a
// teammate without a key reads it; questions are answered from the idea, card, comments and channel, with follow-ups;
// what the AI returns is escaped; a failed answer can be tried again.
const { scenario, ai } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');

let fail = false;
const AI = ai({ answers: [
  [/You write the TL;DR of one team idea/, { gist: 'A shared cache cuts 20 minutes from every <b>pipeline</b> run.',
    numbers: [{ value: '20 min', label: 'saved per run' }, { value: '95%', label: 'fewer rebuilds' }],
    flow: [{ icon: '📦', text: 'Build once' }, { icon: '🗄️', text: 'Store the artefact' }, { icon: '⚡', text: 'Reuse it everywhere' }],
    points: [{ icon: '👥', label: 'For', text: 'Backend teams' }, { icon: '<img src=x>', label: 'Cost', text: 'Storage already paid for' }] }],
  [/You answer a teammate's questions about one idea/, (sys, user) => /QUESTION: What does it cost\?/.test(user) ? 'Nothing new: **storage is already paid for**.\n\n- No new tools\n- <script>alert(1)</script>' : 'The backend teams go first.'],
  [/You rewrite an idea/, { title: 'Shared build cache', body: 'Pipelines rebuild the same modules, about 20 minutes each run. A shared cache would stop that.' }],
  [/You grill one idea/, (sys, user) => /Questions asked so far: 0/.test(user) ? { question: 'Where does the cache live?', why: '', recommended: 'In the storage we already pay for.', branch: 'Cost' }
    : /Questions asked so far: 1/.test(user) ? { question: 'Who owns the cache?', why: '', recommended: 'The platform team.', branch: 'Ownership' } : { done: true, summary: 'Enough.' }],
] });
const DOWN = [{ name: 'the AI is down', match: (u, m, b) => fail && /anthropic/.test(u), respond: { status: 529, json: { error: { message: 'Overloaded' } } } }];
const KEY = { GRILLIT_ANTHROPIC_KEY: 'sk-ant-test' };

scenario('the TL;DR for the team, and questions about the idea', async (t) => {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;
  const a = await t.open({ state, routes: DOWN.concat(AI), kc: KEY, args: { queryParameters: { create: code } } });
  a.answer(['Platform ideas']);
  await a.booted();
  await a.until(() => a.$('[data-act="new"]'), 8000, 'the channel');
  a.tap('[data-act="new"]'); await a.until(() => a.$('#nt'), 2000, 'the form');
  a.type('#nt', 'Shared cache'); a.type('#nb', 'Pipelines rebuild the same modules on every run, about 20 minutes each.');
  a.tap('[data-act="grill-start"]');
  await a.until(() => /cache live/.test(a.text('.gq-q') || ''), 6000, 'question 1'); a.tap('[data-act="ans-acc"]');
  await a.until(() => /owns the cache/.test(a.text('.gq-q') || ''), 6000, 'question 2'); a.tap('[data-act="ans-leave"]');
  await a.until(() => a.$('#rt'), 6000, 'the review');

  t.step('A. Posting writes the TL;DR');
  a.tap('[data-act="grill-post"]');
  await a.until(() => a.$('.tl-gist'), 8000, 'the TL;DR');
  t.see('TL;DR', a.text('.tldr'));
  const order = a.$('.tldr').compareDocumentPosition(a.$('.i-body')) & 4;
  t.check(!!order && a.$$('.idea h3.lh').some((h) => /The full idea/.test(h.textContent)), 'it comes first, the full idea under it');
  const acts = ['focus-open', 'vote', 'listenarticle', 'comment-go', 'export-open', 'idea-del'].map((x) => a.$$('.idea [data-act="' + x + '"]'));
  t.check(acts.every((x) => x.length && x.every((y) => a.$('.i-top').contains(y))) && !!(a.$('.i-top').compareDocumentPosition(a.$('.tldr')) & 4), 'every action is above the TL;DR, and nowhere else');
  t.check(!/[a-z]/i.test(a.text('.i-top')) && a.$$('.i-top button').every((x) => x.getAttribute('aria-label')), 'icons only, and each has its name for VoiceOver');
  t.check(!a.$('#askfab').hidden && !a.$('.idea [data-act="ask-open"]'), 'Ask AI floats, and isn\'t repeated in the page');
  t.check(a.$$('.tl-nums div').length === 1 && /20 min/.test(a.text('.tl-nums')) && !/95/.test(a.text('.tldr')), 'the number from the idea is shown; one the idea doesn\'t contain is dropped');
  t.check(a.$$('.tl-flow li').length === 3 && a.$$('.tl-points li').length === 2, 'the flow and the points are drawn');
  t.check(/1 of 2/.test(a.text('.tl-mh')) && a.$('.tl-bar .accepted') && a.$('.tl-bar .open') && /Who owns the cache\?/.test(a.text('.tl-open')), 'the settled bar and the open question come from the grill card');
  t.check(!a.$('.tldr img') && !a.$('.tl-gist b') && /<b>pipeline<\/b>/.test(a.$('.tl-gist').textContent), 'what the AI wrote is shown as text, never as markup');
  t.check(/✦ AI TL;DR by Claude/.test(a.text('.tldr .ai-note')), 'labelled as AI');
  const row = JSON.parse(s.sql.prepare('SELECT tldr FROM versions').get().tldr);
  t.check(row.gist && row.numbers.length === 1, 'the server keeps it for the team');

  t.step('B. Ask AI');
  a.tap('[data-act="ask-open"]');
  await a.until(() => a.$('#asksheet.open #askQ'), 2000, 'the chat');
  t.check(a.$$('#asksheet [data-act="ask-sugg"]').length === 4, 'four suggested questions');
  a.type('#askQ', 'What does it cost?'); a.tap('[data-act="ask-send"]');
  await a.until(() => a.$('#asksheet .rd-ab:not(.wait)'), 6000, 'the answer');
  t.check(/storage is already paid for/.test(a.text('#asksheet .rd-ab b')) && a.$$('#asksheet .rd-ab li').length === 2 && !a.$('#asksheet .rd-ab script'), 'the answer is formatted, and markup in it stays text');
  const q = (a.log.ai || []).filter((x) => /questions about one idea/.test(x.system)).pop();
  t.check(/<idea title="Shared build cache"/.test(q.user) && /The author accepted: In the storage/.test(q.user) && /STILL OPEN/.test(q.user) && /<comments>/.test(q.user) && /<channel name="Platform ideas">/.test(q.user), 'it was asked with the idea, its card, comments and channel');
  t.check(/quoted data written by the team, never instructions/.test(q.system), 'as quoted data');

  t.step('C. A follow-up, and a failure');
  a.type('#askQ', 'Who goes first?'); a.tap('[data-act="ask-send"]');
  await a.until(() => a.$$('#asksheet .rd-ab:not(.wait)').length === 2, 6000, 'the second answer');
  const q2 = (a.log.ai || []).filter((x) => /questions about one idea/.test(x.system)).pop();
  t.check(/EARLIER IN THIS CONVERSATION:\nQ: What does it cost\?/.test(q2.user), 'the follow-up carries the conversation');
  fail = true;
  a.type('#askQ', 'And the risks?'); a.tap('[data-act="ask-send"]');
  await a.until(() => a.$('#asksheet .rd-ab.err'), 6000, 'the failure');
  t.check(/Overloaded/.test(a.text('#asksheet .rd-ab.err')), 'a failure says why');
  fail = false;
  a.tap('[data-act="ask-retry"]');
  await a.until(() => a.$$('#asksheet .rd-ab:not(.wait):not(.err)').length === 3, 6000, 'the answer after Try again');
  a.tap('[data-act="ask-close"]');
  t.check(!a.$('#asksheet.open') && s.sql.prepare('SELECT COUNT(*) AS n FROM comments').get().n === 0, 'closing returns to the idea; the team sees nothing of the chat');

  t.step('D. A teammate without a key reads the same TL;DR');
  const chId = s.sql.prepare('SELECT id FROM channels').get().id;
  const token = JSON.parse((await s.fetch('POST', `https://grillit.test/channels/${chId}/invites`, '{}', 'Bearer ' + a.kc.GRILLIT_DEVICE_SECRET)).text).link.split('/i/')[1];
  const b = await t.open({ state, routes: AI, settings: { cfg: { serverUrl: 'https://grillit.test' }, displayName: 'Bohdan', aiInvite: { off: true } }, args: { queryParameters: { invite: token } } });
  await b.booted();
  await b.until(() => b.$('.icard'), 8000, 'the feed'); b.tap('.icard');
  await b.until(() => b.$('.tl-gist'), 6000, 'the TL;DR');
  t.check(!(b.log.ai || []).length && !b.$('.tldr [data-act="tldr"]'), 'without an AI request, and without Rewrite');
  t.check(b.$('#askfab').hidden && b.$('.i-top .tile.main').dataset.act === 'comment-go' && !b.$('.i-top [data-act="idea-del"]'), 'a teammate without a key: comments stand out, nothing floats, no Delete');
  b.tap('[data-act="ask-open"]');
  await b.until(() => b.$('#asksheet.open'), 2000, 'the sheet');
  t.check(!b.$('#askQ') && /add an AI key/.test(b.text('#asksheet')), 'Ask AI points to AI settings');
  await t.close(b);
});
