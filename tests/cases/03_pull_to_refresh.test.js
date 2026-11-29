// 03 pull to refresh (app-blueprints · pull-to-refresh 1.0.0): a full pull refreshes and the pill goes once the
// Scriptable side answers; a short pull cancels; a sideways swipe and an open sheet never start one
const { scenario } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');

scenario('pull down at the top to refresh', async (t) => {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;
  const a = await t.open({ state, args: { queryParameters: { create: code } } });
  a.answer(['Platform ideas']);
  await a.booted();
  await a.until(() => /Platform ideas/.test(a.text('.chhead h2') || ''), 8000, 'the channel page');
  // a finger on the page, with the testkit's own touch helper (the listeners are on the document, passive)
  const touch = (type, x, y) => a.touch(type.replace('touch', ''), 'main', x || 0, y || 0);
  const pill = () => a.$('#ptr'), label = () => (a.text('#ptr .ptrt') || '').trim(), shown = () => +(pill().style.opacity || 0) > 0;

  t.step('Never over the launch screen');
  t.check(pill() && !shown(), 'the pill is there, hidden');
  if (a.$('#splash:not(.gone)')) {
    touch('touchstart', 200, 120); touch('touchmove', 200, 300); touch('touchend');
    t.check(!shown() && !pill().classList.contains('busy'), 'a pull during the launch screen does nothing');
    await a.until(() => !a.$('#splash:not(.gone)'), 6000, 'the launch screen to finish');
  }

  t.step('A full pull: Release to refresh, then Refreshing…, then gone once the new data is in');
  touch('touchstart', 200, 120); touch('touchmove', 200, 170);
  t.check(label() === 'Pull to refresh' && shown(), 'a short way down: Pull to refresh');
  touch('touchmove', 200, 280);
  t.check(label() === 'Release to refresh' && pill().classList.contains('ready'), 'past the threshold: Release to refresh, in the accent');
  touch('touchend');
  t.check(label() === 'Refreshing…' && pill().classList.contains('busy'), 'released: Refreshing…');
  await a.until(() => !pill().classList.contains('busy') && label() === 'Pull to refresh' && !shown(), 6000, 'the pill to go once the Scriptable side answers');
  t.check(true, 'the refresh finished and the pill went (no safety reset needed)');

  t.step('A short pull cancels; a sideways swipe never starts one');
  touch('touchstart', 200, 120); touch('touchmove', 200, 180); touch('touchend');
  t.check(!pill().classList.contains('busy') && !shown(), 'let go before the threshold: nothing happens');
  touch('touchstart', 100, 120); touch('touchmove', 260, 190);
  t.check(!shown(), 'a sideways swipe: no pill'); touch('touchend');

  t.step('Never over a sheet');
  a.tap('[data-act="chsettings"]');
  await a.until(() => a.$('#chsheet.open'), 4000, 'the members sheet');
  touch('touchstart', 200, 120); touch('touchmove', 200, 300); touch('touchend');
  t.check(!shown() && !pill().classList.contains('busy'), 'with the members sheet open, a pull does nothing');

  t.check(a.$('[data-act="refresh"]'), 'the visible Refresh button is still there');
  await t.close(a);
  t.check(!a.problems().length, 'no problems: ' + a.problems().join(' | '));
});
