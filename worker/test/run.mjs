// End-to-end test of the Worker against a real SQLite database behind a small D1 stand-in (node:sqlite).
// Run: node worker/test/run.mjs   (Node 22+)
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../src/index.js";

const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
// D1 accepts ?NNN reused or out of order (as SQLite does); node:sqlite does not, so rewrite each to a plain ? in order.
// A bare ? takes the next number after the largest so far, as in SQLite.
const norm = (q, a) => { let max = 0; const args = []; const out = q.replace(/\?(\d*)/g, (_, n) => { const i = n ? +n : max + 1; max = Math.max(max, i); args.push(a[i - 1]); return "?"; }); return [out, args]; };
const exec = (q, a, how) => { const [nq, na] = norm(q, a); return sql.prepare(nq)[how](...na); };
const D1 = {
  prepare(q) {
    const st = { q, args: [],
      bind(...a) { st.args = a; return st; },
      first() { const r = exec(q, st.args, "get"); return Promise.resolve(r ? { ...r } : null); },
      all() { return Promise.resolve({ results: exec(q, st.args, "all").map((r) => ({ ...r })) }); },
      run() { const r = exec(q, st.args, "run"); return Promise.resolve({ meta: { changes: Number(r.changes) } }); },
    };
    return st;
  },
  async batch(sts) { sql.exec("BEGIN"); try { const out = []; for (const s of sts) out.push(await s.run()); sql.exec("COMMIT"); return out; } catch (e) { sql.exec("ROLLBACK"); throw e; } },
};
const env = { DB: D1, ADMIN_TOKEN: "admin-test-token", SCRIPT_NAME: "GrillIt" };
const BASE = "https://grillit.test";
let fails = 0, n = 0;
const ok = (c, what) => { n++; if (!c) { fails++; console.log("✗ " + what); } else console.log("✓ " + what); };
async function call(method, path, body, secret, extra = {}) {
  const h = { "Content-Type": "application/json" };
  if (secret) h.Authorization = "Bearer " + secret;
  if (extra.admin) h.Authorization = "Bearer " + env.ADMIN_TOKEN;
  const res = await worker.fetch(new Request(BASE + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }), env);
  const t = await res.text();
  let j = null; try { j = JSON.parse(t); } catch (e) { j = { html: t }; }
  return { s: res.status, j };
}
const secret = (c) => (c.repeat(64));
async function reg(c) { const r = await call("POST", "/devices", { secret: secret(c) }); return r.j.deviceId; }
const card = (n = 3) => ({ items: Array.from({ length: n }, (_, i) => ({ q: "Q" + i, rec: "R" + i, a: i === 2 ? "" : "A" + i, src: ["own", "accepted", "open"][i % 3], branch: "Cost" })), counts: { own: 99 }, provider: "Claude", model: "m" });

const A = "a", B = "b", C = "c";
ok((await call("GET", "/health")).j.ok, "health answers");
ok(await reg(A) && await reg(B) && await reg(C), "three iPhones register");
ok((await call("GET", "/me/channels", null, "x".repeat(64))).s === 401, "an unknown secret gets 401");
ok((await call("POST", "/devices", { secret: "short" })).s === 400, "a short secret is refused");

const code = (await call("POST", "/admin/creator-codes", { note: "Gediminas" }, null, { admin: true })).j;
ok(code.code && code.link.includes("/c/"), "admin issues a creator code");
ok((await call("POST", "/admin/creator-codes", {}, secret(A))).s === 403, "a device can't issue creator codes");
const cr = await call("POST", "/channels", { code: code.code, name: "Platform ideas", displayName: "Gediminas" }, secret(A));
ok(cr.s === 200 && cr.j.channel.role === "owner", "creator code makes a channel, caller is owner");
const ch = cr.j.channel.id;
ok((await call("POST", "/channels", { code: code.code, name: "Again", displayName: "G" }, secret(B))).s === 403, "a creator code works once");

const inv = (await call("POST", `/channels/${ch}/invites`, {}, secret(A))).j;
ok(/\/i\/[A-Za-z0-9_-]{16,}$/.test(inv.link), "owner makes an invite link");
const tok = inv.link.split("/i/")[1];
const page = await call("GET", "/i/" + tok);
ok(page.j.html && page.j.html.includes("scriptable:///run/GrillIt?invite=" + tok), "the invite link page opens GrillIt");
const jn = await call("POST", "/join", { token: tok, displayName: "Bohdan" }, secret(B));
ok(jn.s === 200 && jn.j.channel.role === "member", "invite joins as member");
ok((await call("POST", "/join", { token: tok, displayName: "Eve" }, secret(C))).s === 403, "an invite works once");
ok((await call("GET", `/channels/${ch}/ideas`, null, secret(C))).s === 403, "a non-member can't read the channel");
ok((await call("POST", `/channels/${ch}/invites`, {}, secret(B))).s === 403, "a member can't invite");

ok((await call("POST", `/channels/${ch}/ideas`, { title: "T", body: "B", card: { items: [] } }, secret(B))).s === 400, "an ungrilled post is refused");
const post = await call("POST", `/channels/${ch}/ideas`, { title: "GrillIt", body: "Share ideas after a grill", card: card(3), rewritten: true }, secret(B));
ok(post.s === 200 && post.j.idea.id, "a grilled idea is posted");
const idea = post.j.idea.id;
const feed = (await call("GET", `/channels/${ch}/ideas`, null, secret(A))).j;
ok(feed.ideas.length === 1 && feed.ideas[0].counts.own === 1 && feed.ideas[0].counts.open === 1, "feed shows the idea; counts recomputed by the server");
const mine = (await call("GET", "/me/channels", null, secret(A))).j.channels[0];
ok(mine.recent[0].id === idea && mine.memberCount === 2 && mine.ideaCount === 1, "channel list carries recent ideas and counts");

ok((await call("POST", `/ideas/${idea}/comments`, { body: "Duplicates the ADR board?" }, secret(A))).s === 200, "owner comments");
ok((await call("PUT", `/ideas/${idea}/vote`, { value: 1 }, secret(A))).j.votes === 1, "vote up");
ok((await call("PUT", `/ideas/${idea}/vote`, { value: -1 }, secret(A))).j.votes === -1, "change vote");
ok((await call("PUT", `/ideas/${idea}/vote`, { value: 0 }, secret(A))).j.votes === 0, "clear vote");
ok((await call("POST", `/ideas/${idea}/versions`, { title: "x", body: "y", card: card(1) }, secret(A))).s === 403, "only the author regrills");
const v2 = await call("POST", `/ideas/${idea}/versions`, { title: "GrillIt v2", body: "Sharper", card: card(4) }, secret(B));
ok(v2.j.version === 2, "regrill posts version 2");
const full = (await call("GET", `/ideas/${idea}`, null, secret(B))).j.idea;
ok(full.versions.length === 2 && full.versions[0].version === 2 && full.versions[1].rewritten && full.versions[0].card.items.length === 4, "idea has both versions with cards");
ok(full.comments[0].version === 1 && full.comments[0].authorName === "Gediminas" && !full.comments[0].canDelete, "comment kept on v1; a member can't delete others' comments");
ok(full.mine && full.canDelete, "the author may delete their idea");

const mem = (await call("GET", `/channels/${ch}/members`, null, secret(A))).j;
ok(mem.members.length === 2 && mem.invites.length === 0, "members list; used invites hidden");
const bob = mem.members.find((x) => !x.you);
ok((await call("PATCH", `/channels/${ch}/members/${bob.id}`, { role: "coowner" }, secret(A))).s === 200, "owner promotes a co-owner");
ok((await call("PATCH", `/channels/${ch}/members/me`, { remove: true }, secret(A))).s === 200, "owner leaves; co-owner takes over");
const after = (await call("GET", "/me/channels", null, secret(B))).j.channels[0];
ok(after.role === "owner", "the co-owner is now owner");
const full2 = (await call("GET", `/ideas/${idea}`, null, secret(B))).j.idea;
ok(full2.comments[0].authorFormer, "a former member's comment stays, labelled");
const inv2 = (await call("POST", `/channels/${ch}/invites`, {}, secret(B))).j.link.split("/i/")[1];
const memB = (await call("GET", `/channels/${ch}/members`, null, secret(B))).j;
ok(memB.invites.length === 1, "unused invite is listed for managers");
ok((await call("DELETE", `/channels/${ch}/invites/${memB.invites[0].id}`, null, secret(B))).s === 200, "invite revoked");
ok((await call("POST", "/join", { token: inv2, displayName: "Eve" }, secret(C))).s === 403, "a revoked invite doesn't work");
// 1.4.0: an idea's icon
{ const put = (icons, who, replace) => call("PUT", `/channels/${ch}/icons`, { icons, replace }, secret(who));
  const icon = async () => (await call("GET", `/ideas/${idea}`, null, secret(B))).j.idea.icon;
  ok((await icon()) === null, "an idea starts without an icon");
  ok(Object.keys((await put({ [idea]: { e: "<b>x", c: "blue" } }, B)).j.icons).length === 0, "text and markup aren't icons");
  ok((await put({ [idea]: { e: "🧱", c: "nope" }, other: { e: "🔥", c: "blue" } }, B)).j.icons[idea].c === "slate" && (await icon()).e === "🧱", "an emoji is kept, with a colour the app has; unknown ideas are skipped");
  ok(Object.keys((await put({ [idea]: { e: "🎈", c: "pink" } }, B)).j.icons).length === 0, "it isn't replaced by accident");
  ok((await put({ [idea]: { e: "🎈", c: "pink" } }, B, true)).j.icons[idea].e === "🎈", "its author can replace it");
  const feed = (await call("GET", `/channels/${ch}/ideas`, null, secret(B))).j;
  ok(feed.ideas.find((x) => x.id === idea).icon.e === "🎈" && feed.channel.recent.find((x) => x.id === idea).icon.c === "pink", "the feed and the widget's list carry it");
  ok((await put({ [idea]: { e: "🔥", c: "blue" } }, C, true)).s === 403, "outsiders can't set icons"); }
// 1.3.0: a version's TL;DR
{ const T = { gist: "One guild, two hours a week.", numbers: [{ value: "2 h", label: "a week" }, { value: "", label: "dropped" }], flow: [{ icon: "🔥", text: "Grill" }], points: Array.from({ length: 6 }, (_, i) => ({ icon: "✅", label: "L" + i, text: "T" + i })), junk: "x", provider: "Claude" };
  const cur = (await call("GET", `/ideas/${idea}`, null, secret(B))).j.idea.versions[0].version;
  ok((await call("PUT", `/ideas/${idea}/tldr`, { version: cur, tldr: { gist: "" } }, secret(B))).s === 400, "a TL;DR needs its summary");
  ok((await call("PUT", `/ideas/${idea}/tldr`, { version: 99, tldr: T }, secret(B))).s === 404, "and a version that exists");
  const outsider = await call("PUT", `/ideas/${idea}/tldr`, { version: cur, tldr: T }, secret(C));
  ok(outsider.s === 403 || outsider.s === 404, "outsiders can't write one");
  ok((await call("PUT", `/ideas/${idea}/tldr`, { version: cur, tldr: T }, secret(B))).s === 200, "a member writes it");
  const got = (await call("GET", `/ideas/${idea}`, null, secret(B))).j.idea.versions[0].tldr;
  ok(got.gist === T.gist && got.points.length === 4 && got.numbers.length === 1 && got.junk === undefined && got.by, "everyone reads it back, cut to size, only known fields, with who wrote it");
  // a teammate who isn't the author: may write the first one, never replace
  const tok = (await call("POST", `/channels/${ch}/invites`, {}, secret(B))).j.link.split("/i/")[1];
  await reg("7"); await call("POST", "/join", { token: tok, displayName: "Teammate" }, secret("7"));
  ok((await call("PUT", `/ideas/${idea}/tldr`, { version: cur, tldr: { gist: "Mine now" } }, secret("7"))).s === 409, "a teammate can't replace it");
  ok((await call("PUT", `/ideas/${idea}/tldr`, { version: cur, tldr: { gist: "Rewritten" } }, secret(B))).s === 200, "the author can");
  if (cur > 1) ok((await call("PUT", `/ideas/${idea}/tldr`, { version: 1, tldr: { gist: "For v1" } }, secret("7"))).s === 200, "a teammate can write a version's first one"); }
// 1.6.0: status: raw and wip come from the version; done and cancelled are said by a person
{ const st = async (who) => (await call("GET", `/ideas/${idea}`, null, secret(who))).j.idea.status, put = (s, who) => call("PUT", `/ideas/${idea}/status`, { status: s }, secret(who));
  ok((await st(B)) === null, "an idea starts without a set status: its version says raw or wip");
  ok((await put("done", C)).s === 403 && (await put("done", "7")).s === 403, "outsiders and members who didn't write it can't set one");
  ok((await put("done", B)).s === 200 && (await st("7")) === "done" && (await call("GET", `/channels/${ch}/ideas`, null, secret("7"))).j.ideas.find((x) => x.id === idea).status === "done", "the author marks it done, for everyone, in the list too");
  ok((await call("GET", `/channels/${ch}/brief`, null, secret(B))).j.ideas.find((x) => x.id === idea).status === "done", "the AI's brief says so");
  ok((await put("shipped", B)).s === 400 && (await st(B)) === "done", "an unknown status changes nothing");
  await put("cancelled", B);
  const v = (await call("POST", `/ideas/${idea}/versions`, { title: "Back again", body: "Another version.", card: card(4) }, secret(B))).j.version;
  ok(v > 1 && (await st(B)) === null, "a new version puts a cancelled idea back to work");
  await call("PUT", `/ideas/${idea}/tldr`, { version: v, tldr: { gist: "Rewritten" } }, secret(B)); }
// 1.5.0: a web link that reads one idea without GrillIt
{ const get = async (path, method = "GET") => { const r = await worker.fetch(new Request(path.startsWith("http") ? path : BASE + path, { method }), env); return { s: r.status, h: r.headers, t: await r.text() }; };
  const before = (await call("GET", `/ideas/${idea}`, null, secret(B))).j.idea;
  ok(before.canShare === true && before.share === null, "an idea has no web link until someone makes one");
  ok((await call("POST", `/ideas/${idea}/share`, {}, secret(C))).s === 403, "an outsider can't make one");
  ok((await call("POST", `/ideas/${idea}/share`, {}, secret("7"))).s === 403 && (await call("GET", `/ideas/${idea}`, null, secret("7"))).j.idea.canShare === false, "nor can a member who didn't write it");
  const link = (await call("POST", `/ideas/${idea}/share`, {}, secret(B))).j.link;
  ok(/^https:\/\/grillit\.test\/s\/[A-Za-z0-9]{12}$/.test(link), "the author gets a short one (" + link + ")");
  ok((await call("POST", `/ideas/${idea}/share`, {}, secret(B))).j.link === link && (await call("GET", `/ideas/${idea}`, null, secret(B))).j.idea.share === link, "asking again gives the same link");
  ok((await call("GET", `/ideas/${idea}`, null, secret("7"))).j.idea.share === null, "a member who can't share isn't shown it");
  const keep = exec("SELECT v.title, v.body, g.items FROM versions v JOIN grill_cards g ON g.idea_id = v.idea_id AND g.version = v.version WHERE v.idea_id = ?1 AND v.version = ?2", [idea, before.versions[0].version], "get");
  const evil = "<script>alert(1)</script>";
  exec("UPDATE versions SET title = ?1, body = ?2 WHERE idea_id = ?3 AND version = ?4", ["Cache " + evil, "First " + evil + "\n\n- one\n- two", idea, before.versions[0].version], "run");
  exec("UPDATE grill_cards SET items = ?1 WHERE idea_id = ?2 AND version = ?3", [JSON.stringify([{ q: "Where?", a: "There " + evil, src: "own", raisedBy: "Zebedee" }, { q: "Who owns it?", a: "", rec: "SECRET-REC", src: "open" }]), idea, before.versions[0].version], "run");
  exec("INSERT INTO comments (id, idea_id, version, member_id, body, created_at) SELECT 'cx', id, 1, author_id, 'TEAM-ONLY', 5 FROM ideas WHERE id = ?1", [idea], "run");
  const p = await get(link);
  ok(p.s === 200 && /text\/html/.test(p.h.get("content-type")) && /<li>one<\/li><li>two<\/li>/.test(p.t) && /What was decided[\s\S]*Where\?[\s\S]*There/.test(p.t) && /Still open[\s\S]*Who owns it\?/.test(p.t) && p.t.includes("Rewritten"), "anyone with it reads the TL;DR, the text, the decisions and what's open");
  ok(/Work in progress/.test(p.t), "with where it stands");
  ok(!/<script/i.test(p.t) && p.t.includes("&lt;script&gt;") && /default-src 'none'/.test(p.h.get("content-security-policy")), "what people wrote is escaped, and the page may run no scripts");
  ok(!/TEAM-ONLY|Zebedee|SECRET-REC/.test(p.t) && !p.t.includes((await call("GET", "/me/channels", null, secret(B))).j.channels[0].name), "comments, who raised what, undecided suggestions and the channel stay with the team");
  ok(/noindex/.test(p.h.get("x-robots-tag")) && p.h.get("referrer-policy") === "no-referrer" && p.h.get("cache-control") === "no-store", "it isn't indexed, cached or passed on in a referrer");
  ok((await get(link, "HEAD")).s === 200 && (await get(link.slice(0, -1) + (link.endsWith("a") ? "b" : "a"))).s === 404 && (await get("/s/%27%20OR%201")).s === 404, "a wrong code shows nothing");
  ok((await call("DELETE", `/ideas/${idea}/share`, null, secret("7"))).s === 403 && (await call("DELETE", `/ideas/${idea}/share`, null, secret(B))).s === 200 && (await get(link)).s === 404, "turned off by the author, the link opens nothing");
  const again = (await call("POST", `/ideas/${idea}/share`, {}, secret(B))).j.link;
  ok(again !== link && (await get(again)).s === 200 && (await get(link)).s === 404, "a new one is different; the old one stays dead");
  globalThis.lastShare = again;
  exec("DELETE FROM comments WHERE id = 'cx'", [], "run");
  exec("UPDATE versions SET title = ?1, body = ?2 WHERE idea_id = ?3 AND version = ?4", [keep.title, keep.body, idea, before.versions[0].version], "run");
  exec("UPDATE grill_cards SET items = ?1 WHERE idea_id = ?2 AND version = ?3", [keep.items, idea, before.versions[0].version], "run"); }
// 1.2.0: grilled answers to a comment
{ const ideaNow = (await call("GET", `/ideas/${idea}`, null, secret(B))).j.idea;
  const author = ideaNow.mine ? B : null;
  const asker = [A, C].find(() => true);
  const q = (await call("POST", `/ideas/${idea}/comments`, { body: "Who owns the backend guild's budget?" }, secret(B))).j.comment.id;
  const r1 = await call("POST", `/ideas/${idea}/comments`, { body: "The platform team owns it, after a grill.", parentId: q, card: card(2) }, secret(B));
  ok(author && r1.s === 200, "the idea's author answers a comment with a grilled answer");
  const got = (await call("GET", `/ideas/${idea}`, null, secret(B))).j.idea.comments.find((c) => c.id === r1.j.comment.id);
  ok(got && got.parentId === q && got.card && got.card.items.length === 2 && got.card.counts.own === 1, "it comes back as a reply, with its grill card recounted");
  ok((await call("POST", `/ideas/${idea}/comments`, { body: "nested", parentId: r1.j.comment.id }, secret(B))).s === 400, "replies don't nest");
  ok((await call("POST", `/ideas/${idea}/comments`, { body: "x", card: card(1) }, secret(B))).s === 400, "a grilled answer must answer a comment");
  ok((await call("POST", `/ideas/${idea}/comments`, { body: "x", parentId: "nope" }, secret(B))).s === 404, "and that comment must exist");
  ok((await call("DELETE", `/comments/${q}`, null, secret(B))).s === 200 && !(await call("GET", `/ideas/${idea}`, null, secret(B))).j.idea.comments.some((c) => c.id === r1.j.comment.id), "deleting a comment deletes its answers"); }
// 1.1.0: channel context and the brief the AI grills against
ok((await call("PATCH", `/channels/${ch}`, { context: "Ideas that cut build and release time. Budget: no new paid tools this year." }, secret(B))).s === 200, "the owner sets the channel's context");
ok((await call("PATCH", `/channels/${ch}`, { context: "hijack" }, secret(C))).s === 403, "an outsider can't");
{ const long = "x".repeat(7990) + "THE-END", r = (await call("PATCH", `/channels/${ch}`, { context: long }, secret(B))).j;
  ok(r.context.length === 7997 && r.context.endsWith("THE-END") && r.contextLimit === 8000, "a context of 8,000 characters is kept whole, and the answer says so");
  const over = (await call("PATCH", `/channels/${ch}`, { context: "y".repeat(9000) }, secret(B))).j;
  ok(over.context.length === 8000, "a longer one is cut at 8,000"); }
await call("PATCH", `/channels/${ch}`, { context: "Ideas that cut build and release time. Budget: no new paid tools this year." }, secret(B));
ok((await call("GET", "/me/channels", null, secret(B))).j.channels[0].context.startsWith("Ideas that cut build"), "the channel list carries the context");
const second = (await call("POST", `/channels/${ch}/ideas`, { title: "Nightly dependency updates", body: "A bot opens one PR a night with every dependency bump.", card: card(3) }, secret(B))).j.idea.id;
const brief = (await call("GET", `/channels/${ch}/brief?limit=40&chars=20&exclude=${second}`, null, secret(B))).j;
ok(brief.channel.context.includes("no new paid tools"), "the brief has the context");
ok(brief.ideas.length === 1 && brief.ideas[0].id === idea && brief.total === 1, "the brief lists the channel's other ideas, without the one being grilled");
ok(brief.ideas[0].body.length <= 20 && brief.ideas[0].open.length === 1 && brief.ideas[0].settled.length === 3, "each with its text cut to size, open and settled items (" + brief.ideas[0].open.length + " open, " + brief.ideas[0].settled.length + " settled)");
ok((await call("GET", `/channels/${ch}/brief`, null, secret(C))).s === 403, "outsiders get no brief");
ok((await call("DELETE", `/ideas/${idea}`, null, secret(C))).s === 403, "outsiders can't delete");
ok((await call("DELETE", `/ideas/${idea}`, null, secret(B))).s === 200, "hard delete");
const left = exec("SELECT (SELECT COUNT(*) FROM versions WHERE idea_id = ?1) v, (SELECT COUNT(*) FROM grill_cards WHERE idea_id = ?1) g, (SELECT COUNT(*) FROM comments WHERE idea_id = ?1) c, (SELECT COUNT(*) FROM votes WHERE idea_id = ?1) o", [idea], "get");
ok(left.v === 0 && left.g === 0 && left.c === 0 && left.o === 0, "nothing of the idea is left");
ok((await worker.fetch(new Request(globalThis.lastShare), env)).status === 404, "and its web link opens nothing");
ok((await call("PATCH", "/me", { displayName: "Bohdan P." }, secret(B))).s === 200, "rename across channels");
// 1.1.0 migration: a database made from the 1.0 schema gets channels.context on the Worker's first request
{
  const old = new DatabaseSync(":memory:");
  old.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8").replace(/,\n\s*context TEXT NOT NULL DEFAULT ''[^\n]*/, "").replace(/,\n\s*parent_id TEXT,[^\n]*\n\s*card TEXT[^\n]*/, "").replace(/\n\s*tldr TEXT,[^\n]*/, "").replace(/,\n\s*icon TEXT,[^\n]*\n\s*share_code TEXT,[^\n]*\n\s*status TEXT[^\n]*/, ""));
  ok(!old.prepare("PRAGMA table_info(channels)").all().some((c) => c.name === "context"), "a 1.0 database has no context column");
  const oldEnv = { DB: { prepare(q) { const st = { args: [], bind(...a) { st.args = a; return st; }, first: async () => old.prepare(q).get(...st.args) || null, all: async () => ({ results: old.prepare(q).all(...st.args) }), run: async () => ({ meta: { changes: Number(old.prepare(q).run(...st.args).changes) } }) }; return st; } } };
  const fresh = (await import("../src/index.js?migration")).default;
  const r = await fresh.fetch(new Request(BASE + "/health"), oldEnv);
  ok(r.status === 200 && old.prepare("PRAGMA table_info(channels)").all().some((c) => c.name === "context"), "the Worker adds it on its first request");
  ok(["parent_id", "card"].every((n) => old.prepare("PRAGMA table_info(comments)").all().some((c) => c.name === n)), "and the 1.2.0 comment columns");
  ok(old.prepare("PRAGMA table_info(versions)").all().some((c) => c.name === "tldr"), "and the 1.3.0 TL;DR column");
  ok(old.prepare("PRAGMA table_info(ideas)").all().some((c) => c.name === "icon"), "and the 1.4.0 icon column");
  ok(old.prepare("PRAGMA table_info(ideas)").all().some((c) => c.name === "share_code") && old.prepare("PRAGMA index_list(ideas)").all().some((c) => c.name === "ideas_by_share" && c.unique), "and the 1.5.0 web link column with its index");
  ok(old.prepare("PRAGMA table_info(ideas)").all().some((c) => c.name === "status"), "and the 1.6.0 status column");
  ok((old.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8")), true), "deploy.sh can apply schema.sql to it again");
  const again = (await import("../src/index.js?migration-again")).default;
  ok((await again.fetch(new Request(BASE + "/health"), oldEnv)).status === 200, "and a second Worker starts fine on the migrated database");
}
console.log(`\n${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
