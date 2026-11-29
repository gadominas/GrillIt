// GrillIt's own service for the testkit: the real Worker (worker/src/index.js) on an in-memory SQLite database,
// one per run (ctx.state), so scenarios exercise the same server the phone talks to.
const path = require('path'), fs = require('fs');
const SERVER = 'https://grillit.test';
const ADMIN = 'admin-test-token';

async function server(ctx) {
  if (ctx.state.grillit) return ctx.state.grillit;
  const { DatabaseSync } = require('node:sqlite');
  const sql = new DatabaseSync(':memory:');
  sql.exec(fs.readFileSync(path.join(__dirname, '../worker/schema.sql'), 'utf8'));
  // D1 accepts ?NNN reused or out of order (as SQLite does); node:sqlite does not, so rewrite each to a plain ? in order.
  const exec = (q, a, how) => { let max = 0; const args = [];
    const nq = q.replace(/\?(\d*)/g, (_, n) => { const i = n ? +n : max + 1; max = Math.max(max, i); args.push(a[i - 1]); return '?'; });
    return sql.prepare(nq)[how](...args); };
  const D1 = {
    prepare(q) {
      const st = { args: [], bind(...a) { st.args = a; return st; },
        first: async () => { const r = exec(q, st.args, 'get'); return r ? { ...r } : null; },
        all: async () => ({ results: exec(q, st.args, 'all').map((r) => ({ ...r })) }),
        run: async () => ({ meta: { changes: Number(exec(q, st.args, 'run').changes) } }) };
      return st;
    },
    async batch(sts) { sql.exec('BEGIN'); try { for (const s of sts) await s.run(); sql.exec('COMMIT'); } catch (e) { sql.exec('ROLLBACK'); throw e; } },
  };
  const worker = (await import(path.join(__dirname, '../worker/src/index.js'))).default;
  const env = { DB: D1, ADMIN_TOKEN: ADMIN, SCRIPT_NAME: 'GrillIt' };
  const fetch = async (method, url, body, auth) => {
    const res = await worker.fetch(new Request(url, { method, headers: Object.assign({ 'Content-Type': 'application/json' }, auth ? { Authorization: auth } : {}), body: body || undefined }), env);
    return { status: res.status, text: await res.text() };
  };
  ctx.state.grillit = { sql, fetch, admin: (p, b) => fetch('POST', SERVER + p, JSON.stringify(b || {}), 'Bearer ' + ADMIN) };
  return ctx.state.grillit;
}

const routes = [
  { name: 'grillit worker', match: SERVER, respond: async (req, ctx) => {
    const s = await server(ctx);
    const h = req.headers || {};
    const auth = h.Authorization || h.authorization;
    const r = await s.fetch(req.method || 'GET', req.url, req.body, auth);
    return { status: r.status, body: r.text, type: 'application/json' };
  } },
];
module.exports = { routes, server, SERVER };
