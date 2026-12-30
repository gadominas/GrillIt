// 15 a web link: the author makes one in the Share sheet and the iPhone's share sheet opens with it; anyone with the link reads
// the idea without GrillIt; the same link is there next time, and turning it off (two taps) closes it. An older server is named.
const { scenario, ai } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');

const AI = ai({ answers: [
  [/You write the TL;DR/, { gist: 'A shared cache stops the same work twice.', numbers: [], flow: [], points: [] }],
  [/You rewrite an idea/, { title: 'Shared build cache', body: 'Pipelines rebuild the same modules. A shared cache stops that.' }],
  [/You grill one idea/, (sys, user) => +((user.match(/Questions asked so far: (\d+)/) || [])[1] || 0) ? { done: true, summary: 'Enough.' } : { question: 'Where does the cache live?', why: '', recommended: 'In the storage we already pay for.', branch: 'Cost' }],
] });
let old = false;
const HEALTH = [{ name: 'a 1.4 server', match: (u) => old && /\/health$/.test(u), respond: () => ({ status: 200, body: { ok: true, version: '1.4.0' } }) }];

scenario('a web link reads the idea without GrillIt, until it is turned off', async (t) => {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;
  const a = await t.open({ state, routes: HEALTH.concat(AI), kc: { GRILLIT_ANTHROPIC_KEY: 'sk-ant-test' }, args: { queryParameters: { create: code } } });
  a.answer(['Platform ideas']); await a.booted();
  await a.until(() => a.$('[data-act="new"]'), 8000, 'the channel'); a.tap('[data-act="new"]');
  await a.until(() => a.$('#nt'), 2000, 'the form'); a.type('#nt', 'Shared cache'); a.type('#nb', 'Pipelines rebuild the same modules on every run.'); a.tap('[data-act="grill-start"]');
  await a.until(() => a.$('[data-act="ans-acc"]'), 6000, 'the question'); a.tap('[data-act="ans-acc"]');
  await a.until(() => a.$('#rt'), 6000, 'the review'); a.tap('[data-act="grill-post"]');
  await a.until(() => a.$('.i-top [data-act="export-open"]') && a.$('.tl-gist'), 8000, 'the idea');

  t.step('A. Make it');
  a.tap('.i-top [data-act="export-open"]');
  await a.until(() => a.$('#exportsheet.open [data-act="share-link"]'), 3000, 'the Share sheet');
  t.check(/Anyone with the link can read this idea/.test(a.text('#exportsheet')) && /Comments, votes and the channel stay private/.test(a.text('#exportsheet')), 'it says who can read it and what stays private, before the link exists');
  t.check(!s.sql.prepare('SELECT share_code FROM ideas').get().share_code, 'opening the sheet shares nothing');
  a.tap('[data-act="share-link"]');
  await a.until(() => a.log.shares.length, 5000, 'the iPhone\'s share sheet');
  const link = JSON.stringify(a.log.shares).match(/https:\/\/grillit\.test\/s\/[A-Za-z0-9]{12}/)[0];
  await a.until(() => a.$('.wlink'), 3000, 'the link in the sheet');
  t.check(link.endsWith(a.text('.wlink').split('/s/')[1]) && /web link on/.test(a.text('.i-m')), 'the link is shown, and the idea says it has one');

  t.step('B. Anyone reads it');
  const page = await s.fetch('GET', link);
  t.check(page.status === 200 && /Shared build cache/.test(page.text) && /A shared cache stops the same work twice/.test(page.text) && /In the storage we already pay for/.test(page.text), 'no account, no key: the title, the TL;DR and the decision');
  a.tap('[data-act="share-copy"]');
  await a.until(() => (a.log.copied || []).includes(link), 3000, 'the copy');
  a.tap('[data-act="export-close"]'); a.tap('[data-act="refresh"]'); a.tap('.i-top [data-act="export-open"]');
  await a.until(() => a.$('.wlink'), 3000, 'the same link');
  t.check(link.endsWith(a.text('.wlink').split('/s/')[1]), 'it is the same link next time');

  t.step('C. Turn it off');
  a.tap('[data-act="share-stop"]');
  t.check(/Confirm/.test(a.text('[data-act="share-stop"]')) && (await s.fetch('GET', link)).status === 200, 'one tap only asks');
  a.tap('[data-act="share-stop"]');
  await a.until(() => /Create a web link/.test(a.text('#exportsheet')), 4000, 'no link');
  t.check((await s.fetch('GET', link)).status === 404 && !/web link on/.test(a.text('.i-m')), 'the link opens nothing any more');

  t.step('D. A server that can\'t yet');
  old = true;
  const b = await t.reopen(a, { state, routes: HEALTH.concat(AI) });
  await b.booted();
  await b.until(() => b.$('[data-act="idea"]'), 8000, 'the channel'); b.tap('[data-act="idea"]');
  await b.until(() => b.$('.i-top [data-act="export-open"]'), 6000, 'the idea'); b.tap('.i-top [data-act="export-open"]');
  await b.until(() => b.$('[data-act="share-link"]'), 4000, 'the sheet'); b.tap('[data-act="share-link"]');
  await b.until(() => /1\.4\.0: redeploy worker/.test(b.text('#toast') || ''), 5000, 'why not');
  t.check(!s.sql.prepare('SELECT share_code FROM ideas').get().share_code && !b.log.shares.length && !b.$('[data-act="share-link"]').disabled, 'nothing is shared, and the button is ready again');
  await t.close(b);
});
