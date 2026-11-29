// 02 an app on 1.1 with a server still on 1.0 (no /brief): grilling works as before, and says it's without the channel's ideas
const { scenario, ai } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');

const AI = ai({ answers: [[/You grill one idea/, { question: 'Who is it for?', why: 'Users first', recommended: 'One team.', branch: 'Users', raisedBy: null }]] });
const OLD = [{ name: 'a 1.0 server', match: (u) => /\/brief(\?|$)/.test(u), respond: { status: 404, json: { error: 'Not found' } } }];

scenario('an older server: grilling without the channel\'s ideas', async (t) => {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;
  const a = await t.open({ state, routes: OLD.concat(AI), kc: { GRILLIT_ANTHROPIC_KEY: 'sk-ant-test' }, args: { queryParameters: { create: code } } });
  a.answer(['Team ideas']);
  await a.booted();
  await a.until(() => a.$('[data-act="new"]'), 8000, 'the channel');
  a.tap('[data-act="new"]');
  await a.until(() => a.$('#nt'), 2000, 'the form');
  a.type('#nt', 'An idea');
  a.type('#nb', 'Something worth grilling, in a couple of sentences.');
  a.tap('[data-act="grill-start"]');
  await a.until(() => /Who is it for/.test(a.text('.gq-q') || ''), 6000, 'the first question');
  t.check(/without this channel's ideas \(your server is on GrillIt 1\.0\)/.test(a.text('.knows')), 'the grill says it runs without the channel\'s ideas, and why');
  const g = (a.log.ai || []).find((x) => /You grill one idea/.test(x.system));
  t.check(g && /OTHER IDEAS IN THIS CHANNEL \(0 of 0/.test(g.user), 'the request still has the channel block, empty');
  await t.close(a);
  t.check(!a.problems().filter((p) => !/brief/.test(p)).length, 'no other problems: ' + a.problems().join(' | '));
});
