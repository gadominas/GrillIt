// GrillIt's intro video (repo-site › VIDEO.md › 1b): the real script in the Scriptable emulator, with the sample team
// from seed.js on the real server code, grilling a new idea from the first question to the post. The AI's answers
// are scripted below, with a pause like a real model's, so every recording is the same.
//
//   node ../app-blueprints/repo-site/tools/record-video.js .    → docs/media/intro.mp4
//   node ../app-blueprints/repo-site/tools/video-card.js .      → docs/media/intro-card.webp
'use strict';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const asked = (user) => +((String(user).match(/Questions asked so far: (\d+)/) || [])[1] || 0);
const QUESTIONS = [
  { question: 'Which teams would actually run a guild, and who leads it?', why: 'A guild without a lead stalls after the first meeting.', recommended: 'Start with the two backend teams; their staff engineer leads it for one quarter.', branch: 'Owners' },
  { question: 'What does the guild decide, and what stays with each team?', why: 'Unclear authority turns a guild into a talking shop.', recommended: 'It sets shared conventions and reviews cross-team designs; delivery choices stay with the teams.', branch: 'Scope' },
  { question: 'How will you know after a quarter whether to keep it?', why: 'The pilot needs a way to end in a decision.', recommended: 'Count cross-team design reviews held and survey both teams at week 12.', branch: 'Success' },
];
const REWRITE = { title: 'A backend guild for shared conventions',
  body: 'Our two backend teams solve the same problems twice. A guild, led by their staff engineer for one quarter, would set shared conventions and review cross-team designs, while delivery choices stay with each team.\n\nAfter a quarter we decide whether to keep it, based on how many cross-team reviews we held and a short survey of both teams.\n\nOpen questions: what the guild decides and what stays with each team.' };
const text = (el) => `(document.querySelector(${JSON.stringify(el)}) || {}).textContent || ''`;

const TLDR = { gist: 'One guild lets two backend teams stop solving the same problems twice.', numbers: [{ value: '12', label: 'weeks, then decide' }],
  flow: [{ icon: '🤝', text: 'Two teams form one guild' }, { icon: '📐', text: 'They share conventions' }, { icon: '🔎', text: 'They review designs together' }, { icon: '🗳️', text: 'Week 12: keep it or stop' }],
  points: [{ icon: '👥', label: 'For', text: 'The two backend teams.' }, { icon: '📏', label: 'Measure', text: 'Cross-team reviews, counted.' }] };

module.exports = {
  emulator: true,
  caption: 'A new idea grilled in three questions, written up and posted, sped up.',
  shot: { id: 'video', settings: {} },
  settle: 3200,
  routes: [{ match: 'api.anthropic.com/v1/messages', respond: async (req) => {
    const b = req.json() || {}, sys = String(b.system || ''), user = String(((b.messages || [])[0] || {}).content || '');
    await sleep(1600);
    const out = /You pick an app icon/.test(sys) ? { icons: [{ n: 1, emoji: '🤝', color: 'green' }] } : /You write the TL;DR/.test(sys) ? TLDR : /You rewrite an idea/.test(sys) ? REWRITE : QUESTIONS[asked(user)] || { done: true, summary: 'Settled enough to share.' };
    return { json: { id: 'msg_demo', type: 'message', role: 'assistant', model: b.model, content: [{ type: 'text', text: JSON.stringify(out) }], usage: { input_tokens: 1400, output_tokens: 180 } } };
  } }],
  run: async (h) => {
    await h.tap('[data-act="new"]', 600);
    await h.type('#nt', 'A backend guild');
    await h.type('#nb', 'Our two backend teams keep solving the same problems twice. A guild could share conventions and review designs together.', 18);
    await h.tap('[data-act="grill-start"]', 300);
    await h.until(`/Which teams/.test(${text('.gq-q')})`); await h.wait(2600);
    await h.tap('[data-act="ans-acc"]', 300);                     // 1: accept the recommendation
    await h.until(`/What does the guild decide/.test(${text('.gq-q')})`); await h.wait(2400);
    await h.tap('[data-act="ans-leave"]', 300);                   // 2: leave it open
    await h.until(`/How will you know/.test(${text('.gq-q')})`); await h.wait(1800);
    await h.tap('[data-act="ans-open-box"]', 500);                // 3: answer in your own words
    await h.type('#ga', 'Count cross-team reviews, and ask both teams at week 12 whether to keep it.', 22);
    await h.tap('[data-act="ans-own"]', 300);
    await h.until('!!document.querySelector("#rt")', 20000);      // the AI says done, then writes it up
    await h.wait(1500); await h.scrollTo(260, 1500); await h.wait(2200);
    await h.tap('[data-act="grill-post"]', 300);
    await h.until(`/backend guild/i.test(${text('.i-t')})`); await h.until('!!document.querySelector(".tl-gist")'); await h.wait(2600);   // the TL;DR for the team
    const y = await h.page.evaluate(() => { const g = document.querySelector('.gcard'); return g ? g.getBoundingClientRect().top + scrollY - 70 : 600; });
    await h.scrollTo(y, 1800); await h.wait(3200);
  },
};
