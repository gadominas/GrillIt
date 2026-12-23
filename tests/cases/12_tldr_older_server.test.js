// 12 the TL;DR with a server before 1.3.0: it is written and kept on this iPhone, says so, and survives a refresh
const { scenario, ai } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');
const AI = ai({ answers: [[/You write the TL;DR/, { gist: 'Ideas get tested before anyone reads them.', numbers: [], flow: [], points: [] }],
  [/You rewrite an idea/, { title: 'An idea', body: 'Something worth grilling.' }],
  [/You grill one idea/, (sys, user) => /asked so far: 0/.test(user) ? { question: 'Who is it for?', why: '', recommended: 'One team.', branch: 'Users' } : { done: true }]] });
const OLD = [{ name: 'a 1.2 server', match: (u) => /\/tldr$/.test(u), respond: { status: 404, json: { error: 'Not found' } } }];

scenario('the TL;DR with an older server stays on this iPhone', async (t) => {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;
  const a = await t.open({ state, routes: OLD.concat(AI), kc: { GRILLIT_ANTHROPIC_KEY: 'sk-ant-test' }, settings: { autoTldr: false }, args: { queryParameters: { create: code } } });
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
  await t.close(a);
});
