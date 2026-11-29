// The animated "See it in action" card (repo-site › VIDEO.md): docs/media/intro-card.webp, the same size and look as
// the screenshot cards (compose.js), with intro.mp4 playing in the screen, sped up to a 12–16 s loop.
//
//   NODE_PATH=… node docs/site/make-video-card.js
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const sc = require('./scenario');

const REPO = path.join(__dirname, '..', '..');
const RAW = path.join(__dirname, 'raw');
const VIDEO = path.join(REPO, 'docs', 'media', 'intro.mp4');
const OUT = path.join(REPO, 'docs', 'media', 'intro-card.webp');
const CARD = { width: 360, pad: 18, screenRadius: 22, cardRadius: 28, ground: '#0E1116', raised: '#171B22', ink: '#F6F7F9', soft: '#C9CED6', muted: '#9AA3AE' };
const TARGET_H = 840;      // the screenshot cards' height in CSS px (docs/screenshots/*.png are 720 × 1680 at 2×)
const SCALE = 1.5;
const accent = sc.app.accent;
const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y'].concat(args), { stdio: 'inherit', timeout: 240000 });
const seconds = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', VIDEO]).toString());
const mmss = `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;

// Copied from compose.js (shell and header), with ▶ for the number, a screen slot and the footer
const html = (screenH, capMin, footGap) => `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box}
  body{margin:0;background:transparent;font-family:"Inter","SF Pro Display",-apple-system,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}
  .card{width:${CARD.width}px;border-radius:${CARD.cardRadius}px;overflow:hidden;
    background:radial-gradient(120% 60% at 50% 0%, ${accent}26 0%, transparent 60%), linear-gradient(180deg, ${CARD.raised} 0%, ${CARD.ground} 100%);
    padding:${CARD.pad + 2}px ${CARD.pad}px ${CARD.pad}px}
  .top{display:flex;align-items:center;gap:8px;margin:0 2px 6px}
  .num{font:700 11px/1 "Inter",sans-serif;letter-spacing:.08em;color:${CARD.ground};background:${accent};border-radius:99px;padding:4px 7px 4px}
  .app{font:600 11px/1 "Inter",sans-serif;letter-spacing:.12em;text-transform:uppercase;color:${CARD.muted}}
  h1{margin:0 2px 4px;font:700 19px/1.2 "Inter",sans-serif;color:${CARD.ink};letter-spacing:-.01em}
  p{margin:0 2px 14px;font:400 12.5px/1.4 "Inter",sans-serif;color:${CARD.soft};min-height:${capMin}px}
  #screen{width:${CARD.width - CARD.pad * 2}px;height:${screenH}px;border-radius:${CARD.screenRadius}px}
  .foot{margin:${footGap}px 2px 0;font:600 12.5px/1.2 "Inter",sans-serif;color:${CARD.soft};text-align:center}
  </style></head><body><div class="card" id="card">
  <div class="top"><span class="num">▶</span><span class="app">${sc.app.name}</span></div>
  <h1>See it in action</h1><p>A new idea grilled in three questions, written up and posted, sped up.</p>
  <div id="screen"></div><div class="foot">▶ Tap to watch the full ${mmss}</div></div></body></html>`;

(async () => {
  fs.mkdirSync(RAW, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ deviceScaleFactor: SCALE });
  const page = await ctx.newPage();
  // Fit: start from the full screen height, measure, then give the difference to the caption and the footer gap
  let screenH = 701, extra = 0;
  for (let i = 0; i < 4; i++) {
    await page.setContent(html(screenH, 35 + Math.floor(extra / 2), 10 + Math.ceil(extra / 2)));
    await page.evaluate(() => document.fonts && document.fonts.ready);
    const h = await page.evaluate(() => document.getElementById('card').getBoundingClientRect().height);
    if (Math.abs(h - TARGET_H) < 0.5) break;
    if (h > TARGET_H) screenH -= Math.ceil(h - TARGET_H); else extra += Math.round(TARGET_H - h);
  }
  const box = await page.evaluate(() => { const r = document.getElementById('screen').getBoundingClientRect(); const c = document.getElementById('card').getBoundingClientRect(); return { x: r.x - c.x, y: r.y - c.y, w: r.width, h: r.height, H: c.height }; });
  await page.locator('#card').screenshot({ path: path.join(RAW, 'shell.png'), omitBackground: true });
  await page.setContent(`<body style="margin:0;background:#000"><div style="width:${box.w}px;height:${box.h}px;background:#fff;border-radius:${CARD.screenRadius}px"></div></body>`);
  await page.setViewportSize({ width: Math.ceil(box.w), height: Math.ceil(box.h) });
  await page.screenshot({ path: path.join(RAW, 'mask.png'), clip: { x: 0, y: 0, width: box.w, height: box.h } });
  await browser.close();
  console.log('card', box.H, 'css px tall; screen', box.w, '×', box.h, 'at', box.x, box.y);

  // a) the clip: the top of the screen at the card's aspect, sped up to a 12–16 s loop, 12 fps, 1.5×
  const W = Math.round(box.w * SCALE), Hh = Math.round(box.h * SCALE);
  const cropH = Math.round(box.h / box.w * 780);   // in the video's 780-px-wide frames
  const speed = Math.max(1, seconds / 14);
  const clip = path.join(RAW, 'clip.mp4');
  ff(['-i', VIDEO, '-an', '-vf', `crop=780:${cropH}:0:0,setpts=PTS/${speed.toFixed(3)},fps=12,scale=${W}:${Hh}:flags=lanczos,format=yuv444p`, '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', clip]);
  const len = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', clip]).toString());
  // b) the clip inside the card, with the screen's rounded corners
  ff(['-i', clip, '-loop', '1', '-t', len.toFixed(2), '-framerate', '12', '-i', path.join(RAW, 'mask.png'), '-loop', '1', '-t', len.toFixed(2), '-framerate', '12', '-i', path.join(RAW, 'shell.png'),
    '-filter_complex', `[0:v]fps=10,format=rgba[v];[1:v]fps=10,scale=${W}:${Hh},format=gray[m];[v][m]alphamerge[vm];[2:v]fps=10[s];[s][vm]overlay=${Math.round(box.x * SCALE)}:${Math.round(box.y * SCALE)}:shortest=1,format=rgba`,
    '-an', '-c:v', 'libwebp_anim', '-quality', '62', '-compression_level', '4', '-loop', '0', OUT]);
  console.log('✓ ' + path.relative(REPO, OUT), (fs.statSync(OUT).size / 1e6).toFixed(2) + ' MB, loop ' + len.toFixed(1) + ' s');
})().catch((e) => { console.error(e); process.exit(1); });
