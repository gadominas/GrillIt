// 09 voice by hand: 🔊 reads the question without listening; 🎤 listens; "say that again" repeats and stops,
// "leave it open" leaves it open, and silence answers nothing and says so.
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

scenario('voice by hand: 🔊 reads, 🎤 listens; "repeat" and "leave it open"', async (t) => {
  const a = await startGrill(t, 3);
  a.tap('[data-act="voice-read"]');
  await a.until(() => said.length, 2000, 'the question read');
  t.check(/first real user/.test(said.join(' ')) && !a.log.dictations.length, '🔊 reads it without listening');
  a.say('Say that again', 'leave it open');
  a.tap('[data-act="voice-mic"]');
  await a.until(() => said.filter((x) => /^Question 1\./.test(x)).length === 2, 4000, 'the question again');
  t.check(!(await a.within(() => a.log.dictations.length > 1, 1200)) && !a.$('.listening'), '"Say that again" repeats the question, without opening dictation');
  a.tap('[data-act="voice-mic"]');
  await a.until(() => /key pays/.test(a.text('.gq-q') || ''), 6000, 'question 2');
  t.check(said.filter((x) => /^Question 1\./.test(x)).length === 2 && a.log.dictations.length === 2, 'one dictation per tap');
  t.check(items(a).length === 1 && items(a)[0].src === 'open', 'answering nothing itself; "leave it open" then leaves it open');
  a.tap('[data-act="voice-mic"]');   // nothing said
  await a.until(() => /didn't catch that/.test(a.text('#toast') || ''), 4000, 'the message');
  t.check(items(a).length === 1, 'silence answers nothing, and says so');
  await t.close(a);
});
