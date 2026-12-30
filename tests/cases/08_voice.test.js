// 08 voice in the app: 🎙 Voice reads each new question and its recommendation aloud, then stops: dictation never opens by
// itself. The author taps an answer, or 🎤 to speak it: "accept" accepts, a longer reply is the author's own answer.
const { scenario, ai } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');

const asked = (user) => +((user.match(/Questions asked so far: (\d+)/) || [])[1] || 0);
const QS = [
  { question: 'Who is the first real user?', why: 'It decides distribution', recommended: 'One engineering team, as a pilot.', branch: 'Users', raisedBy: null },
  { question: 'Whose key pays for the grilling?', why: 'Cost decides who can post', recommended: 'Each member brings their own key.', branch: 'Cost', raisedBy: null },
  { question: 'How will you know it worked?', why: 'A pilot needs an end', recommended: 'Ideas posted per month.', branch: 'Measure', raisedBy: null },
];
const AI = (n) => ai({ answers: [
  [/You rewrite an idea/, { title: 'Grilled ideas', body: 'Ideas are grilled before the team sees them.' }],
  [/You grill one idea/, (sys, user) => QS.slice(0, n)[asked(user)] || { done: true, summary: 'Enough.' }],
] });

// The page's iPhone voice, stood in for before the page starts: each utterance is recorded and ends at once
const said = [];
const page = (w) => {
  w.SpeechSynthesisUtterance = function (t) { this.text = t; };
  w.speechSynthesis = { getVoices: () => [{ name: 'Samantha (Enhanced)', voiceURI: 'sam', lang: 'en-US', default: true }, { name: 'Daniel', voiceURI: 'dan', lang: 'en-GB' }],
    speak(u) { said.push(u.text); setTimeout(() => u.onend && u.onend(), 5); }, cancel() {}, pause() {}, resume() {}, addEventListener() {} };
};

async function startGrill(t, n) {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;
  const a = await t.open({ state, routes: AI(n), kc: { GRILLIT_ANTHROPIC_KEY: 'sk-ant-test' }, page, args: { queryParameters: { create: code } } });
  a.answer(['Platform ideas']);
  await a.booted();
  await a.until(() => a.$('[data-act="new"]'), 8000, 'the channel');
  a.tap('[data-act="new"]');
  await a.until(() => a.$('#nt'), 2000, 'the form');
  a.type('#nt', 'Grilled ideas'); a.type('#nb', 'Ideas are grilled one question at a time before the team sees them.');
  a.tap('[data-act="grill-start"]');
  await a.until(() => /first real user/.test(a.text('.gq-q') || ''), 6000, 'the first question');
  return a;
}
const items = (a) => Object.values(a.json(a.path('drafts.json')) || {})[0].items;

scenario('voice mode: each question read aloud, then the author decides', async (t) => {
  const a = await startGrill(t, 2);
  t.check(!!a.$('[data-act="voice-toggle"]') && !!a.$('[data-act="voice-read"]') && !!a.$('[data-act="voice-mic"]'), 'the grill has 🎙 Voice, Listen to question and 🎤 Answer by voice');
  a.say('Accept.', 'Each member brings their own key, and their team pays for it.');

  t.step('A. 🎙 Voice on: question 1 is read, and that is all');
  a.tap('[data-act="voice-toggle"]');
  await a.until(() => said.some((x) => /One engineering team/.test(x)), 4000, 'the recommendation read');
  t.check(!(await a.within(() => a.log.dictations.length, 1500)) && /first real user/.test(a.text('.gq-q')) && !a.$('.listening'), 'then it stops: no dictation, the question waits');
  t.check(!!a.$('[data-act="ans-acc"]') && !!a.$('[data-act="voice-mic"]') && /recommends|One engineering/.test(said[said.length - 1]) && !/give your own answer/.test(said.join(' ')), 'the recommendation is the last thing said, and every answer is there to tap');
  a.tap('[data-act="voice-mic"]');
  await a.until(() => /key pays/.test(a.text('.gq-q') || ''), 6000, 'question 2, after "Accept."');
  t.see('said first', said[0]);
  t.check(/^Question 1\./.test(said[0]) && /first real user/.test(said.join(' ')) && /Claude recommends\. One engineering team/.test(said.join(' ')), 'the question, why and the recommendation are read');
  t.check(items(a)[0].src === 'accepted', '"Accept." accepts the recommendation');

  t.step('B. The next question is read by itself; a longer reply is the author\'s own answer');
  await a.until(() => said.some((x) => /own key/.test(x)), 4000, 'question 2 read');
  t.check(!(await a.within(() => a.log.dictations.length > 1, 1200)), 'and it stops again');
  a.tap('[data-act="voice-mic"]');
  await a.until(() => a.$('#rb'), 8000, 'the write-up');
  t.check(/Question 2\./.test(said.join(' ')), 'question 2 was read without a tap');
  const it = items(a);
  t.check(it[1].src === 'own' && /their team pays for it/.test(it[1].a), 'the spoken answer is saved word for word as the author\'s own (' + it[1].src + ')');
  t.check(a.log.dictations.length === 2, 'dictation opened only for the two taps on 🎤 (' + a.log.dictations.length + ')');
  await a.until(() => said.some((x) => /write-up is ready/.test(x)), 3000, 'the write-up said');
  t.check(true, 'and the write-up being ready is said');
  const pref = await a.within(() => a.log.bridge.some((b) => /"type":"set","k":"voiceMode","v":true/.test(decodeURIComponent(b.url))), 2000);
  t.check(pref, 'voice mode is remembered');
  await t.close(a);
});
