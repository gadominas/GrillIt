// 07 An answer made by 1.5.0 that reached review with no question on its card (the AI had nothing to ask) posts as
// written in 1.5.1: the posted answer becomes the author's decision on its card. It used to fail with "Answer at least one question first".
const { scenario, ai } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');

const AI = ai({ answers: [
  [/You write the author's reply to a teammate's comment/, { body: 'Only on a booking marked as a test, Donatas; the camera runs only during the five-second approval window.' }],
  [/You rewrite an idea/, { title: 'Thumbs-up approval for test bookings', body: 'A doctor approves a test booking with a thumbs-up.' }],
  [/You grill one idea/, (sys, user) => {
    if (/focused grill on one comment/.test(sys)) return { done: true, summary: 'The card already answers it.', recommended: 'Only on a booking marked as a test; the camera runs only during the five-second approval window.' };
    return /Questions asked so far: 0/.test(user) ? { question: 'Who approves?', why: '', recommended: 'The doctor on duty.', branch: 'Users' } : { done: true };
  }],
] });

scenario('a stuck answer from 1.5.0 posts as written, with the edits kept', async (t) => {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;
  const a = await t.open({ state, routes: AI, kc: { GRILLIT_OPENAI_KEY: 'sk-test', GRILLIT_ANTHROPIC_KEY: 'sk-ant-test' }, args: { queryParameters: { create: code } } });
  a.answer(['Frontly']);
  await a.booted();
  await a.until(() => a.$('[data-act="new"]'), 8000, 'the channel');
  a.tap('[data-act="new"]'); await a.until(() => a.$('#nt'), 2000, 'the form');
  a.type('#nt', 'Thumbs-up approval'); a.type('#nb', 'A doctor approves a test booking with a thumbs-up gesture on camera.');
  a.tap('[data-act="grill-start"]');
  await a.until(() => a.$('[data-act="ans-acc"]'), 6000, 'the question');
  a.tap('[data-act="ans-acc"]');
  await a.until(() => a.$('#rt'), 6000, 'the review');
  a.tap('[data-act="grill-post"]');
  await a.until(() => a.$('#cb'), 8000, 'the idea page');
  const ideaId = s.sql.prepare('SELECT id FROM ideas').get().id, chId = s.sql.prepare('SELECT id FROM channels').get().id;
  s.sql.prepare("INSERT INTO devices (id, secret_hash, created_at) VALUES ('dev-d', 'hash-d', 1)").run();
  s.sql.prepare("INSERT INTO members (id, channel_id, device_id, display_name, role, joined_at) VALUES ('m-d', ?, 'dev-d', 'Donatas', 'member', 1)").run(chId);
  s.sql.prepare("INSERT INTO comments (id, idea_id, version, member_id, body, created_at) VALUES ('c-d', ?, 1, 'm-d', 'What is the trigger for the doctor to show the gesture? Is he filmed all the time?', 1)").run(ideaId);
  await t.close(a);
  const stuck = { id: 'dstuck', ch: chId, ideaId, version: 1, title: 'Thumbs-up approval for test bookings', body: 'A doctor approves a test booking with a thumbs-up.',
    items: [], current: null, state: 'review', error: '', summary: '', provider: 'openai', model: 'gpt', createdAt: 1, updatedAt: Date.now(),
    rewrite: { title: 'Thumbs-up approval for test bookings', body: 'My own edited answer: no, the doctor is not filmed all the time.', provider: 'openai' },
    replyTo: { id: 'c-d', author: 'Donatas', body: 'Is he filmed all the time?', version: 1, card: [] } };
  const dpath = Object.keys(a.shared.files).find((k) => /\/drafts\.json$/.test(k));   // a reopen keeps the phone's files: put the stuck draft there
  a.shared.files[dpath] = JSON.stringify({ dstuck: stuck });
  const a2 = await t.reopen(a, { state, routes: AI, kc: { GRILLIT_OPENAI_KEY: 'sk-test' } });
  await a2.booted();
  await a2.until(() => a2.$('.chcard') || a2.$('[data-act="back"]'), 6000, 'a screen');
  if (a2.$('.chcard')) a2.tap('.chcard'); else if (!a2.$('[data-act="grill-resume"]')) a2.tap('[data-act="back"]');
  await a2.until(() => a2.$('[data-act="grill-resume"]'), 6000, 'the stuck draft in the channel');
  t.check(/Answer to Donatas/.test(a2.text('.draft')), 'it shows as an answer to Donatas');
  a2.tap('[data-act="grill-resume"]');
  await a2.until(() => a2.$('#rb'), 6000, 'its review');
  t.check(/0 questions/.test(a2.text('.review .note')), 'the review is the one in the screenshot: 0 questions');
  a2.tap('[data-act="grill-post"]');
  await a2.until(() => a2.$('.cmt.reply.grilled'), 8000, 'the posted answer');
  const row = s.sql.prepare("SELECT body, card FROM comments WHERE parent_id = 'c-d'").get();
  t.check(row && /My own edited answer/.test(row.body), 'it posts with the edits kept');
  t.check(row && JSON.parse(row.card).items.length === 1 && /Is this your answer to Donatas/.test(JSON.parse(row.card).items[0].q) && JSON.parse(row.card).items[0].src === 'own', 'and the answer itself on its card, as the author\'s own');
  await t.close(a2);
});
