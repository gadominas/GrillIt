// GrillIt's one-minute promo film (app-blueprints repo-site PROMO.md): Alex, from the site's story, has a rough idea
// and no wish to write a long document or sit through a meeting about it. Built for GrillIt 1.13.0: the last chapter
// shares a web link (1.12.0), opens the export for a coding agent and marks the idea Done (1.13.0). The app's part is the real GrillIt.js in the
// Scriptable emulator on the real server code with the invented team (scenario.js), and the AI's answers scripted in
// video.js, with a pause like a model's. The natural voice (1.8.0) is OpenAI's speech with a demo key: the take gets
// silent MP3s as long as the words would take, so the player and the highlighting run as on the phone; the film's
// own narration is the only sound.
//
//   node ../app-blueprints/repo-site/tools/promo.js .     → docs/media/promo.mp4, site/assets/media/promo.vtt, promo-poster.jpg
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const video = require('./video');
const text = (el) => `(document.querySelector(${JSON.stringify(el)}) || {}).textContent || ''`;

// When a chapter's narration says a word, in ms from the chapter's start (timing.json, written by the voice step).
function word(id, w) {
  const T = JSON.parse(fs.readFileSync(path.join(__dirname, 'raw', 'promo', 'timing.json'), 'utf8'));
  const b = T.beats.find((x) => x.id === id), hit = b && b.words.find((x) => x[0].toLowerCase().replace(/[^a-z]/g, '').startsWith(w.toLowerCase()));
  if (!hit) throw new Error(`no word "${w}" in the ${id} narration`);
  return Math.round((T.lead + hit[1]) * 1000);
}

// OpenAI speech for the take: silence about as long as the text takes to say (20 characters a second, a brisk voice)
const SILENT = path.join(os.tmpdir(), 'grillit-promo-speech');
function silence(chars) {
  const s = Math.max(0.8, Math.round(chars / 20 * 10) / 10), f = path.join(SILENT, `${s}.mp3`);
  if (!fs.existsSync(f)) {
    fs.mkdirSync(SILENT, { recursive: true });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', String(s), '-c:a', 'libmp3lame', '-b:a', '32k', f]);
  }
  return f;
}
const speech = { match: 'api.openai.com/v1/audio/speech', respond: (req) => ({ file: silence(String((req.json() || {}).input || '').length), contentType: 'audio/mpeg' }) };

// video.js's scripted AI answers, with a shorter pause for the film (0.7 s, not 1.6 s), so each question stays on
// screen while the voice talks about it. video.js waits with setTimeout before its first await: only that call is shortened.
const AI_PAUSE = 700;
const ai = video.routes.map((r) => Object.assign({}, r, { respond: (req, m) => {
  const st = global.setTimeout;
  global.setTimeout = (f, ms, ...a) => st(f, Math.min(ms, AI_PAUSE), ...a);
  try { return r.respond(req, m); } finally { global.setTimeout = st; }
} }));

module.exports = {
  voice: 'af_heart',
  say: [['\\bGrillIt\\b', 'Grill It'], ['TL;DR', 'T-L-D-R']],   // spelled for the voice; the captions keep the real words
  tagline: ['Pitch.', 'Get grilled.', 'Share.'],
  shot: Object.assign({}, video.shot, { keychain: { GRILLIT_OPENAI_KEY: 'sk-demo-0000000000000000005678' } }),   // a demo key: OpenAI's voice reads aloud
  routes: [speech].concat(ai),
  settle: 3200,
  cover: { shots: ['listen', { id: 'grill', at: 0.3 }] },   // the site's poster: the front phone, then the one behind (promo.js › cover)
  site: {
    headline: 'Alex pitches an idea in a minute',
    lead: 'A rough idea, three sharp questions, and a write-up his team can read or listen to. Then a web link anyone can read, one file a coding agent can build from, and Done when the guild is running. No long document, and no meeting.',
    label: 'Alex writes a rough idea for a backend guild; GrillIt asks him three questions, writes it up from his answers, and he posts it to his team. A natural voice reads the TL;DR aloud, he can grill it further on cost or security, he makes a web link and exports it for a coding agent, and when the guild is running he marks the idea Done',
    note: 'GrillIt\'s real screens, recorded in the Scriptable emulator with an invented team and the AI\'s answers scripted. The voice is synthetic. Not affiliated with Anthropic, OpenAI or Cloudflare.',
  },
  intro: { question: 'Got an idea for your team,<br>but it\'s still half-baked?', vo: 'Got an idea for your team, but it\'s still half-baked? Meet GrillIt.', cue: 'Meet' },
  problem: {
    title: 'Meet Alex.', line: 'He thinks the two backend teams need a guild.',
    vo: 'Alex wants a guild for the two backend teams. Pitching it usually means a long document nobody reads, then a meeting full of questions he missed. He\'d rather not.',
    props: [{ emoji: '💡', label: 'A rough idea', cue: 'wants' }, { emoji: '👥', label: 'Two backend teams', cue: 'backend' }],
    chores: [{ icon: '📄', text: 'A long document nobody reads', cue: 'document' }, { icon: '🗓️', text: 'A meeting full of questions he missed', cue: 'meeting' }],
    strike: 'not',
  },
  chapters: [
    { id: 'pitch', kick: 'Pitch', title: 'Pitch.', line: 'A couple of sentences, however rough.', min: 5,
      vo: 'He writes it down in a couple of sentences, however rough.',
      run: async (h) => {
        await h.tap('[data-act="new"]', 500);
        await h.type('#nt', 'A backend guild', 30);
        await h.type('#nb', 'Our two backend teams keep solving the same problems twice. A guild could share conventions and review designs together.', 14);
      } },
    { id: 'grill', kick: 'Get grilled', title: 'One question at a time.', line: 'Accept the recommended answer, write your own, or leave it open.', min: 8,
      vo: 'Claude grills it, one question at a time, and recommends an answer. He accepts one, leaves one open, and answers one himself.',
      run: async (h) => {
        await h.tap('[data-act="grill-start"]', 300);
        await h.until(`/Which teams/.test(${text('.gq-q')})`);
        await h.at(word('grill', 'accepts') - 500);
        await h.tap('[data-act="ans-acc"]', 0);
        await h.until(`/What does the guild decide/.test(${text('.gq-q')})`); await h.wait(800);
        await h.tap('[data-act="ans-leave"]', 300);
        await h.until(`/How will you know/.test(${text('.gq-q')})`); await h.wait(500);
        await h.tap('[data-act="ans-open-box"]', 300);
        await h.type('#ga', 'Count cross-team reviews, and ask both teams at week 12.', 12);
        await h.tap('[data-act="ans-own"]', 0);
      } },
    { id: 'post', kick: 'Share', title: 'Written up, and shared.', line: 'His answers become a post; the team sees how it was grilled.', min: 6,
      vo: 'It writes it up, and he posts it. The team sees what he answered, accepted and left open.',
      run: async (h) => {
        await h.until('!!document.querySelector("#rt")', 20000);
        await h.wait(700); await h.scrollTo(260, 900);
        await h.tap('[data-act="grill-post"]', 300);
        await h.until(`/backend guild/i.test(${text('.i-t')})`); await h.until('!!document.querySelector(".tl-gist")'); await h.wait(600);
        await h.at(word('post', 'team') - 900);
        const y = await h.page.evaluate(() => { const g = document.querySelector('.gcard'); return g ? g.getBoundingClientRect().top + scrollY - 70 : 600; });
        await h.scrollTo(y, 1500);
      } },
    { id: 'listen', kick: 'Listen', title: 'Read, or listen.', line: 'A natural voice reads the TL;DR, the sentence being read lit up.', min: 6,
      vo: 'His team can listen to the TL;DR in a natural voice, each sentence lit up as it\'s read.',
      run: async (h) => {
        const y = await h.page.evaluate(() => { const g = document.querySelector('.tldr'); return g ? g.getBoundingClientRect().top + scrollY - 70 : 0; });
        await h.scrollTo(y, 800);
        await h.tap('[data-act="listentldr"]', 0);   // the title is read first, then the gist lights up as the voice says so
      } },
    { id: 'further', kick: 'Grill further', title: 'Grill further, his way.', line: 'Aim the next questions at cost, security, or his own words.', min: 5,
      vo: 'Need more? He grills it further, aimed at cost or security.',
      run: async (h) => {
        await h.tap('[data-act="plstop"]', 200);
        await h.scrollTo(0, 700);
        await h.tap('.i-top [data-act="focus-open"]', 500);
        await h.at(word('further', 'cost') - 300);
        await h.tap('#focussheet [data-v="cost"]', 400);
        await h.tap('#focussheet [data-v="security"]', 0);
      } },
    { id: 'export', kick: 'Finish', title: 'A link, a file, and Done.', line: 'A web link anyone can read, one file for a coding agent, and a status the team sees.', min: 7,
      vo: 'When it\'s settled, he shares a web link, and exports it for a coding agent. Once the guild is running, he marks it Done.',
      run: async (h) => {
        await h.tap('#focussheet [data-act="focus-close"]', 400);
        await h.tap('.i-top [data-act="export-open"]', 300);
        await h.at(word('export', 'link') - 500);
        await h.tap('#exportsheet [data-act="share-link"]', 0);
        await h.until('!!document.querySelector("#exportsheet .wlink")', 8000);
        await h.at(word('export', 'coding') - 1300);   // the link stays in view, the file for a coding agent under it
        await h.scrollIn('document.querySelector("#exportsheet")', 'document.querySelector("#exportsheet .wlink")', 90, 1000);
        await h.at(word('export', 'running') - 600);
        await h.tap('#exportsheet [data-act="export-close"]', 400);
        await h.scrollTo(0, 400);
        await h.tap('[data-act="st-open"]', 200);
        await h.at(word('export', 'marks') - 300);
        await h.tap('.st-pick [data-act="st-set"][data-v="done"]', 0);
      } },
  ],
  outro: {
    vo: 'GrillIt. Pitch, get grilled, share. Free and open source, for your iPhone.',
    facts: ['Free and open source · for iPhone and iPad, in the free Scriptable app', 'Posting uses your own Claude or OpenAI key; the natural voice needs an OpenAI key'],
    url: 'gadominas.github.io/GrillIt',
    fine: 'An invented team, with the AI\'s answers scripted. Not affiliated with Anthropic, OpenAI or Cloudflare.',
  },
};
