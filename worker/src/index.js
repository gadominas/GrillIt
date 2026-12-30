// GrillIt server: one Cloudflare Worker with a D1 database (draft blueprint shared-backend 0.1.0).
// It stores channels, members, invites, ideas, versions, grill cards, comments and votes. It never sees an AI key
// or a grill session: grilling runs on each member's iPhone, and only the finished post and its card arrive here.
// Device secrets, invite tokens and creator codes are stored only as SHA-256 hashes. A web link's code is kept as it is:
// the app shows the same link again, and the code opens nothing that isn't in this database already.

import { sharedPage, gonePage } from "./share.js";

const VERSION = "1.6.0";
const LIMIT = { title: 80, body: 6000, comment: 2000, name: 60, displayName: 40, field: 1200, items: 60, context: 8000 };

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const fail = (msg, s = 400) => json({ error: msg }, s);
const now = () => Date.now();
const clip = (s, n) => String(s == null ? "" : s).trim().slice(0, n);
const id = () => crypto.randomUUID();
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
function token(bytes = 24) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
// A web link's code: 12 letters and digits (70 random bits), short to send and too many to try; no look-alikes, nothing a messenger cuts off
const CODE = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function shortCode(n = 12) {
  let s = "";
  while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 224 && s.length < n) s += CODE[b % 56];   // 224 = 4 × 56: every character equally likely
  return s;
}
async function body(req) { try { return await req.json(); } catch (e) { return {}; } }

// ── schema changes, applied by the Worker itself on its first request, so a redeploy is all an update needs ──
// 1.1.0: channels.context. A database made from the 1.1.0 schema already has it ("duplicate column": nothing to do).
let migrated = null;
// 1.2.0: comments.parent_id and comments.card (a grilled answer to a comment).
const MIGRATIONS = [
  "ALTER TABLE channels ADD COLUMN context TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE comments ADD COLUMN parent_id TEXT",
  "ALTER TABLE comments ADD COLUMN card TEXT",
  "ALTER TABLE versions ADD COLUMN tldr TEXT",   // 1.3.0: the version's TL;DR, written once for the whole team
  "ALTER TABLE ideas ADD COLUMN icon TEXT",      // 1.4.0: the idea's icon, an emoji and a colour
  "ALTER TABLE ideas ADD COLUMN share_code TEXT",   // 1.5.0: the web link that reads this idea, while it has one
  "CREATE UNIQUE INDEX IF NOT EXISTS ideas_by_share ON ideas (share_code)",   // only here: schema.sql also runs on older databases, before the column exists
  "ALTER TABLE ideas ADD COLUMN status TEXT",   // 1.6.0: done or cancelled; empty means the version says it (raw, then wip)
];
async function migrate(env) {
  for (const q of MIGRATIONS) {
    try { await env.DB.prepare(q).run(); }
    catch (e) { if (!/duplicate column/i.test(String((e && e.message) || e))) console.error('migration: ' + q + ': ' + ((e && e.message) || e)); }
  }
}

// ── who is asking ──
async function device(req, env) {
  const h = req.headers.get("Authorization") || "";
  if (!h.startsWith("Bearer ") || h.length < 40) return null;
  return env.DB.prepare("SELECT id FROM devices WHERE secret_hash = ?").bind(await sha(h.slice(7))).first();
}
async function member(env, deviceId, channelId) {
  return env.DB.prepare("SELECT id, role, display_name FROM members WHERE device_id = ? AND channel_id = ? AND removed_at IS NULL").bind(deviceId, channelId).first();
}
const manages = (m) => m && (m.role === "owner" || m.role === "coowner");

// ── link pages: an HTTPS link that opens GrillIt, so it survives Slack, email and messages ──
function linkPage(env, kind, tok) {
  const script = encodeURIComponent(env.SCRIPT_NAME || "GrillIt");
  const target = `scriptable:///run/${script}?${kind}=${encodeURIComponent(tok)}`;
  const what = kind === "invite" ? "join an ideas channel" : "create an ideas channel";
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GrillIt</title><style>body{font:17px/1.5 -apple-system,system-ui,sans-serif;background:#0E1116;color:#F6F7F9;margin:0;padding:48px 24px;text-align:center}
a.b{display:inline-block;margin:22px 0;padding:14px 24px;border-radius:14px;background:#FB923C;color:#0E1116;font-weight:700;text-decoration:none}p{color:#C9CED6;max-width:34ch;margin:8px auto}small{color:#9AA3AE}</style>
<h1>🔥 GrillIt</h1><p>You've been sent a link to ${what}.</p><a class="b" href="${target}">Open in GrillIt</a>
<p><small>GrillIt runs in the Scriptable app on iPhone. If nothing opens, install Scriptable and GrillIt first, then tap this link again. The link works once.</small></p>
<script>setTimeout(function(){location.href=${JSON.stringify(target)}},400)</script>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

// Where an idea stands: raw at version 1, wip from version 2, unless someone marked it done or cancelled
const statusOf = (r) => r.status || (r.current_version > 1 ? "wip" : "raw");

// ── a web link: one idea to read, for anyone who has it ──
async function sharedIdea(env, code) {
  const r = await env.DB.prepare(`SELECT i.icon, i.status, i.current_version, v.title, v.body, v.rewritten, v.created_at, v.tldr, g.items, g.provider, a.display_name AS author
    FROM ideas i JOIN versions v ON v.idea_id = i.id AND v.version = i.current_version JOIN members a ON a.id = i.author_id
    LEFT JOIN grill_cards g ON g.idea_id = i.id AND g.version = i.current_version WHERE i.share_code = ?`).bind(code).first();
  if (!r) return gonePage();
  return sharedPage({ status: statusOf(r), title: r.title, body: r.body, author: r.author, version: r.current_version, at: r.created_at, rewritten: !!r.rewritten, provider: r.provider, icon: parsed(r.icon), tldr: parsed(r.tldr), items: parsed(r.items) || [] });
}

// ── what the app reads ──
async function channelSummary(env, ch, m) {
  const [counts, recent] = await Promise.all([
    env.DB.prepare("SELECT (SELECT COUNT(*) FROM members WHERE channel_id = ?1 AND removed_at IS NULL) AS members, (SELECT COUNT(*) FROM ideas WHERE channel_id = ?1) AS ideas").bind(ch.id).first(),
    env.DB.prepare(`SELECT i.id, v.title, i.author_id, a.display_name AS author, i.updated_at, i.icon FROM ideas i
      JOIN versions v ON v.idea_id = i.id AND v.version = i.current_version JOIN members a ON a.id = i.author_id
      WHERE i.channel_id = ? ORDER BY i.updated_at DESC LIMIT 20`).bind(ch.id).all(),
  ]);
  const rec = recent.results || [];
  return { id: ch.id, name: ch.name, context: ch.context || "", role: m.role, memberId: m.id, displayName: m.display_name, memberCount: counts.members, ideaCount: counts.ideas,
    latestAt: rec[0] ? rec[0].updated_at : ch.created_at, recent: rec.map((r) => ({ id: r.id, title: r.title, author: r.author, authorId: r.author_id, at: r.updated_at, icon: parsed(r.icon) })) };
}
function cleanCard(c) {   // the server recounts; it never trusts the client's numbers
  c = c && typeof c === "object" ? c : {};
  const SRC = ["own", "accepted", "open"];
  const items = (Array.isArray(c.items) ? c.items : []).slice(0, LIMIT.items).map((x) => ({
    q: clip(x.q, LIMIT.field), why: clip(x.why, LIMIT.field), rec: clip(x.rec, LIMIT.field), a: clip(x.a, LIMIT.field),
    src: SRC.includes(x.src) ? x.src : "open", branch: clip(x.branch, 30), raisedBy: clip(x.raisedBy, 40),
  })).filter((x) => x.q);
  const n = (s) => items.filter((x) => x.src === s).length;
  return { items, own: n("own"), accepted: n("accepted"), open: n("open"), provider: clip(c.provider, 20), model: clip(c.model, 80), summary: clip(c.summary, 300) };
}
const parsed = (t) => { try { return t ? JSON.parse(t) : null; } catch (e) { return null; } };
const ICON_COLORS = ["ember", "amber", "green", "teal", "blue", "violet", "pink", "slate"];
function cleanIcon(x) {   // one emoji and one of the app's colours, or nothing
  const e = clip(x && x.e, 12);
  return e && !/[\w<>&"']/.test(e) ? { e, c: ICON_COLORS.includes(x.c) ? x.c : "slate" } : null;
}
function cleanTldr(t) {   // only the known fields, each cut to size
  t = t && typeof t === "object" ? t : {};
  const list = (x, n) => (Array.isArray(x) ? x : []).filter((y) => y && typeof y === "object").slice(0, n);
  return {
    gist: clip(t.gist, 280),
    numbers: list(t.numbers, 3).map((x) => ({ value: clip(x.value, 16), label: clip(x.label, 48) })).filter((x) => x.value && x.label),
    flow: list(t.flow, 5).map((x) => ({ icon: clip(x.icon, 8), text: clip(x.text, 80) })).filter((x) => x.text),
    points: list(t.points, 4).map((x) => ({ icon: clip(x.icon, 8), label: clip(x.label, 30), text: clip(x.text, 200) })).filter((x) => x.text),
    provider: clip(t.provider, 20), model: clip(t.model, 80),
  };
}
async function insertVersion(env, ideaId, version, b, card) {
  return [
    env.DB.prepare("INSERT INTO versions (idea_id, version, title, body, rewritten, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(ideaId, version, clip(b.title, LIMIT.title), clip(b.body, LIMIT.body), b.rewritten ? 1 : 0, now()),
    env.DB.prepare("INSERT INTO grill_cards (idea_id, version, items, n_own, n_accepted, n_open, provider, model, summary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(ideaId, version, JSON.stringify(card.items), card.own, card.accepted, card.open, card.provider, card.model, card.summary),
  ];
}
async function ideaFor(env, dev, ideaId) {
  const idea = await env.DB.prepare("SELECT * FROM ideas WHERE id = ?").bind(ideaId).first();
  if (!idea) return { error: fail("This idea is gone", 404) };
  const m = await member(env, dev.id, idea.channel_id);
  if (!m) return { error: fail("You're not in this channel", 403) };
  return { idea, m };
}

async function route(req, env, dev, url) {
  const p = url.pathname, M = req.method, seg = p.split("/").filter(Boolean).map(decodeURIComponent);

  // ── me ──
  if (M === "GET" && p === "/me/channels") {
    const rows = (await env.DB.prepare(`SELECT c.id, c.name, c.context, c.created_at, m.id AS mid, m.role, m.display_name FROM members m JOIN channels c ON c.id = m.channel_id
      WHERE m.device_id = ? AND m.removed_at IS NULL ORDER BY c.name`).bind(dev.id).all()).results || [];
    const channels = await Promise.all(rows.map((r) => channelSummary(env, r, { id: r.mid, role: r.role, display_name: r.display_name })));
    return json({ channels });
  }
  if (M === "PATCH" && p === "/me") {
    const b = await body(req), name = clip(b.displayName, LIMIT.displayName);
    if (!name) return fail("A name is needed");
    await env.DB.prepare("UPDATE members SET display_name = ? WHERE device_id = ?").bind(name, dev.id).run();
    return json({ ok: true });
  }

  // ── creating and joining ──
  if (M === "POST" && p === "/channels") {
    const b = await body(req), name = clip(b.name, LIMIT.name), dn = clip(b.displayName, LIMIT.displayName);
    if (!name || !dn) return fail("A channel name and your name are needed");
    const h = await sha(String(b.code || ""));
    const code = await env.DB.prepare("SELECT code_hash FROM creator_codes WHERE code_hash = ? AND used_at IS NULL AND revoked_at IS NULL").bind(h).first();
    if (!code) return fail("This creator code was already used, revoked or never existed", 403);
    const ch = { id: id(), name, created_at: now() }, mid = id();
    const r = await env.DB.prepare("UPDATE creator_codes SET used_at = ? WHERE code_hash = ? AND used_at IS NULL").bind(now(), h).run();
    if (!r.meta || r.meta.changes !== 1) return fail("This creator code was just used", 409);   // two taps at once: only one wins
    await env.DB.batch([
      env.DB.prepare("INSERT INTO channels (id, name, created_at) VALUES (?, ?, ?)").bind(ch.id, ch.name, ch.created_at),
      env.DB.prepare("INSERT INTO members (id, channel_id, device_id, display_name, role, joined_at) VALUES (?, ?, ?, ?, 'owner', ?)").bind(mid, ch.id, dev.id, dn, now()),
    ]);
    return json({ channel: await channelSummary(env, ch, { id: mid, role: "owner", display_name: dn }) });
  }
  if (M === "POST" && p === "/join") {
    const b = await body(req), dn = clip(b.displayName, LIMIT.displayName);
    if (!dn) return fail("Your name is needed");
    const h = await sha(String(b.token || ""));
    const inv = await env.DB.prepare("SELECT * FROM invites WHERE token_hash = ? AND used_at IS NULL AND revoked_at IS NULL").bind(h).first();
    if (!inv) return fail("This invite was already used, revoked or never existed. Ask for a new one.", 403);
    const ch = await env.DB.prepare("SELECT * FROM channels WHERE id = ?").bind(inv.channel_id).first();
    if (!ch) return fail("This channel is gone", 404);
    const was = await env.DB.prepare("SELECT id, removed_at FROM members WHERE channel_id = ? AND device_id = ?").bind(ch.id, dev.id).first();
    if (was && !was.removed_at) {   // already in: keep the invite for someone else
      const m = await member(env, dev.id, ch.id);
      return json({ channel: await channelSummary(env, ch, m) });
    }
    const r = await env.DB.prepare("UPDATE invites SET used_at = ?, used_by = ? WHERE token_hash = ? AND used_at IS NULL").bind(now(), dev.id, h).run();
    if (!r.meta || r.meta.changes !== 1) return fail("This invite was just used", 409);
    let mid = was ? was.id : id();
    if (was) await env.DB.prepare("UPDATE members SET removed_at = NULL, role = 'member', display_name = ?, joined_at = ? WHERE id = ?").bind(dn, now(), mid).run();
    else await env.DB.prepare("INSERT INTO members (id, channel_id, device_id, display_name, role, joined_at) VALUES (?, ?, ?, ?, 'member', ?)").bind(mid, ch.id, dev.id, dn, now()).run();
    return json({ channel: await channelSummary(env, ch, { id: mid, role: "member", display_name: dn }) });
  }

  // ── a channel ──
  if (seg[0] === "channels" && seg[1]) {
    const chId = seg[1], m = await member(env, dev.id, chId);
    if (!m) return fail("You're not in this channel", 403);
    const ch = await env.DB.prepare("SELECT * FROM channels WHERE id = ?").bind(chId).first();
    if (!ch) return fail("This channel is gone", 404);

    if (M === "PATCH" && seg.length === 2) {
      if (!manages(m)) return fail("Only the owner and co-owners can change the channel", 403);
      const b = await body(req), sets = [], args = [];
      if (b.name !== undefined) { const name = clip(b.name, LIMIT.name); if (!name) return fail("A name is needed"); sets.push("name = ?"); args.push(name); }
      if (b.context !== undefined) { sets.push("context = ?"); args.push(clip(b.context, LIMIT.context)); }
      if (!sets.length) return fail("Nothing to change");
      await env.DB.prepare(`UPDATE channels SET ${sets.join(", ")} WHERE id = ?`).bind(...args, chId).run();
      return json({ ok: true, contextLimit: LIMIT.context, context: b.context !== undefined ? clip(b.context, LIMIT.context) : undefined });   // the app compares, to warn when an older server cut it
    }
    // Everything the AI needs to grill an idea in this channel: its context and the other ideas in it, newest first
    if (M === "GET" && seg[2] === "brief") {
      const limit = Math.min(100, Math.max(0, parseInt(url.searchParams.get("limit") || "40", 10) || 0));
      const chars = Math.min(2000, Math.max(100, parseInt(url.searchParams.get("chars") || "500", 10) || 500));
      const exclude = url.searchParams.get("exclude") || "";
      const rows = limit ? ((await env.DB.prepare(`SELECT i.id, i.updated_at, i.current_version, i.status, v.title, v.body, a.display_name AS author, g.items
          FROM ideas i JOIN versions v ON v.idea_id = i.id AND v.version = i.current_version JOIN members a ON a.id = i.author_id
          LEFT JOIN grill_cards g ON g.idea_id = i.id AND g.version = i.current_version
          WHERE i.channel_id = ?1 AND i.id != ?2 ORDER BY i.updated_at DESC LIMIT ?3`).bind(chId, exclude, limit).all()).results || []) : [];
      const total = await env.DB.prepare("SELECT COUNT(*) AS n FROM ideas WHERE channel_id = ? AND id != ?").bind(chId, exclude).first();
      return json({
        channel: { id: chId, name: ch.name, context: ch.context || "" },
        total: total.n,
        ideas: rows.map((r) => {
          let items = []; try { items = JSON.parse(r.items || "[]"); } catch (e) {}
          const body = String(r.body || "");
          return { id: r.id, title: r.title, author: r.author, version: r.current_version, status: statusOf(r), updatedAt: r.updated_at,
            body: body.length > chars ? body.slice(0, chars - 1).trimEnd() + "…" : body,
            settled: items.filter((x) => x.src !== "open").slice(0, 8).map((x) => ({ q: clip(x.q, 200), a: clip(x.a, 240) })),
            open: items.filter((x) => x.src === "open").slice(0, 6).map((x) => clip(x.q, 200)) };
        }),
      });
    }
    if (M === "GET" && seg[2] === "ideas") {
      const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get("limit") || "50", 10) || 50));
      const rows = (await env.DB.prepare(`SELECT i.id, i.author_id, i.created_at, i.updated_at, i.current_version, i.icon, i.status, v.title, a.display_name AS author, a.removed_at AS a_removed,
          g.n_own, g.n_accepted, g.n_open,
          (SELECT COALESCE(SUM(value), 0) FROM votes WHERE idea_id = i.id) AS votes,
          (SELECT value FROM votes WHERE idea_id = i.id AND member_id = ?2) AS my_vote,
          (SELECT COUNT(*) FROM comments WHERE idea_id = i.id) AS comments
        FROM ideas i JOIN versions v ON v.idea_id = i.id AND v.version = i.current_version JOIN members a ON a.id = i.author_id
        LEFT JOIN grill_cards g ON g.idea_id = i.id AND g.version = i.current_version
        WHERE i.channel_id = ?1 ORDER BY i.updated_at DESC LIMIT ?3`).bind(chId, m.id, limit).all()).results || [];
      return json({
        channel: await channelSummary(env, ch, m),
        ideas: rows.map((r) => ({ id: r.id, title: r.title, icon: parsed(r.icon), status: r.status || null, version: r.current_version, authorId: r.author_id, authorName: r.author, authorFormer: !!r.a_removed,
          mine: r.author_id === m.id, createdAt: r.created_at, updatedAt: r.updated_at, counts: { own: r.n_own || 0, accepted: r.n_accepted || 0, open: r.n_open || 0 },
          votes: r.votes || 0, myVote: r.my_vote || 0, comments: r.comments || 0 })),
      });
    }
    // Icons for ideas that have none, several at once; an idea's author may also replace its icon
    if (M === "PUT" && seg[2] === "icons") {
      const b = await body(req), saved = {};
      for (const [iid, x] of Object.entries(b.icons && typeof b.icons === "object" ? b.icons : {}).slice(0, 60)) {
        const icon = cleanIcon(x); if (!icon) continue;
        const r = await env.DB.prepare("UPDATE ideas SET icon = ? WHERE id = ? AND channel_id = ? AND (icon IS NULL OR (author_id = ? AND ? = 1))").bind(JSON.stringify(icon), iid, chId, m.id, b.replace ? 1 : 0).run();
        if (r.meta && r.meta.changes === 1) saved[iid] = icon;
      }
      return json({ icons: saved });
    }
    if (M === "POST" && seg[2] === "ideas") {
      const b = await body(req), card = cleanCard(b.card);
      if (!clip(b.title, LIMIT.title) || !clip(b.body, LIMIT.body)) return fail("A post needs a title and some text");
      if (!card.items.length) return fail("Every post is grilled: the grill card is missing");
      const ideaId = id(), t = now();
      await env.DB.batch([
        env.DB.prepare("INSERT INTO ideas (id, channel_id, author_id, created_at, updated_at, current_version) VALUES (?, ?, ?, ?, ?, 1)").bind(ideaId, chId, m.id, t, t),
        ...(await insertVersion(env, ideaId, 1, b, card)),
      ]);
      return json({ idea: { id: ideaId, version: 1 } });
    }
    if (M === "GET" && seg[2] === "members") {
      const rows = (await env.DB.prepare("SELECT id, display_name, role, joined_at FROM members WHERE channel_id = ? AND removed_at IS NULL ORDER BY CASE role WHEN 'owner' THEN 0 WHEN 'coowner' THEN 1 ELSE 2 END, joined_at").bind(chId).all()).results || [];
      const invites = manages(m) ? ((await env.DB.prepare(`SELECT substr(i.token_hash, 1, 16) AS id, i.created_at, c.display_name AS by FROM invites i JOIN members c ON c.id = i.created_by
        WHERE i.channel_id = ? AND i.used_at IS NULL AND i.revoked_at IS NULL ORDER BY i.created_at DESC`).bind(chId).all()).results || []) : [];
      return json({ channel: { id: chId, name: ch.name, context: ch.context || "", myRole: m.role, memberId: m.id },
        members: rows.map((r) => ({ id: r.id, displayName: r.display_name, role: r.role, joinedAt: r.joined_at, you: r.id === m.id })),
        invites: invites.map((r) => ({ id: r.id, createdBy: r.by, createdAt: r.created_at })) });
    }
    if (M === "POST" && seg[2] === "invites") {
      if (!manages(m)) return fail("Only the owner and co-owners can invite people", 403);
      const tok = token();
      await env.DB.prepare("INSERT INTO invites (token_hash, channel_id, created_by, created_at) VALUES (?, ?, ?, ?)").bind(await sha(tok), chId, m.id, now()).run();
      return json({ link: `${url.origin}/i/${tok}` });   // shown once; only its hash is kept
    }
    if (M === "DELETE" && seg[2] === "invites" && seg[3]) {
      if (!manages(m)) return fail("Only the owner and co-owners can revoke invites", 403);
      if (!/^[0-9a-f]{16}$/.test(seg[3])) return fail("Unknown invite", 404);
      await env.DB.prepare("UPDATE invites SET revoked_at = ? WHERE channel_id = ? AND substr(token_hash, 1, 16) = ? AND used_at IS NULL").bind(now(), chId, seg[3]).run();
      return json({ ok: true });
    }
    if (M === "PATCH" && seg[2] === "members" && seg[3]) {
      const b = await body(req), mid = seg[3] === "me" ? m.id : seg[3];
      const target = await env.DB.prepare("SELECT id, role FROM members WHERE id = ? AND channel_id = ? AND removed_at IS NULL").bind(mid, chId).first();
      if (!target) return fail("Not a member of this channel", 404);
      const self = target.id === m.id;
      if (b.remove) {
        if (!self && !manages(m)) return fail("Only the owner and co-owners can remove people", 403);
        if (!self && target.role === "owner") return fail("The owner can't be removed", 403);
        if (self && target.role === "owner") {   // the owner leaves: the longest-standing co-owner takes over
          const next = await env.DB.prepare("SELECT id FROM members WHERE channel_id = ? AND role = 'coowner' AND removed_at IS NULL ORDER BY joined_at LIMIT 1").bind(chId).first();
          if (!next) return fail("Make someone a co-owner first, so the channel keeps an owner", 409);
          await env.DB.prepare("UPDATE members SET role = 'owner' WHERE id = ?").bind(next.id).run();
        }
        await env.DB.prepare("UPDATE members SET removed_at = ?, role = 'member' WHERE id = ?").bind(now(), target.id).run();
        return json({ ok: true });
      }
      if (b.role) {
        if (!manages(m) || self) return fail("Only the owner and co-owners can change someone else's role", 403);
        if (target.role === "owner") return fail("The owner's role can't be changed", 403);
        if (!["member", "coowner"].includes(b.role)) return fail("Unknown role");
        await env.DB.prepare("UPDATE members SET role = ? WHERE id = ?").bind(b.role, target.id).run();
        return json({ ok: true });
      }
      return fail("Nothing to change");
    }
  }

  // ── an idea ──
  if (seg[0] === "ideas" && seg[1]) {
    const { idea, m, error } = await ideaFor(env, dev, seg[1]);
    if (error) return error;
    const mine = idea.author_id === m.id;

    if (M === "GET" && seg.length === 2) {
      const [vs, cs, vt, au] = await Promise.all([
        env.DB.prepare(`SELECT v.version, v.title, v.body, v.rewritten, v.created_at, v.tldr, g.items, g.n_own, g.n_accepted, g.n_open, g.provider, g.model, g.summary
          FROM versions v LEFT JOIN grill_cards g ON g.idea_id = v.idea_id AND g.version = v.version WHERE v.idea_id = ? ORDER BY v.version DESC`).bind(idea.id).all(),
        env.DB.prepare(`SELECT c.id, c.version, c.member_id, c.body, c.created_at, c.parent_id, c.card, a.display_name, a.removed_at FROM comments c JOIN members a ON a.id = c.member_id
          WHERE c.idea_id = ? ORDER BY c.created_at`).bind(idea.id).all(),
        env.DB.prepare("SELECT COALESCE(SUM(value), 0) AS votes, (SELECT value FROM votes WHERE idea_id = ?1 AND member_id = ?2) AS mine FROM votes WHERE idea_id = ?1").bind(idea.id, m.id).first(),
        env.DB.prepare("SELECT display_name, removed_at FROM members WHERE id = ?").bind(idea.author_id).first(),
      ]);
      return json({ idea: {
        id: idea.id, channelId: idea.channel_id, authorId: idea.author_id, authorName: au ? au.display_name : "Someone", authorFormer: !!(au && au.removed_at),
        createdAt: idea.created_at, updatedAt: idea.updated_at, icon: parsed(idea.icon), status: idea.status || null, mine, canDelete: mine || manages(m), canShare: mine || manages(m), share: (mine || manages(m)) && idea.share_code ? `${url.origin}/s/${idea.share_code}` : null, votes: vt.votes || 0, myVote: vt.mine || 0,
        versions: (vs.results || []).map((v) => ({ version: v.version, title: v.title, body: v.body, rewritten: !!v.rewritten, createdAt: v.created_at, tldr: parsed(v.tldr),
          card: { items: v.items ? JSON.parse(v.items) : [], counts: { own: v.n_own || 0, accepted: v.n_accepted || 0, open: v.n_open || 0 }, provider: v.provider || "", model: v.model || "", summary: v.summary || "" } })),
        comments: (cs.results || []).map((c) => ({ id: c.id, version: c.version, memberId: c.member_id, authorName: c.display_name, authorFormer: !!c.removed_at,
          body: c.body, createdAt: c.created_at, mine: c.member_id === m.id, canDelete: c.member_id === m.id || manages(m),
          parentId: c.parent_id || null, card: c.card ? (() => { try { return JSON.parse(c.card); } catch (e) { return null; } })() : null })),
      } });
    }
    if (M === "POST" && seg[2] === "versions") {
      if (!mine) return fail("Only the author can regrill an idea", 403);
      const b = await body(req), card = cleanCard(b.card);
      if (!clip(b.title, LIMIT.title) || !clip(b.body, LIMIT.body)) return fail("A post needs a title and some text");
      if (!card.items.length) return fail("Every version is grilled: the grill card is missing");
      const v = idea.current_version + 1;
      const r = await env.DB.prepare("UPDATE ideas SET current_version = ?, updated_at = ?, status = NULL WHERE id = ? AND current_version = ?").bind(v, now(), idea.id, idea.current_version).run();
      if (!r.meta || r.meta.changes !== 1) return fail("Another version was just posted. Refresh and regrill again.", 409);
      await env.DB.batch(await insertVersion(env, idea.id, v, b, card));
      return json({ version: v });
    }
    // A version's TL;DR: whoever has a key writes it first, for everyone; after that only the idea's author replaces it
    if (M === "PUT" && seg[2] === "tldr") {
      const b = await body(req), v = Number(b.version), t = cleanTldr(b.tldr);
      if (!t.gist) return fail("A TL;DR needs its one-line summary");
      const row = await env.DB.prepare("SELECT tldr FROM versions WHERE idea_id = ? AND version = ?").bind(idea.id, v).first();
      if (!row) return fail("This idea has no such version", 404);
      const text = JSON.stringify({ ...t, by: m.display_name, at: now() });
      const r = mine ? await env.DB.prepare("UPDATE versions SET tldr = ? WHERE idea_id = ? AND version = ?").bind(text, idea.id, v).run()
        : await env.DB.prepare("UPDATE versions SET tldr = ? WHERE idea_id = ? AND version = ? AND tldr IS NULL").bind(text, idea.id, v).run();
      if (!r.meta || r.meta.changes !== 1) return fail("This version already has a TL;DR; only the author can replace it", 409);
      return json({ tldr: JSON.parse(text) });
    }
    if (M === "POST" && seg[2] === "comments") {
      const b = await body(req), text = clip(b.body, LIMIT.comment);
      if (!text) return fail("Write something first");
      let parent = null, card = null;
      if (b.parentId) {   // a reply answers one comment on this idea; replies don't nest
        parent = await env.DB.prepare("SELECT id, parent_id FROM comments WHERE id = ? AND idea_id = ?").bind(String(b.parentId), idea.id).first();
        if (!parent) return fail("That comment is gone", 404);
        if (parent.parent_id) return fail("Answer the comment itself, not a reply");
      }
      if (b.card) {   // a grilled answer: only the idea's author grills, and only in answer to a comment
        if (!mine) return fail("Only the idea's author can post a grilled answer", 403);
        if (!parent) return fail("A grilled answer answers a comment");
        card = cleanCard(b.card);
        if (!card.items.length) return fail("A grilled answer needs its grill card");
      }
      const cid = id();
      await env.DB.prepare("INSERT INTO comments (id, idea_id, version, member_id, body, created_at, parent_id, card) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(cid, idea.id, idea.current_version, m.id, text, now(), parent ? parent.id : null, card ? JSON.stringify({ items: card.items, counts: { own: card.own, accepted: card.accepted, open: card.open }, provider: card.provider, model: card.model, summary: card.summary }) : null).run();
      return json({ comment: { id: cid } });
    }
    // Done and cancelled are said by a person; without either, the version says raw or wip. A new version starts work again (above).
    if (M === "PUT" && seg[2] === "status") {
      if (!mine && !manages(m)) return fail("Only the idea's author, the owner and co-owners can change its status", 403);
      const s = (await body(req)).status || null;
      if (s !== null && s !== "done" && s !== "cancelled") return fail("Unknown status");
      await env.DB.prepare("UPDATE ideas SET status = ? WHERE id = ?").bind(s, idea.id).run();
      return json({ status: s });
    }
    // A web link for people without GrillIt: the idea's author, the owner and co-owners make it and turn it off
    if (seg[2] === "share" && (M === "POST" || M === "DELETE")) {
      if (!mine && !manages(m)) return fail("Only the idea's author, the owner and co-owners can share it outside the channel", 403);
      if (M === "DELETE") { await env.DB.prepare("UPDATE ideas SET share_code = NULL WHERE id = ?").bind(idea.id).run(); return json({ link: null }); }
      await env.DB.prepare("UPDATE ideas SET share_code = ? WHERE id = ? AND share_code IS NULL").bind(shortCode(), idea.id).run();   // it has one already: the same link again
      const r = await env.DB.prepare("SELECT share_code FROM ideas WHERE id = ?").bind(idea.id).first();
      return r && r.share_code ? json({ link: `${url.origin}/s/${r.share_code}` }) : fail("This idea is gone", 404);
    }
    if (M === "PUT" && seg[2] === "vote") {
      const v = Number((await body(req)).value);
      if (v === 1 || v === -1) await env.DB.prepare("INSERT INTO votes (idea_id, member_id, value) VALUES (?, ?, ?) ON CONFLICT (idea_id, member_id) DO UPDATE SET value = excluded.value").bind(idea.id, m.id, v).run();
      else await env.DB.prepare("DELETE FROM votes WHERE idea_id = ? AND member_id = ?").bind(idea.id, m.id).run();
      const t = await env.DB.prepare("SELECT COALESCE(SUM(value), 0) AS votes FROM votes WHERE idea_id = ?").bind(idea.id).first();
      return json({ votes: t.votes || 0, myVote: v === 1 || v === -1 ? v : 0 });
    }
    if (M === "DELETE" && seg.length === 2) {
      if (!mine && !manages(m)) return fail("Only the author, the owner and co-owners can delete an idea", 403);
      await env.DB.batch(["votes", "comments", "grill_cards", "versions"].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE idea_id = ?`).bind(idea.id))
        .concat(env.DB.prepare("DELETE FROM ideas WHERE id = ?").bind(idea.id)));   // hard delete: nothing is kept
      return json({ ok: true });
    }
  }

  // ── a comment ──
  if (M === "DELETE" && seg[0] === "comments" && seg[1]) {
    const c = await env.DB.prepare("SELECT c.id, c.member_id, i.channel_id FROM comments c JOIN ideas i ON i.id = c.idea_id WHERE c.id = ?").bind(seg[1]).first();
    if (!c) return fail("This comment is gone", 404);
    const m = await member(env, dev.id, c.channel_id);
    if (!m || (c.member_id !== m.id && !manages(m))) return fail("Only its author, the owner and co-owners can delete a comment", 403);
    await env.DB.prepare("DELETE FROM comments WHERE id = ? OR parent_id = ?").bind(c.id, c.id).run();   // its answers go with it
    return json({ ok: true });
  }
  return fail("Not found", 404);
}

// ── creator codes: only whoever runs the server (wrangler secret put ADMIN_TOKEN) ──
async function admin(req, env, url) {
  const h = req.headers.get("Authorization") || "";
  if (!env.ADMIN_TOKEN || h !== "Bearer " + env.ADMIN_TOKEN) return fail("Not allowed", 403);
  const b = await body(req);
  if (url.pathname === "/admin/creator-codes") {
    const code = token(18);
    await env.DB.prepare("INSERT INTO creator_codes (code_hash, note, created_at) VALUES (?, ?, ?)").bind(await sha(code), clip(b.note, 120), now()).run();
    return json({ code, link: `${url.origin}/c/${code}`, note: clip(b.note, 120) });
  }
  if (url.pathname === "/admin/creator-codes/revoke") {
    const r = await env.DB.prepare("UPDATE creator_codes SET revoked_at = ? WHERE code_hash = ? AND used_at IS NULL").bind(now(), await sha(String(b.code || ""))).run();
    return json({ revoked: !!(r.meta && r.meta.changes) });
  }
  return fail("Not found", 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    try {
      if (!migrated) migrated = migrate(env);
      await migrated;
      if (req.method === "GET" && p === "/health") return json({ ok: true, version: VERSION });
      if (req.method === "GET" && /^\/i\/[A-Za-z0-9_-]{16,}$/.test(p)) return linkPage(env, "invite", p.slice(3));
      if (req.method === "GET" && /^\/c\/[A-Za-z0-9_-]{16,}$/.test(p)) return linkPage(env, "create", p.slice(3));
      if ((req.method === "GET" || req.method === "HEAD") && p.startsWith("/s/")) return /^\/s\/[A-Za-z0-9]{12}$/.test(p) ? await sharedIdea(env, p.slice(3)) : gonePage();
      if (req.method === "POST" && p.startsWith("/admin/")) return await admin(req, env, url);
      if (req.method === "POST" && p === "/devices") {   // the only unauthenticated write: rate-limit this path in Cloudflare
        const { secret } = await body(req);
        if (typeof secret !== "string" || secret.length < 48 || secret.length > 128) return fail("Bad secret");
        const devId = id();
        await env.DB.prepare("INSERT INTO devices (id, secret_hash, created_at) VALUES (?, ?, ?)").bind(devId, await sha(secret), now()).run();
        return json({ deviceId: devId });
      }
      const dev = await device(req, env);
      if (!dev) return fail("Unknown device", 401);
      return await route(req, env, dev, url);
    } catch (e) {
      console.error(e && e.stack || e);
      return fail("Server error", 500);
    }
  },
};
