// 10 hands-free with Siri: the "Grill my idea" shortcut runs the script with "voice", then "voice <what was said>",
// and Siri says what the script returns, until a reply begins with "Done". No window opens on these runs.
const { scenario, ai } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');

const asked = (user) => +((user.match(/Questions asked so far: (\d+)/) || [])[1] || 0);
const AI = ai({ answers: [
  [/You rewrite an idea/, { title: 'Grilled ideas', body: 'Ideas are grilled before the team sees them.' }],
  [/You grill one idea/, (sys, user) => [
    { question: 'Who is the first real user?', why: 'It decides distribution', recommended: 'One engineering team, as a pilot.', branch: 'Users', raisedBy: null },
    { question: 'Whose key pays for the grilling?', why: 'Cost decides who can post', recommended: 'Each member brings their own key.', branch: 'Cost', raisedBy: null },
  ][asked(user)] || { done: true, summary: 'Enough.' }],
] });
const KEY = { GRILLIT_ANTHROPIC_KEY: 'sk-ant-test' };

scenario('Siri: a grill by voice, turn by turn, to the write-up', async (t) => {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;

  t.step('A. Before anything is set up, Siri says what is missing');
  const fresh = await t.open({ state, routes: AI, siri: true, args: { shortcutParameter: 'voice' } });
  await fresh.until(() => fresh.log.shortcutOutput, 6000, 'the reply');
  t.see('no key', fresh.log.shortcutOutput);
  t.check(/^Done\. GrillIt needs your Claude or OpenAI key/.test(fresh.log.shortcutOutput) && !fresh.log.windows.length, 'no key: a reply that ends the shortcut, and no window');
  await t.close(fresh);

  t.step('B. An idea started in the app, then left');
  const a = await t.open({ state, routes: AI, kc: KEY, args: { queryParameters: { create: code } } });
  a.answer(['Platform ideas']);
  await a.booted();
  await a.until(() => a.$('[data-act="new"]'), 8000, 'the channel');
  a.tap('[data-act="new"]');
  await a.until(() => a.$('#nt'), 2000, 'the form');
  a.type('#nt', 'Grilled ideas'); a.type('#nb', 'Ideas are grilled one question at a time before the team sees them.');
  a.tap('[data-act="grill-start"]');
  await a.until(() => /first real user/.test(a.text('.gq-q') || ''), 6000, 'the first question');
  await t.close(a);

  let prev = a;
  const turn = async (param) => {
    const r = await t.reopen(prev, { state, routes: AI, siri: true, args: { shortcutParameter: param } });
    await r.until(() => r.log.shortcutOutput, 8000, 'Siri\'s reply to "' + param + '"');
    t.see(param, r.log.shortcutOutput);
    await t.close(r); prev = r;
    return r.log.shortcutOutput;
  };
  const items = () => Object.values(prev.json(prev.path('drafts.json')) || {})[0].items;

  t.step('C. "Hey Siri, Grill my idea"');
  const q1 = await turn('voice');
  t.check(/^Question 1\. Who is the first real user\?/.test(q1) && /Claude recommends: One engineering team/.test(q1) && /Accept, leave it open, or give your own answer\.$/.test(q1), 'Siri reads the question waiting in the app, with its recommendation');
  t.check(!prev.log.windows.length, 'without opening a window');

  t.step('D. Spoken answers');
  const q2 = await turn('voice yes');
  t.check(/^Accepted\. Question 2\. Whose key pays/.test(q2) && items()[0].src === 'accepted', '"yes" accepts, and the next question comes');
  const again = await turn('voice repeat that');
  t.check(/^Question 2\./.test(again) && items().length === 1, '"repeat that" says it again and answers nothing');
  const end = await turn('voice Each member brings their own key, and their team pays');
  t.check(/^Done\. Got it\. That's enough questions\. "Grilled ideas" is written up/.test(end) && /Open GrillIt to check it and post it\./.test(end), 'the last answer ends the shortcut with the write-up ready to check');
  const it = items();
  t.check(it[1].src === 'own' && /their team pays/.test(it[1].a), 'the spoken answer is saved as the author\'s own, word for word');
  t.check(Object.values(prev.json(prev.path('drafts.json')))[0].state === 'review', 'the draft waits in the app, written up, for review');

  t.step('E. Asked again, Siri says it is ready to post');
  const after = await turn('voice');
  t.check(/^Done\. "Grilled ideas" is written up/.test(after), 'a written-up grill isn\'t asked again');

  t.step('F. Answered by Siri while the app is still open: the app takes the answer over, never overwrites it');
  const dp = prev.path('drafts.json');
  const open1 = JSON.parse(prev.files[dp]), id = Object.keys(open1)[0];
  Object.assign(open1[id], { items: [], state: 'asking', rewrite: null, current: { q: 'Who is the first real user?', why: '', rec: 'One team.', branch: 'Users', raisedBy: '' }, updatedAt: 1000 });
  prev.files[dp] = JSON.stringify(open1);
  const app = await t.open({ from: prev, state, routes: AI, kc: KEY });
  await app.booted();
  const siri = await t.open({ from: app, state, routes: AI, siri: true, args: { shortcutParameter: 'voice My spoken answer, given to Siri' } });
  await siri.until(() => siri.log.shortcutOutput, 8000, 'Siri\'s reply');
  await t.close(siri);
  app.tap('[data-act="cfgopen"]');
  await app.until(() => app.$('#cfgsheet [data-act="look"][data-v="compact"]'), 4000, 'Settings');
  app.tap('#cfgsheet [data-act="look"][data-v="compact"]');   // the open app saves everything
  await app.until(() => /compact/.test(app.files[app.path('settings.json')]), 4000, 'the save');
  const kept = JSON.parse(app.files[dp])[id];
  t.check(kept.items.length === 1 && /given to Siri/.test(kept.items[0].a), 'the open app\'s save keeps the answer given to Siri');
  // the refresh that follows start-up must be back before the window closes, or its answer reaches a page that is gone
  await app.until(() => (app.win().__logs || []).some((l) => /api GET \/channels\/[^ ]+\/ideas/.test(l)), 6000, 'the start-up refresh');
  await t.wait(150);
  await t.close(app);
});
