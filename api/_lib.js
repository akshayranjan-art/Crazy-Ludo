/* OPTUM · Alpha NextGen Eclipse · CONTROL ROOM V7.7.7 · server (Vercel + Neon)
   Isse badalne ki zarurat nahi. Sab kuch Control Room page ke andar se hota hai. */
import { neon } from '@neondatabase/serverless';

const DB = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL;
const OWNER = String(process.env.CR_OWNER || 'aranja14').toLowerCase();
let sql = null, ready = null;
export const q = (text, params) => sql.query(text, params || []);
export function E(m, code) { const e = new Error(m); e.code = code || 400; return e; }
const J = (s) => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };

export async function init() {
  if (!DB) throw E('Database not connected. Vercel > Storage > Neon connect karo > Redeploy.', 500);
  if (!sql) sql = neon(DB);
  if (!ready) ready = (async () => {
    const have = await q("SELECT to_regclass('cr_kv') AS a, to_regclass('cr_ev_at') AS b"); if (have[0].a && have[0].b) return; /* fast start */
    await q('CREATE TABLE IF NOT EXISTS cr_kv (k text PRIMARY KEY, v text NOT NULL, exp timestamptz)');
    await q('CREATE TABLE IF NOT EXISTS cr_ev (id bigserial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), tool text NOT NULL, who text, act text, res text, rows int NOT NULL DEFAULT 0, pc text, pw text)');
    await q('CREATE INDEX IF NOT EXISTS cr_ev_at ON cr_ev (at)');
    await q('DELETE FROM cr_kv WHERE exp IS NOT NULL AND exp < now()');
  })().catch((e) => { ready = null; throw e; });
  return ready;
}
export async function kget(k) { const r = await q('SELECT v FROM cr_kv WHERE k = $1 AND (exp IS NULL OR exp > now())', [k]); return r.length ? J(r[0].v) : null; }
export async function kset(k, v, sec) { await q("INSERT INTO cr_kv (k, v, exp) VALUES ($1, $2, CASE WHEN $3::int > 0 THEN now() + ($3::int * interval '1 second') ELSE NULL END) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v, exp = EXCLUDED.exp", [k, JSON.stringify(v), sec ? Math.floor(sec) : 0]); }
export async function kdel(k) { await q('DELETE FROM cr_kv WHERE k = $1', [k]); }

/* pehle se bhare hue projects (link baad me Control Room > TOOLS & LINKS se daalo) */
const SEED = [
  ['DBM TRACKER SHEET', 'V35.0.7', '#3dff8a', 'DBM TRACKER', 'DBM_Tracker_Backup'],
  ['OMEGA DYNAMIC REPORT', 'v24.0.7', '#ffd24a', 'OMEGA'], ['PCIS DOWNTIME TRACKER', 'V26.0.7', '#c05aff', 'PCIS DOWNTIME'],
  ['PCRL HUDDLE REPORT', 'v27.0.7', '#3dff8a', 'PCRL HUDDLE'], ['REPRICING UOM', 'V23.0.7', '#ffd24a', 'REPRICING'],
  ['RATE MATCH AUDIT', 'v6.0.7', '#5aa8ff', 'RATE MATCH'], ['PDF EXTRACTOR HYD', 'v22.0.7', '#ff4d6a', 'PDF EXTRACTOR'],
  ['PROVIDE PICK QA', 'V11.0.7', '#5aa8ff', 'PROVIDE PICK QA'], ['CHECKLIST AUDIT TOOLS', 'v21.0.7', '#ff9a2e', 'CHECKLIST'],
  ['UOM SUMMARY DBM', 'V3.0.7', '#c05aff', 'UOM SUMMARY'], ['PCRL SUPERLOAD & RESEARCH', 'v7.0.7', '#3dff8a', 'SUPERLOAD'],
  ['BLENDED DRG AUDIT', 'v25.0.7', '#5aa8ff', 'BLENDED'], ['DBM PRODUCTIVITY TOOLS', 'V25.0.7', '#ff9a2e', 'DBM PRODUCTIVITY']
];
export async function tools() {
  let t = await kget('tools');
  if (!t) { t = SEED.map((x, i) => ({ id: 't' + (i + 1), name: x[0], ver: x[1], color: x[2], log: x[3], bk: x[4] || x[0].replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_Backup', url: '', key: '' })); await kset('tools', t); }
  /* Score Card Report: ek baar khud jud jaata hai (baad me delete karoge to wapas nahi aayega) */
  if (!t.some(x => /SCORE\s*CARD/i.test(String(x.log || '') + ' ' + String(x.name || ''))) && !(await kget('sc_seeded'))) {
    t.push({ id: 't' + (t.length + 1) + 'sc', name: 'SCORE CARD REPORT', ver: 'V50.0.7', color: '#ff9a2e', log: 'SCORE CARD', bk: 'Score_Card_Backup', url: 'https://optumblrscorecardreportv5007.vercel.app', key: '' });
    await kset('tools', t); await kset('sc_seeded', 1);
  }
  return t;
}
export async function opt() { return Object.assign({ evDays: 30, cut: '18:00', speed: 'normal' }, (await kget('opt')) || {}); }
/* normal projects: evDays. REPRICING: logs kept 15 years (5475 days) */
export async function trim(days) {
  const ids = (await tools()).filter(t => /REPRICING/i.test(String(t.log || '') + ' ' + String(t.name || ''))).map(t => t.id);
  await q("DELETE FROM cr_ev WHERE at < now() - ($1::int * interval '1 day') AND NOT (tool = ANY($2::text[]))", [Math.max(1, +days || 30), ids]);
  if (ids.length) await q("DELETE FROM cr_ev WHERE at < now() - interval '5475 days' AND tool = ANY($1::text[])", [ids]);
}

/* password (PBKDF2) */
const enc = new TextEncoder();
export async function hash(pw) {
  const k = await crypto.subtle.importKey('raw', enc.encode(String(pw)), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('CR777|' + OWNER), iterations: 60000, hash: 'SHA-256' }, k, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
export { OWNER };
export function send(res, r) { res.setHeader('Cache-Control', 'no-store'); res.status(200).json(r); }
export function body(req) { let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b || '{}'); } catch (e) { b = {}; } } return b || {}; }
