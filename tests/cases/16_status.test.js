// 16 where an idea stands: raw at version 1, wip from version 2, done and cancelled by hand; in the list, on the idea, in the
// Markdown and in what the AI reads. A new version puts a done idea back to wip; an older server is named and nothing changes.
const { scenario, ai } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');

const AI = ai({ answers: [
  [/You write the TL;DR/, { gist: 'A shared cache stops the same work twice.', numbers: [], flow: [], points: [] }],
  [/You rewrite an idea/, { title: 'Shared build cache', body: 'Pipelines rebuild the same modules. A shared cache stops that.' }],
  [/You grill one idea/, (sys, user) => +((user.match(/Questions asked so far: (\d+)/) || [])[1] || 0) ? { done: true, summary: 'Enough.' } : { question: 'Where does the cache live?', why: '', recommended: 'In the storage we already pay for.', branch: 'Cost' }],
] });
let old = false;
const HEALTH = [{ name: 'a 1.5 server', match: (u) => old && /\/health$/.test(u), respond: () => ({ status: 200, body: { ok: true, version: '1.5.0' } }) }];
const st = (a) => (a.$('.i-m .st') || { className: '' }).className.replace(/.*st-/, '').trim();
const grill = async (a) => { await a.until(() => a.$('[data-act="ans-acc"]'), 6000, 'the question'); a.tap('[data-act="ans-acc"]'); await a.until(() => a.$('#rt'), 6000, 'the review'); a.tap('[data-act="grill-post"]'); };

scenario('raw, wip, done and cancelled', async (t) => {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;
  const a = await t.open({ state, routes: HEALTH.concat(AI), kc: { GRILLIT_ANTHROPIC_KEY: 'sk-ant-test' }, args: { queryParameters: { create: code } } });
  a.answer(['Platform ideas']); await a.booted();
  const start = async (title) => { await a.until(() => a.$('[data-act="new"]'), 8000, 'the channel'); a.tap('[data-act="new"]'); await a.until(() => a.$('#nt'), 2000, 'the form'); a.type('#nt', title); a.type('#nb', 'Pipelines rebuild the same modules on every run.'); a.tap('[data-act="grill-start"]'); };

  t.step('A. The version says raw, then wip');
  await start('Shared cache'); await grill(a);
  await a.until(() => a.$('.i-m .st'), 8000, 'the idea');
  t.check(st(a) === 'raw' && /Raw/.test(a.text('.i-m')), 'version 1 is Raw');
  a.tap('[data-act="focus-open"]'); a.tap('[data-act="focus-go"]'); await grill(a);
  await a.until(() => /version 2 of 2/.test(a.text('.i-m') || ''), 8000, 'version 2');
  t.check(st(a) === 'wip' && /WIP/.test(a.text('.i-m')), 'version 2 is WIP');

  t.step('B. Done, by hand, for everyone');
  a.tap('[data-act="st-open"]');
  t.check(a.$$('.st-pick .st').map((x) => x.textContent).join() === 'WIP,Done,Cancelled' && a.$('.st-pick .on').dataset.v === 'wip', 'the choices, with where it stands now');
  a.tap('.st-pick [data-v="done"]');
  t.check(st(a) === 'done' && !a.$('.st-pick'), 'Done at once');
  await a.until(() => s.sql.prepare('SELECT status FROM ideas').get().status === 'done', 4000, 'the server');
  a.tap('.i-top [data-act="export-open"]');
  await a.until(() => a.$('.mdprev'), 4000, 'the file');
  t.check(/\nstatus: done\n/.test(a.$('.mdprev').textContent) && /marked as implemented/.test(a.$('.mdprev').textContent), 'the Markdown says it is implemented');
  a.tap('[data-act="export-close"]');
  a.tap('[data-act="focus-open"]'); a.tap('[data-act="focus-go"]'); await grill(a);
  await a.until(() => /version 3 of 3/.test(a.text('.i-m') || ''), 8000, 'version 3');
  t.check(st(a) === 'wip', 'a new version is work again');

  t.step('C. Cancelled');
  a.tap('[data-act="st-open"]'); a.tap('.st-pick [data-v="cancelled"]');
  await a.until(() => s.sql.prepare('SELECT status FROM ideas').get().status === 'cancelled', 4000, 'the server');
  a.tap('[data-act="back"]');
  await a.until(() => a.$('.icard'), 4000, 'the list');
  t.check(a.$('.icard').classList.contains('off') && /Cancelled/.test(a.text('.icard')), 'crossed out in the list, not hidden');
  await start('Another cache');
  await a.until(() => a.$('[data-act="ans-acc"]'), 6000, 'a question');
  t.check(/"Shared build cache" by [^\n]*version 3, CANCELLED by the team/.test((a.log.ai || []).filter((x) => /You grill one idea/.test(x.system)).pop().user), 'the AI knows it was cancelled');

  t.step('D. A server that can\'t yet');
  old = true;
  const b = await t.reopen(a, { state, routes: HEALTH.concat(AI) });
  await b.booted();
  await b.until(() => b.$('[data-act="idea"]') || b.$('[data-act="back"]'), 8000, 'the app');
  if (!b.$('[data-act="idea"]')) { b.tap('[data-act="back"]'); await b.until(() => b.$('[data-act="idea"]'), 4000, 'the list'); }
  b.tap('[data-act="idea"]');
  await b.until(() => b.$('[data-act="st-open"]'), 6000, 'the idea'); b.tap('[data-act="st-open"]'); b.tap('.st-pick [data-v="done"]');
  await b.until(() => /1\.5\.0: redeploy worker/.test(b.text('#toast') || '') && st(b) === 'cancelled', 5000, 'why not, and the old status back');
  t.check(s.sql.prepare('SELECT status FROM ideas').get().status === 'cancelled', 'nothing changed');
  await t.close(b);
});
