// The page behind a web link (server 1.5.0): one idea, to read in any browser, without GrillIt and without an account.
// The code in the address is the only key, so the page tells nobody else about itself: no scripts, nothing loaded from
// elsewhere, no referrer, not cached, not indexed. It shows the newest version and leaves out what belongs to the team:
// comments, votes, who raised what, the channel and its context.

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const HEADERS = {
  "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};
const TILE = { ember: ["#FFD9B8", "#FDA766"], amber: ["#FFEBB0", "#FBCB4B"], green: ["#CFF3D6", "#7FD896"], teal: ["#C6F2EC", "#6BD3C6"], blue: ["#CFE1FF", "#84B1FB"], violet: ["#E2D6FF", "#B197FA"], pink: ["#FFD6E6", "#F995BD"], slate: ["#E1E7EF", "#A9B6C8"] };
const CSS = `:root{color-scheme:light dark;--paper:#F5F6F8;--sheet:#fff;--ink:#0F172A;--ink2:#334155;--mut:#5B6675;--rule:#DFE3EA;--sig:#1D4ED8;--wash:#E4EBFE;--amber:#9A4A06;--awash:#FDEFD9}
@media (prefers-color-scheme:dark){:root{--paper:#05070B;--sheet:#0E131B;--ink:#F6F7F9;--ink2:#CBD2DC;--mut:#97A1AF;--rule:#232B37;--sig:#8AB4FF;--wash:#13233F;--amber:#F5B94A;--awash:#2B2109}}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.6 -apple-system,system-ui,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%;overflow-wrap:anywhere}
main{max-width:680px;margin:0 auto;padding:36px 20px 56px}
header{display:flex;gap:16px;align-items:center}.ic{flex:none;width:60px;height:60px;border-radius:17px;display:grid;place-items:center;font-size:32px;line-height:1}
h1{margin:0;font-size:clamp(25px,6vw,34px);line-height:1.18;letter-spacing:-.02em;text-wrap:balance}.by{margin:12px 0 26px;color:var(--mut);font-size:15px}
.st{display:inline-block;margin-right:6px;padding:2px 10px;border-radius:12px;border:1px solid var(--rule);font-size:13px;color:var(--ink2)}.st.wip{background:var(--awash);border-color:transparent;color:var(--amber)}.st.done{background:#15803D;border-color:transparent;color:#fff}
h2{margin:38px 0 10px;font-size:20px;letter-spacing:-.01em}p{margin:0 0 14px}ul{margin:0 0 14px;padding-left:1.2em}li{margin:4px 0}
.tl{background:var(--sheet);border:1px solid var(--rule);border-radius:20px;padding:20px}.tl h2{margin:0 0 8px;font-size:15px;color:var(--sig)}.gist{font-size:20px;line-height:1.42;font-weight:650;margin:0}
.nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-top:16px}.nums div{background:var(--wash);border-radius:14px;padding:11px 14px;font-size:14px;line-height:1.35;color:var(--ink2)}.nums b{display:block;font-size:21px;color:var(--ink)}
.flow{list-style:none;margin:18px 0 0;padding:0}.flow li{display:flex;gap:12px;margin:9px 0;font-weight:600}.flow span,.pts span{flex:none;width:1.6em;text-align:center}
.pts{list-style:none;margin:16px 0 0;padding:14px 0 0;border-top:1px solid var(--rule)}.pts li{display:flex;gap:12px;color:var(--ink2)}.pts b{color:var(--ink)}
.ai{margin:14px 0 0;color:var(--sig);font-size:14px;font-weight:600}
.qa{margin:0;border-top:1px solid var(--rule)}.qa div{padding:14px 0;border-bottom:1px solid var(--rule)}.qa dt{font-weight:650}.qa dd{margin:4px 0 0;color:var(--ink2);white-space:pre-line}
.open{list-style:none;margin:0;padding:14px 18px;border-radius:16px;background:var(--awash)}.open li{margin:6px 0;font-weight:600}
footer{margin-top:44px;padding-top:16px;border-top:1px solid var(--rule);color:var(--mut);font-size:14px}a{color:var(--sig)}
@media print{body{background:#fff}main{padding:0}}`;
const page = (title, head, main, status = 200) => new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="robots" content="noindex,nofollow">${head}<style>${CSS}</style></head><body><main>${main}
<footer>Shared from <a href="https://gadominas.github.io/GrillIt/">GrillIt</a>, where a team's ideas answer the hard questions first.</footer></main></body></html>`, { status, headers: HEADERS });

// Paragraphs, and lists where every line starts with a dash, as in the app
const text = (t) => String(t || "").split(/\n{2,}/).filter((b) => b.trim()).map((b) => {
  const l = b.split("\n").filter((x) => x.trim());
  return l.every((x) => /^\s*[-•]\s+/.test(x)) ? `<ul>${l.map((x) => `<li>${esc(x.replace(/^\s*[-•]\s+/, ""))}</li>`).join("")}</ul>` : `<p>${l.map(esc).join("<br>")}</p>`;
}).join("\n");

const STATUS = { raw: "Raw idea", wip: "Work in progress", done: "✓ Done", cancelled: "✕ Cancelled" };
export function sharedPage({ status, title, body, author, version, at, rewritten, provider, icon, tldr, items }) {
  const [c1, c2] = TILE[(icon || {}).c] || TILE.slate, t = tldr && tldr.gist ? tldr : null;
  const done = items.filter((x) => x.src !== "open"), open = items.filter((x) => x.src === "open"), flow = t ? t.flow || [] : [], points = t ? t.points || [] : [], numbers = t ? t.numbers || [] : [];
  const day = new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const head = `<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}">${t ? `<meta property="og:description" content="${esc(t.gist)}">` : ""}`;
  return page(title, head, `<header><span class="ic" style="background:linear-gradient(145deg,${c1},${c2})" aria-hidden="true">${esc((icon || {}).e || "💡")}</span><h1>${esc(title)}</h1></header>
<p class="by">${STATUS[status] ? `<b class="st ${status}">${STATUS[status]}</b> ` : ""}${esc(author)} · version ${version} · ${day}</p>
${t ? `<section class="tl"><h2>TL;DR</h2><p class="gist">${esc(t.gist)}</p>
${numbers.length ? `<div class="nums">${numbers.map((x) => `<div><b>${esc(x.value)}</b>${esc(x.label)}</div>`).join("")}</div>` : ""}
${flow.length > 1 ? `<ol class="flow">${flow.map((x) => `<li><span aria-hidden="true">${esc(x.icon)}</span>${esc(x.text)}</li>`).join("")}</ol>` : ""}
${points.length ? `<ul class="pts">${points.map((x) => `<li><span aria-hidden="true">${esc(x.icon)}</span><div>${x.label ? `<b>${esc(x.label)}</b> ` : ""}${esc(x.text)}</div></li>`).join("")}</ul>` : ""}
<p class="ai">✦ AI TL;DR by ${esc(t.provider || "AI")}</p></section>` : ""}
<h2>The idea</h2>
${text(body)}
${rewritten ? `<p class="ai">✦ AI write-up by ${esc(provider || "AI")} from the author's answers, edited by the author</p>` : ""}
${open.length ? `<h2>Still open</h2><ul class="open">${open.map((x) => `<li>${esc(x.q)}</li>`).join("")}</ul>` : ""}
${done.length ? `<h2>What was decided</h2><dl class="qa">${done.map((x) => `<div><dt>${esc(x.q)}</dt><dd>${esc(x.a)}</dd></div>`).join("")}</dl>` : ""}`);
}
export const gonePage = () => page("Nothing here", "", `<h1>Nothing here</h1><p class="by">This link was turned off, or its idea was deleted. Ask whoever sent it for a new one.</p>`, 404);
