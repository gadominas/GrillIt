// 06 Grill this when the AI has nothing to ask (the idea's card already answers the comment): the author confirms the
// answer instead, and it posts with a one-question card. Before 1.5.1 this reached review with 0 questions and couldn't post.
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

scenario('Grill this with nothing to ask: the author confirms, and the answer posts', async (t) => {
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
  a.tap('[data-act="refresh"]');
  await a.until(() => a.$('[data-act="grill-comment"]'), 6000, 'Grill this');
  a.tap('[data-act="grill-comment"]');
  await a.until(() => a.$('.gq-q'), 8000, 'a question, though the AI had none');
  t.see('question', a.text('.gq-q') + ' / ' + a.text('.rec p'));
  t.check(/Is this your answer to Donatas\?/.test(a.text('.gq-q')) && /five-second approval window/.test(a.text('.rec p')), 'the author is asked to confirm the answer the AI would give');
  a.tap('[data-act="ans-acc"]');
  await a.until(() => a.$('#rb') && /Your answer to Donatas/.test(a.text('.review')), 8000, 'the answer to review');
  t.check(/1 question/.test(a.text('.review .note')), 'its card has the confirmation on it');
  a.tap('[data-act="grill-post"]');
  await a.until(() => a.$('.cmt.reply.grilled'), 8000, 'the posted answer');
  const row = s.sql.prepare("SELECT card FROM comments WHERE parent_id = 'c-d'").get();
  t.check(row && JSON.parse(row.card).items.length === 1 && JSON.parse(row.card).items[0].src === 'accepted', 'it posts under the comment, with a one-question card');
  await t.close(a);
});
