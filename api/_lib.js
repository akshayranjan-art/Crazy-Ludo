/* OPTUM · Alpha NextGen Eclipse · CONTROL ROOM V7.7.7 · Cloudflare D1 Server (350 MB Cap) */
let _db = null, _env = {}, _ready = false;
export let OWNER = 'aranja14';
const MAX_DB_BYTES = 350 * 1024 * 1024; // 350 MB hard limit

export function bindEnv(env) {
  if (_db !== (env && env.DB)) _ready = false;
  _db = env && env.DB ? env.DB : null;
  _env = env || {};
  OWNER = String(_env.CR_OWNER || 'aranja14').toLowerCase();
}
export const getEnv = (k) => _env[k];
export function E(m, code) { const e = new Error(m); e.code = code || 400; return e; }
const J = (s) => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };

let _size = 0;
const note = (r) => { try { const z = r && r.meta && r.meta.size_after; if (z) _size = +z; } catch (e) {} return r; };
async function dbSize() {
  if (!_size) note(await _db.prepare('SELECT 1 AS x').all());
  return _size;
}
async function checkQuota() {
  if ((await dbSize()) >= MAX_DB_BYTES) throw E('Database 350 MB limit reached. Purana data delete karke space khali karein.', 400);
}
/* value -> SQL literal (bulk inserts / long lists: D1 allows only 100 bound values per query) */
const lit = (v) => v == null || (typeof v === 'number' && !isFinite(v)) ? 'NULL'
  : typeof v === 'number' ? String(v) : typeof v === 'boolean' ? (v ? '1' : '0')
  : "'" + String(v).replace(/\0/g, '').replace(/'/g, "''") + "'";
async function runBatch(stmts) {
  const out = [];
  for (let i = 0; i < stmts.length; i += 40) {
    const r = await _db.batch(stmts.slice(i, i + 40));
    r.forEach((x) => { note(x); out.push(x); });
  }
  return out;
}
/* many rows -> few multi-row INSERT statements (inline literals), sent in batches */
export async function bulk(head, rows, tail) {
  const stmts = [];
  let cur = [], len = 0;
  const flush = () => { if (cur.length) stmts.push(_db.prepare(head + ' VALUES ' + cur.join(',') + (tail ? ' ' + tail : ''))); cur = []; len = 0; };
  for (const r of rows) {
    const t = '(' + r.map(lit).join(',') + ')';
    if (cur.length >= 150 || len + t.length > 60000) flush();
    cur.push(t); len += t.length;
  }
  flush();
  if (stmts.length) await runBatch(stmts);
}
/* "does this key exist" for many keys -> rows found */
async function lookup(sel, tool, cols, rows) {
  const stmts = [];
  for (let i = 0; i < rows.length; i += 200) {
    const v = rows.slice(i, i + 200).map((r) => '(' + r.map(lit).join(',') + ')').join(',');
    stmts.push(_db.prepare(sel + ' WHERE tool = ' + lit(tool) + ' AND (' + cols + ') IN (VALUES ' + v + ')'));
  }
  const out = [];
  (await runBatch(stmts)).forEach((r) => (r.results || []).forEach((x) => out.push(x)));
  return out;
}
const zip = (...cols) => cols[0].map((_, i) => cols.map((c) => c[i]));

/* Postgres-style SQL (used by all modules)  ->  SQLite / D1 */
function tr(text, params) {
  const flat = [];
  let sql = String(text).trim()
    .replace(/::[a-z_]+(\[\])?/gi, '')
    .replace(/to_char\(\(at AT TIME ZONE 'Asia\/Kolkata'\),\s*'YYYY-MM-DD'\)/gi, "date((at + 19800000)/1000, 'unixepoch')")
    .replace(/to_char\(d,\s*'YYYY-MM'\)/gi, 'substr(d, 1, 7)')
    .replace(/\(now\(\) AT TIME ZONE 'Asia\/Kolkata'\)/gi, "datetime((unixepoch('now')*1000 + 19800000)/1000, 'unixepoch')")
    .replace(/\(at AT TIME ZONE 'Asia\/Kolkata'\)/gi, "datetime((at + 19800000)/1000, 'unixepoch')")
    .replace(/extract\(hour FROM datetime\(\(at \+ 19800000\)\/1000, 'unixepoch'\)\)/gi, "CAST(strftime('%H', (at + 19800000)/1000, 'unixepoch') AS INTEGER)")
    .replace(/extract\(minute FROM datetime\(\(at \+ 19800000\)\/1000, 'unixepoch'\)\)/gi, "CAST(strftime('%M', (at + 19800000)/1000, 'unixepoch') AS INTEGER)")
    .replace(/count\(\*\)\s*FILTER\s*\(WHERE\s+([^)]+)\)/gi, 'sum(CASE WHEN $1 THEN 1 ELSE 0 END)')
    .replace(/\bILIKE\b/gi, 'LIKE')
    .replace(/octet_length\(/gi, 'length(')
    .replace(/(\w+)->>'([^']+)'/g, "json_extract($1, '$.$2')");
  /* one left-to-right pass, so the bound values always stay in the same order as the ? marks */
  sql = sql.replace(/=\s*ANY\(\s*\$(\d+)\s*\)|now\(\)\s*-\s*\(\s*\$(\d+)\s*\*\s*interval\s*'1 day'\s*\)|\$(\d+)/gi, (m, a, b, c) => {
    if (a) {
      const arr = Array.isArray(params[+a - 1]) ? params[+a - 1] : [];
      if (!arr.length) return 'IN (NULL)';
      if (arr.length > 40) return 'IN (' + arr.map(lit).join(',') + ')';
      flat.push(...arr.map((x) => (typeof x === 'boolean' ? +x : x)));
      return 'IN (' + arr.map(() => '?').join(',') + ')';
    }
    if (b) { flat.push(Date.now() - (+params[+b - 1] || 30) * 86400000); return '?'; }
    let val = params[+c - 1];
    if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val)) val = Date.parse(val);
    flat.push(val === undefined ? null : typeof val === 'boolean' ? +val : val);
    return '?';
  });
  sql = sql
    .replace(/now\(\)\s*-\s*interval\s*'(\d+)\s*days?'/gi, (_, d) => String(Date.now() - +d * 86400000))
    .replace(/\bnow\(\)/gi, String(Date.now()));
  return { sql, flat };
}

export async function q(text, params = []) {
  if (!_db) throw E('D1 Database (DB) not bound in Cloudflare Pages > Settings > Bindings.', 500);
  const raw = String(text).trim();

  /* ---- bulk paths (were unnest() in Postgres) ---- */
  if (/unnest\(/i.test(raw)) {
    if (/INTO\s+trk_row/i.test(raw)) {
      await checkQuota();
      const [kind, ks, vs] = params;
      await bulk('INSERT INTO trk_row (kind, k, v, up) ', ks.map((k, i) => [kind, k, vs[i], Date.now()]).map((r) => r), 'ON CONFLICT (kind, k) DO UPDATE SET v = excluded.v, up = excluded.up');
      return [];
    }
    if (/FROM\s+oh_day\s+WHERE/i.test(raw)) { const [tool, D, E2, P] = params; return lookup('SELECT d, e, p FROM oh_day', tool, 'd, e, p', zip(D, E2, P)); }
    if (/FROM\s+oh_mon\s+WHERE/i.test(raw)) { const [tool, M, E2, P] = params; return lookup('SELECT m, e, p FROM oh_mon', tool, 'm, e, p', zip(M, E2, P)); }
    if (/INTO\s+oh_day/i.test(raw)) {
      await checkQuota();
      const [tool, D, E2, P, V, F] = params;
      const rows = zip(D, E2, P, V, F).map((r) => [tool, ...r]);
      if (/DO NOTHING/i.test(raw)) await bulk('INSERT OR IGNORE INTO oh_day (tool, d, e, p, vol, fte)', rows);
      else await bulk('INSERT INTO oh_day (tool, d, e, p, vol, fte)', rows, 'ON CONFLICT (tool, d, e, p) DO UPDATE SET vol = excluded.vol, fte = excluded.fte');
      return [];
    }
    if (/INTO\s+oh_mon/i.test(raw)) {
      await checkQuota();
      const [tool, ...C] = params;
      const rows = zip(...C).map((r) => [tool, ...r]);
      const h = 'INTO oh_mon (tool, m, e, p, aud, err, rate, bia, bid, cba, cbs)';
      if (/DO NOTHING/i.test(raw)) await bulk('INSERT OR IGNORE ' + h, rows);
      else await bulk('INSERT ' + h, rows, 'ON CONFLICT (tool, m, e, p) DO UPDATE SET aud = coalesce(excluded.aud, oh_mon.aud), err = coalesce(excluded.err, oh_mon.err), rate = coalesce(excluded.rate, oh_mon.rate), bia = coalesce(excluded.bia, oh_mon.bia), bid = coalesce(excluded.bid, oh_mon.bid), cba = coalesce(excluded.cba, oh_mon.cba), cbs = coalesce(excluded.cbs, oh_mon.cbs)');
      return [];
    }
  }
  if (/pg_database_size/i.test(raw)) {
    const ev = await _db.prepare('SELECT count(*) AS n FROM cr_ev').first();
    return [{ b: await dbSize(), n: (ev && +ev.n) || 0, limit: MAX_DB_BYTES }];
  }
  if (/^WITH\s+d\s+AS\s*\(DELETE/i.test(raw)) {
    const [tool, upto] = params;
    const r = note(await _db.prepare("DELETE FROM cr_ev WHERE tool = ? AND date((at + 19800000)/1000, 'unixepoch') <= ?").bind(tool, upto).run());
    return [{ n: (r.meta && r.meta.changes) || 0 }];
  }
  if (/^INSERT\s+INTO/i.test(raw) && !/cr_ev|cr_kv|trk_log/i.test(raw)) await checkQuota();

  /* very long "= ANY(list)" (read / delete only) -> run in pieces */
  const big = raw.match(/=\s*ANY\(\s*\$(\d+)\s*\)/i);
  if (big && Array.isArray(params[+big[1] - 1]) && params[+big[1] - 1].length > 1500 && !/count\(|sum\(|group\s+by/i.test(raw)) {
    const arr = params[+big[1] - 1], out = [];
    for (let i = 0; i < arr.length; i += 1500) {
      const p2 = params.slice(); p2[+big[1] - 1] = arr.slice(i, i + 1500);
      (await q(text, p2)).forEach((x) => out.push(x));
    }
    return out;
  }

  let { sql, flat } = tr(raw, params);
  if (/^INSERT INTO cr_ev/i.test(sql) && !/\(\s*at\s*,/i.test(sql)) {
    sql = sql.replace(/^INSERT INTO cr_ev\s*\(/i, 'INSERT INTO cr_ev (at, ').replace(/VALUES\s*\(/i, 'VALUES (' + Date.now() + ', ');
  }
  if (/^INSERT INTO trk_log/i.test(sql) && !/\(\s*at\s*,/i.test(sql)) {
    sql = sql.replace(/^INSERT INTO trk_log\s*\(/i, 'INSERT INTO trk_log (at, ').replace(/VALUES\s*\(/i, 'VALUES (' + Date.now() + ', ');
  }
  const stmt = _db.prepare(sql).bind(...flat);
  if (/^(SELECT|WITH)/i.test(sql) || /RETURNING/i.test(sql)) return note(await stmt.all()).results || [];
  note(await stmt.run());
  return [];
}

export async function init() {
  if (!_db) throw E('D1 Database not connected. Pages > Settings > Bindings > DB add karo.', 500);
  if (!_ready) {
    await _db.batch([
      _db.prepare('CREATE TABLE IF NOT EXISTS cr_kv (k TEXT PRIMARY KEY, v TEXT, exp INTEGER)'),
      _db.prepare('CREATE TABLE IF NOT EXISTS cr_ev (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, tool TEXT, who TEXT, act TEXT, res TEXT, rows INTEGER DEFAULT 0, pc TEXT, pw TEXT)'),
      _db.prepare('CREATE INDEX IF NOT EXISTS idx_cr_ev_tool_at ON cr_ev (tool, at)')
    ]);
    _ready = true;
  }
}

export async function kget(k) { const r = await q('SELECT v FROM cr_kv WHERE k = $1 AND (exp IS NULL OR exp > $2)', [k, Date.now()]); return r.length ? J(r[0].v) : null; }
export async function kset(k, v, sec) { const exp = sec && sec > 0 ? Date.now() + Math.floor(sec) * 1000 : null; await q('INSERT INTO cr_kv (k, v, exp) VALUES ($1, $2, $3) ON CONFLICT (k) DO UPDATE SET v = excluded.v, exp = excluded.exp', [k, JSON.stringify(v), exp]); }
export async function kdel(k) { await q('DELETE FROM cr_kv WHERE k = $1', [k]); }

const SEED = [
  ['DBM TRACKER SHEET', 'V35.0.7', '#3dff8a', 'DBM TRACKER', 'DBM_Tracker_Backup'],
  ['OMEGA DYNAMIC REPORT', 'v24.0.7', '#ffd24a', 'OMEGA'], ['PCIS DOWNTIME TRACKER', 'V26.0.7', '#c05aff', 'PCIS DOWNTIME'],
  ['PCRL HUDDLE REPORT', 'v27.0.7', '#3dff8a', 'PCRL HUDDLE'], ['REPRICING UOM', 'V23.0.7', '#ffd24a', 'REPRICING'],
  ['RATE MATCH AUDIT', 'v6.0.7', '#5aa8ff', 'RATE MATCH'], ['PDF EXTRACTOR HYD', 'v22.0.7', '#ff4d6a', 'PDF EXTRACTOR'],
  ['PROVIDE PICK QA', 'V11.0.7', '#5aa8ff', 'PROVIDE PICK QA'], ['CHECKLIST AUDIT TOOLS', 'v21.0.7', '#ff9a2e', 'CHECKLIST'],
  ['UOM SUMMARY DBM', 'V3.0.7', '#c05aff', 'UOM SUMMARY'], ['PCRL SUPERLOAD & RESEARCH', 'v7.0.7', '#3dff8a', 'SUPERLOAD'],
  ['BLENDED DRG AUDIT', 'v25.0.7', '#5aa8ff', 'BLENDED'], ['DBM PRODUCTIVITY TOOLS', 'v25.0.7', '#ff9a2e', 'DBM PRODUCTIVITY']
];
export async function tools() {
  let t = await kget('tools');
  if (!t) { t = SEED.map((x, i) => ({ id: 't' + (i + 1), name: x[0], ver: x[1], color: x[2], log: x[3], bk: x[4] || x[0].replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_Backup', url: '', key: '' })); await kset('tools', t); }
  if (!t.some(x => /SCORE\s*CARD/i.test(String(x.log || '') + ' ' + String(x.name || ''))) && !(await kget('sc_seeded'))) {
    t.push({ id: 't' + (t.length + 1) + 'sc', name: 'SCORE CARD REPORT', ver: 'V50.0.7', color: '#ff9a2e', log: 'SCORE CARD', bk: 'Score_Card_Backup', url: '', key: '' });
    await kset('tools', t); await kset('sc_seeded', 1);
  }
  return t;
}
export async function opt() { return Object.assign({ evDays: 30, cut: '18:00', speed: 'normal' }, (await kget('opt')) || {}); }
export async function trim(days) {
  const ids = (await tools()).filter(t => /REPRICING/i.test(String(t.log || '') + ' ' + String(t.name || ''))).map(t => t.id);
  const cut1 = Date.now() - Math.max(1, +days || 30) * 86400000;
  if (ids.length) await q('DELETE FROM cr_ev WHERE at < $1 AND tool NOT IN (' + ids.map((_, i) => '$' + (i + 2)).join(',') + ')', [cut1, ...ids]);
  else await q('DELETE FROM cr_ev WHERE at < $1', [cut1]);
  if (ids.length) await q('DELETE FROM cr_ev WHERE at < $1 AND tool = ANY($2)', [Date.now() - 5475 * 86400000, ids]);
  await q('DELETE FROM cr_kv WHERE exp IS NOT NULL AND exp < $1', [Date.now()]);
}

const enc = new TextEncoder();
export async function hash(pw) {
  const k = await crypto.subtle.importKey('raw', enc.encode(String(pw)), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('CR777|' + OWNER), iterations: 60000, hash: 'SHA-256' }, k, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
export function json(r, status = 200, extra = {}) {
  return new Response(JSON.stringify(r), { status, headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, extra) });
}
