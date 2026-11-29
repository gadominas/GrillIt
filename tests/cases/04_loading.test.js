// 04 loading never hangs silently: a channel that fails to load says why, with Try again; the live log shows and copies
const { scenario } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');

scenario('loading: a failure says why, Try again recovers, and the log shows what happened', async (t) => {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;
  let fail = false;
  const FLAKY = [{ name: 'a flaky channel', match: (u) => fail && /\/channels\/[^/]+\/ideas/.test(u), respond: { status: 503, json: { error: 'The server is busy. Try again in a moment.' } } }];
  const a = await t.open({ state, routes: FLAKY, args: { queryParameters: { create: code } } });
  a.answer(['Team ideas']);
  await a.booted();
  await a.until(() => a.$('.chhead'), 8000, 'the new channel');

  t.step('A. The start-up and every request are in the log, live');
  const logs = a.win().__logs || [];
  t.see('first lines', logs.slice(0, 6).join(' | '));
  t.check(logs.some((l) => /reading data/.test(l)) && logs.some((l) => /data handed to the page/.test(l)), 'the start-up steps reached the page as they happened');
  t.check(logs.some((l) => /api POST \/channels 200/.test(l)), 'server requests too, with their status');

  t.step('B. A channel that fails to load says why, with Try again');
  const secret = a.kc.GRILLIT_DEVICE_SECRET, chId = s.sql.prepare('SELECT id FROM channels').get().id;
  const token = JSON.parse((await s.fetch('POST', `https://grillit.test/channels/${chId}/invites`, '{}', 'Bearer ' + secret)).text).link.split('/i/')[1];
  fail = true;   // a second iPhone joins while the server can't list the channel's ideas
  const b = await t.open({ state, routes: FLAKY, settings: { cfg: { serverUrl: 'https://grillit.test' }, displayName: 'Bohdan', aiInvite: { off: true } }, args: { queryParameters: { invite: token } } });
  await b.booted();
  await b.until(() => b.$('.loading.stuck'), 8000, 'the failed load');
  t.see('on screen', b.text('.loading'));
  t.check(/Couldn't load this/.test(b.text('.loading .ld-t')) && /busy/.test(b.text('.loading .ld-m')), 'it says it couldn\'t load, and why, instead of "Loading…" for good');
  t.check(!!b.$('.loading [data-act="ch"]') && !!b.$('.loading [data-act="log-open"]'), 'with Try again and Show what\'s happening');
  fail = false;
  b.tap('.loading [data-act="ch"]');
  await b.until(() => !b.$('.loading') && b.$('.empty, .icard'), 6000, 'the channel after Try again');
  t.check(true, 'Try again loads it');
  await t.close(b);

  t.step('C. What\'s happening, from Settings, and Copy');
  a.tap('[data-act="cfgopen"]');
  await a.until(() => a.$('#cfgsheet [data-act="log-open"]'), 3000, 'the row in Settings');
  a.tap('#cfgsheet [data-act="log-open"]');
  await a.until(() => /cache\.json/.test(a.text('#logpre') || ''), 4000, 'the log with the start-up lines');
  t.check(/api GET \/me\/channels/.test(a.text('#logpre')) && /reading data/.test(a.text('#logpre')), 'it has the start-up, file and server lines');
  t.check(!/Bearer|[0-9a-f]{64}/.test(a.text('#logpre')), 'and no secrets');
  a.tap('[data-act="log-copy"]');
  await a.until(() => (a.log.copied || []).length, 3000, 'the copy');
  t.check(/reading data/.test(a.log.copied[a.log.copied.length - 1]), 'Copy puts the whole log on the clipboard');
  await t.close(a);
});
