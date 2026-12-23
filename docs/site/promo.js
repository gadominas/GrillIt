// GrillIt's one-minute promo film (app-blueprints repo-site PROMO.md): Alex, from the site's story, has a rough idea
// and no wish to write a long document or sit through a meeting about it. The app's part is the real GrillIt.js in the
// Scriptable emulator on the real server code with the invented team (scenario.js), and the AI's answers scripted in
// video.js, with a pause like a model's.
//
//   node ../app-blueprints/repo-site/tools/promo.js .     → docs/media/promo.mp4, site/assets/media/promo.vtt, promo-poster.jpg
'use strict';
const video = require('./video');
const text = (el) => `(document.querySelector(${JSON.stringify(el)}) || {}).textContent || ''`;

module.exports = {
  voice: 'af_heart',
  say: [['\\bGrillIt\\b', 'Grill It']],
  tagline: ['Pitch.', 'Get grilled.', 'Share.'],
  shot: video.shot,
  routes: video.routes,
  settle: 3200,
  cover: { shots: ['answer', 'share'] },   // the site's poster: the front phone, then the one behind (promo.js › cover)
  site: {
    headline: 'Alex pitches an idea in a minute',
    lead: 'A rough idea, three sharp questions, and a write-up his team can actually read. No long document, and no meeting.',
    label: 'Alex writes a rough idea for a backend guild; GrillIt asks him three questions, writes it up from his answers, and he posts it to his team',
    note: 'GrillIt\'s real screens, recorded in the Scriptable emulator with an invented team and the AI\'s answers scripted. The voice is synthetic. Not affiliated with Anthropic, OpenAI or Cloudflare.',
  },
  intro: { question: 'Got an idea for your team,<br>but it\'s still half-baked?', vo: 'Got an idea for your team, but it\'s still half-baked? Meet GrillIt.', cue: 'Meet' },
  problem: {
    title: 'Meet Alex.', line: 'He thinks the two backend teams need a guild.',
    vo: 'Alex has an idea: a guild for the two backend teams. Pitching it usually means a long document nobody reads, then a meeting full of questions he didn\'t think of. He\'d rather not.',
    props: [{ emoji: '💡', label: 'A rough idea', cue: 'idea' }, { emoji: '👥', label: 'Two backend teams', cue: 'guild' }],
    chores: [{ icon: '📄', text: 'A long document nobody reads', cue: 'document' }, { icon: '🗓️', text: 'A meeting full of questions he missed', cue: 'meeting' }],
    strike: 'not',
  },
  chapters: [
    { id: 'pitch', kick: 'Pitch', title: 'Pitch.', line: 'Three sentences, however rough.', min: 6,
      vo: 'He writes it down in a couple of sentences, however rough.',
      run: async (h) => {
        await h.tap('[data-act="new"]', 500);
        await h.type('#nt', 'A backend guild', 30);
        await h.type('#nb', 'Our two backend teams keep solving the same problems twice. A guild could share conventions and review designs together.', 14);
      } },
    { id: 'grill', kick: 'Get grilled', title: 'One question at a time.', line: 'Claude asks what a colleague would, and recommends an answer.', min: 7,
      vo: 'Claude grills it, one question at a time, and recommends an answer. Each one can be read aloud, and answered by voice. He accepts the first.',
      run: async (h) => {
        await h.tap('[data-act="grill-start"]', 300);
        await h.until(`/Which teams/.test(${text('.gq-q')})`);
        await h.at(h.hold - 1400);
        await h.tap('[data-act="ans-acc"]', 0);
      } },
    { id: 'answer', kick: 'Answer', title: 'His words, or left open.', line: 'Accept, answer in your own words, or leave it open.', min: 7,
      vo: 'He leaves the next one open for the team, and answers the last in his own words.',
      run: async (h) => {
        await h.until(`/What does the guild decide/.test(${text('.gq-q')})`); await h.wait(1300);
        await h.tap('[data-act="ans-leave"]', 300);
        await h.until(`/How will you know/.test(${text('.gq-q')})`); await h.wait(900);
        await h.tap('[data-act="ans-open-box"]', 400);
        await h.type('#ga', 'Count cross-team reviews, and ask both teams at week 12.', 16);
        await h.tap('[data-act="ans-own"]', 0);
      } },
    { id: 'writeup', kick: 'Write-up', title: 'Written up for him.', line: 'His answers become a post he can edit.', min: 6,
      vo: 'Then it writes the idea up from his answers, ready for him to edit.',
      run: async (h) => {
        await h.until('!!document.querySelector("#rt")', 20000);
        await h.wait(1200); await h.scrollTo(260, 1500);
      } },
    { id: 'share', kick: 'Share', title: 'Share.', line: 'The team sees how it was grilled.', min: 7,
      vo: 'He posts it, and his team sees how it was grilled: what he answered, what he accepted, and what\'s still open.',
      run: async (h) => {
        await h.tap('[data-act="grill-post"]', 300);
        await h.until(`/backend guild/i.test(${text('.i-t')})`); await h.until('!!document.querySelector(".tl-gist")'); await h.wait(1200);   // the TL;DR for the team (1.7.0)
        const y = await h.page.evaluate(() => { const g = document.querySelector('.gcard'); return g ? g.getBoundingClientRect().top + scrollY - 70 : 600; });
        await h.scrollTo(y, 1800);
      } },
  ],
  outro: {
    vo: 'GrillIt. Pitch, get grilled, share. Free and open source, for your iPhone.',
    facts: ['Free and open source · for iPhone and iPad, in the free Scriptable app', 'Posting uses your own Claude or OpenAI key; reading and commenting need none'],
    url: 'gadominas.github.io/GrillIt',
    fine: 'An invented team, with the AI\'s answers scripted. Not affiliated with Anthropic, OpenAI or Cloudflare.',
  },
};
