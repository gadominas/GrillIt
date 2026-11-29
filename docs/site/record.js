// Records GrillIt's intro video (repo-site, app-blueprints › VIDEO.md): the real script in the Scriptable emulator,
// with the sample team from seed.js on the real server code, grilling a new idea from the first question to the post.
// The AI answers are fixed below, with a pause like a real model's, so every recording is the same. Nothing reaches the internet.
//
//   NODE_PATH=… node docs/site/record.js            → docs/site/raw/intro-frames/ (2× frames), then make-video.sh
'use strict';
const fs = require('fs');
const path = require('path');
process.env.TZ = 'Europe/Vilnius';
const { chromium } = require('playwright');
const TOOLS = path.join(__dirname, '..', '..', '..', 'app-blueprints', 'repo-site', 'tools');
const { Emulator, sleep } = require(path.join(TOOLS, 'scriptable-emulator'));
const sc = require('./scenario');

const RAW = path.join(__dirname, 'raw');
const asked = (user) => +((String(user).match(/Questions asked so far: (\d+)/) || [])[1] || 0);
const QUESTIONS = [
  { question: 'Which teams would actually run a guild, and who leads it?', why: 'A guild without a lead stalls after the first meeting.', recommended: 'Start with the two backend teams; their staff engineer leads it for one quarter.', branch: 'Owners' },
  { question: 'What does the guild decide, and what stays with each team?', why: 'Unclear authority turns a guild into a talking shop.', recommended: 'It sets shared conventions and reviews cross-team designs; delivery choices stay with the teams.', branch: 'Scope' },
  { question: 'How will you know after a quarter whether to keep it?', why: 'The pilot needs a way to end in a decision.', recommended: 'Count cross-team design reviews held and survey both teams at week 12.', branch: 'Success' },
];
const REWRITE = { title: 'A backend guild for shared conventions',
  body: 'Our two backend teams solve the same problems twice. A guild, led by their staff engineer for one quarter, would set shared conventions and review cross-team designs, while delivery choices stay with each team.\n\nAfter a quarter we decide whether to keep it, based on how many cross-team reviews we held and a short survey of both teams.\n\nOpen questions: what the guild decides and what stays with each team.' };

async function main() {
  fs.mkdirSync(RAW, { recursive: true });
  const browser = await chromium.launch();
  const fx = sc.fixtures({ id: 'intro', settings: {} });
  fx.routes.unshift({ match: 'api.anthropic.com/v1/messages', respond: async (req) => {
    const b = req.json() || {}, sys = String(b.system || ''), user = String(((b.messages || [])[0] || {}).content || '');
    await sleep(1600);   // a model's thinking time, so the screen shows it
    let text;
    if (/You rewrite an idea/.test(sys)) text = JSON.stringify(REWRITE);
    else text = JSON.stringify(QUESTIONS[asked(user)] || { done: true, summary: 'Settled enough to share.' });
    return { json: { id: 'msg_demo', type: 'message', role: 'assistant', model: b.model, content: [{ type: 'text', text }], usage: { input_tokens: 1400, output_tokens: 180 } } };
  } });
  const emu = new Emulator({ browser, log: (s) => console.log(s), fixtures: fx, scriptPath: path.join(__dirname, '..', '..', 'GrillIt.js'),
    now: sc.now, dark: false, locale: 'en_US', timezone: 'Europe/Vilnius', config: {}, args: {} });
  emu.run();
  const wv = await emu.waitForPresent();
  const page = wv._page;
  // Full-resolution frames (2×), as fast as Chrome hands them over, each with its time
  const frames = [];
  let filming = true;
  const film = (async () => {
    while (filming) {
      const t = Date.now();
      try { const b = await page.screenshot({ type: 'jpeg', quality: 90, timeout: 2000, animations: 'allow', caret: 'initial' }); frames.push({ t: t / 1000, b }); }
      catch (e) { await sleep(30); }
    }
  })();
  const tap = async (sel, after = 700) => { await page.locator(sel).filter({ visible: true }).first().click({ timeout: 6000 }); await sleep(after); };
  const type = async (sel, text, delay = 28) => { const el = page.locator(sel).first(); await el.click(); await el.type(text, { delay }); await sleep(400); };
  const until = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn).catch(() => false)) return; await sleep(150); } throw new Error('timed out: ' + fn); };
  const smooth = async (y, ms = 1400) => { await page.evaluate(([y, ms]) => window.scrollTo({ top: y, behavior: 'smooth' }), [y, ms]); await sleep(ms); };

  await sleep(4200);                                         // the launch screen, then the channel
  await tap('[data-act="new"]', 600);
  await type('#nt', 'A backend guild');
  await type('#nb', 'Our two backend teams keep solving the same problems twice. A guild could share conventions and review designs together.', 18);
  await tap('[data-act="grill-start"]', 300);
  await until(() => /Which teams/.test((document.querySelector('.gq-q') || {}).textContent || ''));
  await sleep(2600);
  await tap('[data-act="ans-acc"]', 300);                    // 1: accept the recommendation
  await until(() => /What does the guild decide/.test((document.querySelector('.gq-q') || {}).textContent || ''));
  await sleep(2400);
  await tap('[data-act="ans-leave"]', 300);                  // 2: leave it open
  await until(() => /How will you know/.test((document.querySelector('.gq-q') || {}).textContent || ''));
  await sleep(1800);
  await tap('[data-act="ans-open-box"]', 500);               // 3: answer in your own words
  await type('#ga', 'Count cross-team reviews, and ask both teams at week 12 whether to keep it.', 22);
  await tap('[data-act="ans-own"]', 300);
  await until(() => !!document.querySelector('#rt'), 20000);   // the AI says done, then writes it up
  await sleep(1500);
  await smooth(260, 1500);
  await sleep(2200);
  await tap('[data-act="grill-post"]', 300);
  await until(() => /backend guild/i.test((document.querySelector('.i-t') || {}).textContent || ''));
  await sleep(2200);
  const y = await page.evaluate(() => { const g = document.querySelector('.gcard'); return g ? g.getBoundingClientRect().top + scrollY - 70 : 600; });
  await smooth(y, 1800);
  await sleep(3200);

  filming = false; await film;
  await emu.close();
  await browser.close();
  const dir = path.join(RAW, 'intro-frames');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const list = [];   // an ffconcat list: each frame shown until the next one arrived
  frames.forEach((f, i) => {
    const name = String(i).padStart(5, '0') + '.jpg';
    fs.writeFileSync(path.join(dir, name), f.b);
    const dur = i + 1 < frames.length ? Math.max(0.001, frames[i + 1].t - f.t) : 0.5;
    list.push(`file '${name}'`, `duration ${dur.toFixed(4)}`);
  });
  list.push(`file '${String(frames.length - 1).padStart(5, '0')}.jpg'`);
  fs.writeFileSync(path.join(dir, 'list.txt'), 'ffconcat version 1.0\n' + list.join('\n') + '\n');
  const out = dir;
  console.log('✓ ' + frames.length + ' frames over ' + (frames.length ? (frames[frames.length - 1].t - frames[0].t).toFixed(1) : 0) + ' s in ' + path.relative(process.cwd(), out) + (emu.errors.length ? '  ! ' + emu.errors.slice(0, 3).join(' | ') : ''));
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
