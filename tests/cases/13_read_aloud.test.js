// 13 read aloud (blueprint 1.2.4): with an OpenAI key the ✦ AI voice reads by default; the TL;DR and the full idea show the
// sentence being read; the player, the text view and Settings › Listening work; a failed AI voice carries on with the iPhone's
const { scenario, ai } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');

let broken = false; const speech = [], said = [], played = [];
const page = (w) => {
  w.SpeechSynthesisUtterance = function (t) { this.text = t; };
  w.speechSynthesis = { getVoices: () => [{ name: 'Samantha (Enhanced)', voiceURI: 'sam', lang: 'en-US', default: true }], speak(u) { said.push(u.text); setTimeout(() => u.onend && u.onend(), 5); }, cancel() {}, pause() {}, resume() {}, addEventListener() {} };
  w.HTMLMediaElement.prototype.pause = function () {};
  w.HTMLMediaElement.prototype.play = function () { if (/^data:audio\/mpeg/.test(this.src)) { played.push(this); w.__au = this; } return Promise.resolve(); };   // the scenario decides when a piece ends
};
const SPEECH = [{ name: 'openai speech', match: 'https://api.openai.com/v1/audio/speech', respond: (req) => { speech.push(req.json()); return broken ? { status: 429, json: { error: { message: 'Quota exceeded' } } } : { body: 'ID3-mp3', type: 'audio/mpeg' }; } }];
const AI = ai({ answers: [
  [/You write the TL;DR/, { gist: 'A shared cache stops the same work twice.', numbers: [], flow: [{ icon: '📦', text: 'Build once' }, { icon: '⚡', text: 'Reuse it' }], points: [{ icon: '👥', label: 'For', text: 'Backend teams' }] }],
  [/You rewrite an idea/, { title: 'Shared build cache', body: 'Pipelines rebuild the same modules. A shared cache stops that.\n\n- Keyed by commit\n- One flag skips it' }],
  [/You grill one idea/, (sys, user) => /asked so far: 0/.test(user) ? { question: 'Where does the cache live?', why: 'Cost', recommended: 'In the storage we already pay for.', branch: 'Cost' } : { done: true, summary: 'Enough.' }],
] });

scenario('read aloud: the AI voice, highlighting, the player and its settings', async (t) => {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;
  const a = await t.open({ state, routes: SPEECH.concat(AI), page, kc: { GRILLIT_OPENAI_KEY: 'sk-test' }, settings: { aiProvider: 'openai' }, args: { queryParameters: { create: code } } });
  a.answer(['Platform ideas']); await a.booted();
  await a.until(() => a.$('[data-act="new"]'), 8000, 'the channel'); a.tap('[data-act="new"]');
  await a.until(() => a.$('#nt'), 2000, 'the form'); a.type('#nt', 'Shared cache'); a.type('#nb', 'Pipelines rebuild the same modules on every run.'); a.tap('[data-act="grill-start"]');
  await a.until(() => a.$('.gq-q'), 6000, 'the question');

  t.step('A. A question in the AI voice, then nothing by itself');
  a.say('accept');
  a.tap('[data-act="voice-toggle"]');
  await a.until(() => played.length === 1, 6000, 'the AI voice playing');
  t.check(speech[0].model === 'gpt-4o-mini-tts' && speech[0].voice === 'coral' && /Where does the cache live\?/.test(speech[0].input) && /OpenAI recommends\. In the storage/.test(speech[0].input), 'with an OpenAI key, OpenAI\'s voice reads it, without a setting');
  t.check(!said.length && !a.$('#player').hidden && /Question/.test(a.text('#plMode')) && /✦ AI voice/.test(a.text('#plSub')), 'the player says QUESTION and ✦ AI voice');
  t.check(!!a.$('.gq-q .rs') && !!a.$('.rec .rs'), 'the question on screen is ready to be highlighted');
  a.win().__au.onended();
  await a.until(() => a.$('#player').hidden, 3000, 'the end of the reading');
  t.check(!(await a.within(() => a.log.dictations.length, 1500)) && /Where does the cache live/.test(a.text('.gq-q')), 'read to the end, it stops: no dictation');
  a.tap('[data-act="voice-mic"]');
  await a.until(() => a.$('#rt'), 8000, 'the write-up, after "accept"');
  t.check(a.log.dictations.length === 1, '🎤 listens once, and "accept" is taken');
  a.tap('[data-act="voice-toggle"]');
  a.tap('[data-act="grill-post"]');
  await a.until(() => a.$('.tl-gist') && a.$('#player').hidden, 8000, 'the TL;DR');

  t.step('B. The TL;DR, highlighted where it is');
  played.length = 0;
  a.tap('[data-act="listentldr"]');
  await a.until(() => played.length, 6000, 'the voice');
  t.check(/TL;DR/.test(a.text('#plMode')) && a.$$('.tldr .rs').length >= 4, 'TL;DR mode, its sentences marked in place');
  a.tap('#player [data-act="plread"]');
  t.check(!!a.$('#readsheet.open .ra-p') && /Shared build cache/.test(a.text('#readsheet .ra-h')), 'Text shows all of it');
  a.tap('#readsheet [data-act="raclose"]');
  a.tap('#player [data-act="plpause"]');
  t.check(/paused/.test(a.text('#plSub')), 'Pause pauses');
  a.tap('#player [data-act="plstop"]');
  t.check(a.$('#player').hidden && !a.$('.tldr .rs'), 'Stop stops and clears the marks');

  t.step('C. The full idea; when the AI voice fails, the iPhone voice carries on');
  s.sql.prepare("INSERT INTO comments (id, idea_id, version, member_id, body, created_at) SELECT 'c1', i.id, 1, i.author_id, 'Start with three pipelines.', 5 FROM ideas i").run();
  a.tap('[data-act="refresh"]');
  await a.until(() => /three pipelines/.test(a.text('.cmts')), 6000, 'a comment');
  broken = true;
  a.tap('[data-act="listenarticle"]');
  await a.until(() => said.length, 6000, 'the iPhone voice');
  t.check(/AI voice failed: Quota exceeded/.test(a.text('#toast')), 'it says why');
  await a.until(() => a.$('#player').hidden, 6000, 'the end');
  t.check(/By /.test(said.join(' ')) && /Keyed by commit\./.test(said.join(' ')) && /One flag skips it\./.test(said.join(' ')), 'title, author and every line are read');
  t.check(/What was decided[\s\S]*Where does the cache live\?[\s\S]*storage we already pay for[\s\S]*Comments[\s\S]*Start with three pipelines/.test(said.join(' ')) && !/Still open/.test(said.join(' ')), 'then the decisions and the comments; nothing is open, so that part is left out');
  broken = false;

  t.step('D. Settings › Listening');
  a.tap('[data-act="cfgopen"]');
  await a.until(() => a.$('#cfgsheet [data-k="speechEngine"]'), 3000, 'Listening');
  t.check(/on/.test(a.$('#cfgsheet [data-k="speechEngine"][data-v="ai"]').className) && a.$$('#cfgsheet .ttsvoicesel option').length === 13, 'AI voice is on, with 13 voices');
  const sel = a.$('#cfgsheet .ttsvoicesel'); sel.value = 'marin'; sel.dispatchEvent(new (a.win().Event)('change', { bubbles: true }));
  const n = speech.length;
  await a.until(() => /"ttsVoice":"marin"/.test(a.files[a.path('settings.json')]), 4000, 'the choice saved');
  a.tap('#cfgsheet [data-act="voicetest"]');
  await a.until(() => speech.length > n, 4000, 'the test');
  t.check(speech[speech.length - 1].voice === 'marin', 'Test the voice uses the chosen voice');
  a.tap('#player [data-act="plstop"]');
  a.tap('#cfgsheet [data-k="speechEngine"][data-v="device"]');
  await a.until(() => a.$('#cfgsheet select.voicesel:not(.ttsvoicesel)'), 3000, 'the iPhone voices');
  t.check(/Samantha — Enhanced/.test(a.text('#cfgsheet select.voicesel')), 'iPhone voices are listed with their quality');
  const u = a.json(a.path('usage.json'));
  t.check(u.p.openai.features.speech.chars > 50, 'characters read aloud are counted');
  await t.close(a);
});
