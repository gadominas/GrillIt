// 12 the TL;DR and the icon with a server before 1.3.0: written and kept on this iPhone, they survive a refresh; once the server
// is updated, the icon is handed to it without another AI request
const { scenario, ai } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');
const AI = ai({ answers: [[/You pick an app icon/, { icons: [{ n: 1, emoji: '🧪', color: 'nonsense' }] }], [/You write the TL;DR/, { gist: 'Ideas get tested before anyone reads them.', numbers: [], flow: [], points: [] }],
  [/You rewrite an idea/, { title: 'An idea', body: 'Something worth grilling.' }],
  [/You grill one idea/, (sys, user) => /asked so far: 0/.test(user) ? { question: 'Who is it for?', why: '', recommended: 'One team.', branch: 'Users' } : { done: true }]] });
let old = true;
const OLD = [{ name: 'a 1.2 server', match: (u) => old && /\/(tldr|icons)$/.test(u), respond: { status: 404, json: { error: 'Not found' } } }];

scenario('the TL;DR and the icon with an older server stay on this iPhone', async (t) => {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;
  const a = await t.open({ state, routes: OLD.concat(AI), kc: { GRILLIT_ANTHROPIC_KEY: 'sk-ant-test' }, settings: { autoTldr: false, autoIcons: true }, args: { queryParameters: { create: code } } });
  a.answer(['Team ideas']); await a.booted();
  await a.until(() => a.$('[data-act="new"]'), 8000, 'the channel'); a.tap('[data-act="new"]');
  await a.until(() => a.$('#nt'), 2000, 'the form');
  a.type('#nt', 'An idea'); a.type('#nb', 'Something worth grilling, in a couple of sentences.'); a.tap('[data-act="grill-start"]');
  await a.until(() => a.$('[data-act="ans-acc"]'), 6000, 'the question'); a.tap('[data-act="ans-acc"]');
  await a.until(() => a.$('#rt'), 6000, 'the review'); a.tap('[data-act="grill-post"]');
  await a.until(() => a.$('.tldr [data-act="tldr"]'), 8000, 'the offer to write it');
  t.check(!(a.log.ai || []).some((x) => /TL;DR/.test(x.system)), 'with the switch off, posting makes no TL;DR request');
  a.tap('.tldr [data-act="tldr"]');
  await a.until(() => a.$('.tl-gist'), 6000, 'the TL;DR');
  t.check(/on this iPhone only, until your server is updated/.test(a.text('.tldr')), 'it says it is only here');
  const before = (a.log.ai || []).length;
  a.tap('[data-act="refresh"]');
  await t.wait(700);
  t.check(!!a.$('.tl-gist') && (a.log.ai || []).length === before, 'a refresh keeps it, without another request');
  t.check(/🧪/.test(a.text('.i-h .idic')) && a.$('.i-h .idic').classList.contains('c-slate') && !s.sql.prepare('SELECT icon FROM ideas').get().icon, 'the icon too, an unknown colour turned into grey');
  old = false;
  a.tap('[data-act="back"]');
  await a.until(() => a.$('.icard'), 4000, 'the channel'); a.tap('[data-act="refresh"]');
  await a.until(() => /🧪/.test(s.sql.prepare('SELECT icon FROM ideas').get().icon || ''), 6000, 'the icon on the updated server');
  t.check((a.log.ai || []).length === before, 'an updated server gets the icon without another AI request');
  await t.close(a);
});
