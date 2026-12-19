/* Control Room ka main server. Page isi se baat karta hai. */
import { init, q, kget, kset, kdel, tools, opt, trim, hash, OWNER, E, send, body } from './_lib.js';
import { hostedCall } from './_hosted.js';
import { isRep, repCall } from './_rep.js';
import { isOH, ohCall } from './_ophub.js';
import { trkCall } from './_trk.js';
import { isPP, ppCall } from './_ppqa.js';
import { isSC, scCall } from './_sc.js';
const rnd = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
const pubO = (O) => Object.assign({}, O, { neonKey: undefined, hasNeon: !!O.neonKey });
const pubT = (t) => Object.assign({}, t, { key: undefined, hasKey: !!t.key || !!t.hosted || isRep(t) || isOH(t) || isPP(t) || isSC(t) });
async function auth(p) {
  const t = p && p.t; if (!t) throw E('Please log in.', 401);
  const s = await kget('s:' + t); if (!s) throw E('Session ended. Please log in again.', 401);
  return s;
}
const day = (o) => { const d = new Date(Date.now() + 330 * 60000); return d.toISOString().slice(0, 10); }; /* IST date */

const A = {
  async ping() { return { ok: 1, ver: 'V7.7.7', first: !(await kget('owner')) }; },
  async login(p) {
    const msid = String(p.msid || '').trim().toLowerCase(), pw = String(p.pw || '');
    const f = (await kget('fail')) || 0; if (f >= 8) throw E('Too many wrong tries. Wait 5 minutes.');
    if (msid !== OWNER) { await kset('fail', f + 1, 300); await q("INSERT INTO cr_ev (tool, who, act, res) VALUES ('HUB',$1,'WRONG ID','Control Room')", [msid.slice(0, 60)]); throw E('This MSID has no access to Control Room.'); }
    const o = await kget('owner');
    if (!o) { if (pw.length < 6) throw E('First login: choose a password (min 6 characters).'); await kset('owner', { h: await hash(pw), at: new Date().toISOString() }); }
    else if ((await hash(pw)) !== o.h) { await kset('fail', f + 1, 300); await q("INSERT INTO cr_ev (tool, who, act, res, pw) VALUES ('HUB',$1,'WRONG PASSWORD','Control Room',$2)", [msid, pw ? pw.slice(0, 2) + '****' : '']); throw E('Wrong password.'); }
    await kdel('fail'); const t = rnd(24); await kset('s:' + t, { msid, at: Date.now() }, p.rem ? 30 * 86400 : 12 * 3600);
    await q("INSERT INTO cr_ev (tool, who, act, res) VALUES ('HUB',$1,'LOGIN','Control Room')", [msid]);
    return { t };
  },
  async logout(p) { if (p.t) await kdel('s:' + p.t); return {}; },
  async changePw(p) {
    await auth(p); const o = await kget('owner');
    if ((await hash(p.old || '')) !== o.h) throw E('Current password is wrong.');
    if (String(p.nw || '').length < 6) throw E('Use at least 6 characters.');
    await kset('owner', { h: await hash(p.nw), at: new Date().toISOString() }); return {};
  },
  async state(p) {
    const [, T, O] = await Promise.all([auth(p), tools(), opt()]);
    const since = Math.max(0, parseInt(p.since, 10) || 0);
    const ev = since
  ? await q(
      `SELECT id, at, tool, who, act, res, rows, pc, pw
       FROM cr_ev
       WHERE id > $1
       ORDER BY id ASC
       LIMIT 500`,
      [since]
    )
  : (
      await q(
        `SELECT id, at, tool, who, act, res, rows, pc, pw
         FROM cr_ev
         ORDER BY id DESC
         LIMIT 500`,
        []
      )
    ).reverse();
    const out = { tools: T.map(pubT), opt: pubO(O), ev, now: new Date().toISOString(), today: day() };
    if (!since || p.full) {
      const tz = "(at AT TIME ZONE 'Asia/Kolkata')";
      [out.today_by, out.hours, out.days] = await Promise.all([
        q(`SELECT tool, act, count(*)::int AS n, coalesce(sum(rows),0)::int AS r, count(DISTINCT who)::int AS u FROM cr_ev WHERE ${tz}::date = $1::date GROUP BY tool, act`, [day()]),
        q(`SELECT tool, extract(hour FROM ${tz})::int AS h, (extract(minute FROM ${tz})::int / 15) AS q, act, count(*)::int AS n, coalesce(sum(rows),0)::int AS r FROM cr_ev WHERE ${tz}::date = $1::date GROUP BY 1, 2, 3, 4`, [day()]),
        q(`SELECT tool, to_char(${tz}::date, 'YYYY-MM-DD') AS d, count(*)::int AS n, coalesce(sum(rows),0)::int AS r, sum(CASE WHEN act IN ('WRONG PASSWORD','WRONG ID','ID IN USE','LOGIN BLOCKED') THEN 1 ELSE 0 END)::int AS w FROM cr_ev WHERE at > now() - interval '62 days' GROUP BY 1, 2 ORDER BY 2`, [])]);
      const sz = await q('SELECT pg_database_size(current_database())::bigint AS b, (SELECT count(*) FROM cr_ev)::int AS n', []);
      out.db = { bytes: +sz[0].b, events: sz[0].n };
    }
    return out;
  },
  async saveTool(p) {
    await auth(p); const T = await tools(); const x = p.tool || {};
    const name = String(x.name || '').trim().toUpperCase().slice(0, 60); if (!name) throw E('Project name is needed.');
    let url = String(x.url || '').trim(); if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url; url = url.replace(/\/+$/, '');
    let t = T.find(y => y.id === x.id); if (!t) { t = { id: 't' + rnd(4) }; if (p.at != null && +p.at >= 0) T.splice(+p.at, 0, t); else T.push(t); }
    Object.assign(t, { name, ver: String(x.ver || '').trim().slice(0, 20), url, color: /^#[0-9a-f]{6}$/i.test(x.color || '') ? x.color : '#5aa8ff', log: String(x.log || name).trim().toUpperCase().slice(0, 40), bk: String(x.bk || name).replace(/[^A-Za-z0-9_\-]+/g, '_').slice(0, 60) || 'Backup', gh: String(x.gh || '').trim().slice(0, 300), note: String(x.note || '').slice(0, 300) });
    if (x.key !== undefined && x.key !== null && x.key !== '__keep__') t.key = String(x.key).trim();
    if (x.hosted !== undefined) t.hosted = !!x.hosted; /* hosted = tool has no server; its data lives here (api/_hosted.js) */
    await kset('tools', T); return { id: t.id };
  },
  async delTool(p) { await auth(p); const T = (await tools()).filter(t => t.id !== p.id); await kset('tools', T); return {}; },
  async moveTool(p) {
    await auth(p); const T = await tools(); const i = T.findIndex(t => t.id === p.id); const j = +p.to - 1;
    if (i < 0 || j < 0 || j >= T.length) throw E('Bad position'); const [t] = T.splice(i, 1); T.splice(j, 0, t); await kset('tools', T); return {};
  },
  async setOpt(p) {
    await auth(p); const O = await opt(); const x = p.opt || {};
    if (x.evDays) O.evDays = Math.max(1, Math.min(5475, +x.evDays)); if (/^\d{2}:\d{2}$/.test(x.cut || '')) O.cut = x.cut; if (x.speed) O.speed = String(x.speed).slice(0, 10);
    if (x.neonKey !== undefined && x.neonKey !== '__keep__') O.neonKey = String(x.neonKey).trim().slice(0, 200);
    if (x.neonOrg !== undefined) O.neonOrg = String(x.neonOrg).trim().slice(0, 80);
    if (['manual', 'vdesc', 'vasc', 'name', 'active'].includes(x.order)) O.order = x.order;
    if (x.nmap && typeof x.nmap === 'object') { O.nmap = Object.assign({}, O.nmap || {}); for (const k in x.nmap) { const v = String(x.nmap[k] || '').slice(0, 80); if (v) O.nmap[String(k).slice(0, 40)] = v; else delete O.nmap[k]; } }
    await kset('opt', O); return pubO(O);
  },
  /* resources: har project ka hub data (events, size, aaj, aakhri event) */
  async resTools(p) {
    await auth(p);
    const r = await q("SELECT tool, count(*)::int AS n, coalesce(sum(octet_length(coalesce(res,'')) + octet_length(coalesce(who,'')) + octet_length(coalesce(act,'')) + octet_length(coalesce(pc,'')) + 48), 0)::bigint AS b, max(at) AS last, (count(*) FILTER (WHERE (at AT TIME ZONE 'Asia/Kolkata')::date = $1::date))::int AS today, coalesce(sum(rows), 0)::bigint AS rows FROM cr_ev GROUP BY tool", [day()]);
    return r.map(x => ({ tool: x.tool, n: +x.n, b: +x.b, last: x.last, today: +x.today, rows: +x.rows }));
  },
  /* last activity of every project (any date) - for idle lanes */
  async lastEv(p) {
    await auth(p);
    return await q("SELECT id, at, tool, who, act, res, rows FROM (SELECT *, row_number() OVER (PARTITION BY tool ORDER BY id DESC) AS rn FROM cr_ev WHERE act NOT ILIKE 'BACKUP%') z WHERE rn <= 6 ORDER BY tool, id");
  },
  async events(p) {
    await auth(p); const f = /^\d{4}-\d{2}-\d{2}$/.test(p.from || '') ? p.from : day(), t = /^\d{4}-\d{2}-\d{2}$/.test(p.to || '') ? p.to : day();
    return await q("SELECT id, at, tool, who, act, res, rows, pc, pw FROM cr_ev WHERE (at AT TIME ZONE 'Asia/Kolkata')::date BETWEEN $1::date AND $2::date" + (p.tool ? ' AND tool = $3' : '') + ' ORDER BY id DESC LIMIT 50000', p.tool ? [f, t, p.tool] : [f, t]);
  },
  /* NOTES: permanent notepad (server pe, kisi bhi PC se) */
  async notes(p) { await auth(p); return (await kget('notes')) || []; },
  async saveNote(p) {
    await auth(p); const N = (await kget('notes')) || []; const x = p.note || {};
    const html = String(x.html || '').slice(0, 300000); const title = String(x.title || '').trim().slice(0, 120) || 'Untitled';
    let n = N.find(y => y.id === x.id); if (!n) { n = { id: 'n' + rnd(5), created: new Date().toISOString() }; N.unshift(n); }
    Object.assign(n, { title, project: String(x.project || '').slice(0, 40), html, pin: !!x.pin, updated: new Date().toISOString() });
    if (JSON.stringify(N).length > 4000000) throw E('Notes are full (4 MB). Delete some old notes.');
    await kset('notes', N); return { id: n.id, updated: n.updated };
  },
  async delNote(p) { await auth(p); const N = ((await kget('notes')) || []).filter(n => n.id !== p.id); await kset('notes', N); return {}; },
  /* Neon ke saare projects ka storage / compute (Neon API key se, HUB SETTINGS me daalo) */
  async neon(p) {
    await auth(p); const O = await opt(); if (!O.neonKey) return { off: 1 };
    const u = 'https://console.neon.tech/api/v2/projects?limit=400' + (O.neonOrg ? '&org_id=' + encodeURIComponent(O.neonOrg) : '');
    let j; try { const r = await fetch(u, { headers: { Authorization: 'Bearer ' + O.neonKey, Accept: 'application/json' }, signal: AbortSignal.timeout(15000) }); j = await r.json(); if (!r.ok) throw new Error(j.message || ('HTTP ' + r.status)); }
    catch (e) { throw E('Neon: ' + (e.message || 'error')); }
    /* list me kai fields khaali aate hain (Vercel wale org me) — isliye har project ki detail + branches se asli size / compute */
    const H = { Authorization: 'Bearer ' + O.neonKey, Accept: 'application/json' };
    const get = async (u) => { try { const r = await fetch('https://console.neon.tech/api/v2' + u, { headers: H, signal: AbortSignal.timeout(12000) }); return r.ok ? await r.json() : null; } catch (e) { return null; } };
    const P = await Promise.all((j.projects || []).map(async x => {
      const [d, b] = await Promise.all([get('/projects/' + x.id), get('/projects/' + x.id + '/branches')]); const p = (d && d.project) || x;
      const br = (b && b.branches) || []; const logical = br.reduce((a, y) => a + (+y.logical_size || 0), 0);
      return { id: x.id, name: x.name, region: x.region_id, storage: +p.synthetic_storage_size || +x.synthetic_storage_size || logical || 0, logical, branches: br.length,
        active: +p.active_time_seconds || +p.active_time || +x.active_time || 0, cpu: +p.compute_time_seconds || +p.cpu_used_sec || +x.cpu_used_sec || 0,
        egress: +p.data_transfer_bytes || 0, reset: p.quota_reset_at || x.quota_reset_at || null, created: x.created_at };
    }));
    return { at: new Date().toISOString(), projects: P };
  },
  /* PKT SERVER backup kept in the Control Room (questions + monthly PKT sets, 2 years) */
  async pktPut(p) { await auth(p); const id = String(p.id || '').replace(/[^\w-]/g, ''), k = String(p.k || '').replace(/[^\w:.-]/g, ''); if (!id || !k) throw E('Bad key'); await kset('pkt:' + id + ':' + k, p.v == null ? null : p.v); return {}; },
  async pktGet(p) { await auth(p); const id = String(p.id || '').replace(/[^\w-]/g, ''); return await kget('pkt:' + id + ':' + String(p.k || '')); },
  async pktKeys(p) { await auth(p); const id = String(p.id || '').replace(/[^\w-]/g, ''); const r = await q("SELECT k, length(v) AS n FROM cr_kv WHERE k LIKE $1 ORDER BY k", ['pkt:' + id + ':%']); return r.map(x => ({ k: x.k.slice(('pkt:' + id + ':').length), n: +x.n })); },
  async pktDel(p) { await auth(p); const id = String(p.id || '').replace(/[^\w-]/g, ''); const ks = (p.ks || []).map(k => 'pkt:' + id + ':' + String(k)); if (ks.length) await q('DELETE FROM cr_kv WHERE k = ANY($1)', [ks]); return { n: ks.length }; },
  /* TRACKER (tracker/ page): same login as Control Room, data in trk_* tables */
  async trk(p) { const s = await auth(p); return await trkCall(String(p.x || ''), p.p || {}, s.msid, p.x === 'hub' ? await tools() : null); },
  /* kisi bhi tool ko control karna: Control Room server -> tool ka /api/x (CONTROL_KEY ke saath) */
  async call(p) {
    await auth(p); const t = (await tools()).find(x => x.id === p.id); if (!t) throw E('Project not found.');
    const st = Date.now(); let j;
    if (isRep(t)) return { r: await repCall(t, p.a, p.p || {}), ms: Date.now() - st }; /* REPRICING: users + logs live in Control Room */
    if (isOH(t)) return { r: await ohCall(t, p.a, p.p || {}), ms: Date.now() - st }; /* OPERATIONAL HUB: everything lives in Control Room */
    if (isPP(t)) return { r: await ppCall(t, p.a, p.p || {}), ms: Date.now() - st }; /* PROVIDER PICK QA: everything lives in Control Room */
    if (isSC(t)) return { r: await scCall(t, p.a, p.p || {}), ms: Date.now() - st }; /* SCORE CARD: same Neon DB, controlled from Control Room */
    if (t.hosted) return { r: await hostedCall(t, p.a, p.p || {}), ms: Date.now() - st };
    if (!t.url || !t.key) throw E(t.name + ': link or control key not set. Open TOOLS & LINKS.');
    try {
      const r = await fetch(t.url + '/api/x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a: p.a, p: Object.assign({}, p.p || {}, { ck: t.key }) }), signal: AbortSignal.timeout(25000) });
      j = await r.json();
    } catch (e) { throw E(t.name + ' not reachable: ' + (e.message || 'error')); }
    if (!j.ok) throw E(t.name + ': ' + (j.err || 'error'));
    return { r: j.r, ms: Date.now() - st };
  }
};
export default async function handler(req, res) {
  try {
    await init();
    if (req.method !== 'POST') return send(res, { ok: 1, r: { ok: 1 } });
    const b = body(req);
    if (!Object.prototype.hasOwnProperty.call(A, b.a)) throw E('Unknown action');
    send(res, { ok: 1, r: await A[b.a](b.p || {}) });
  } catch (e) { send(res, { ok: 0, err: e.message || 'Error', code: e.code || 400 }); }
}
