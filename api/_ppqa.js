/* OPTUM · Alpha NextGen Eclipse · CONTROL ROOM V7.7.7
   PROVIDER PICK QA V11.0.7 — hosted in Control Room (Cloudflare D1) */
import { q, kget, kset, kdel, opt, hash, E } from './_lib.js';

export const isPP = (t) => /PROVIDER\s*PICK/i.test(String((t && t.log) || '') + ' ' + String((t && t.name) || ''));

const ADMIN_IDS = ['ARANJA14', '1328467', 'ARA'];
const APP_EXPIRY = '2050-12-31';
const PART = 500;

const PROC0 = [
  { k: 'Pend52', label: 'Pend52', ic: 'P5', dc: 'B', uc: 'C', cols: ['In House Date', 'Process Date', 'Name', 'FLN', 'TIN', 'MPIN', 'Prefix/Suffix', 'Health Plan', 'Phone Call', 'PTI', 'Release Code', 'Call id'] },
  { k: 'CPA', label: 'CPA', ic: 'CA', dc: 'A', uc: 'B', cols: ['Claim Date', 'User ID', 'Review', 'DIV', 'AUDIT', 'UFE', 'Mpin', 'PTI', 'Transferred, or Not', 'If Transferred, Transfer Message used:'] },
  { k: 'CPQ', label: 'CPQ', ic: 'CQ', dc: 'C', uc: 'G', cols: ['Priority', 'In House', 'In Status', 'Status', 'Div', 'Office', 'OPID', 'Updated', 'Area', 'Role', 'Type', 'Claim Type', 'Source', 'Source File', 'Product', 'Sequence', 'Claim File ID', 'Claim ID', 'MPIN', 'Type 12', 'Prefix', 'TIN', 'Suffix', 'Group Name', 'Last Name', 'First Name', 'Middle Name', 'Bill Street', 'Bill Street 2', 'Bill City', 'Bill State', 'Bill Zip', 'Bill Zip+4', 'POS Street', 'POS Street 2', 'POS City', 'POS State', 'POS Zip', 'POS Zip+4', 'Claim Dollar', 'Error Desc', 'Release Code'] },
  { k: 'Repricing', label: 'Repricing', ic: 'RP', dc: 'B', uc: 'C', cols: ['In House', 'In Status', 'OPID', 'Claim File ID / FLN', 'MPIN', 'Prefix', 'TIN', 'Suffix', 'Group Name', 'Last Name', 'First Name', 'Release Code'] },
  { k: 'Outreach', label: 'Outreach', ic: 'OR', dc: 'A', uc: 'B', cols: ['Date', 'Name', 'CSTASK Number', 'Department', 'TIN', 'Phone Number', 'Provider Name/Group', 'Call Attempts', 'Call Attempt Status', 'Close Status', 'Comments', 'Call Categories'] },
  { k: 'XC_DBM_ADJ', label: 'XC / DBM ADJ', ic: 'XD', dc: 'A', uc: 'C', cols: ['DATE', 'STATE', 'DLA', 'CLAIM ID', 'PID', 'Request Submitted', 'Comments', 'DEMO', 'FIELDS'] },
  { k: 'Other', label: 'Other', ic: 'OT', dc: '', uc: '', dh: '', uh: '', cols: [], dyn: true },
].map((p) => Object.assign({}, p, { status: 'live', roles: { mgr: 1, sme: 1, entry: 1, employee: 1 } }));

const ROSTER = [
  ['AP21', 'PAS', 'LHTU05CG5321MJ9'], ['ATONY', 'ATO', 'LHTU05CG5331DN2'], ['RRUME', 'RRU', 'LHTU05CG5331DPF'],
  ['SHARIVA2', 'SHA', 'LHTU05CG5243YCC'], ['SNAGAPP1', '4TV', 'LHTU05CG2322FC8'], ['SE31', 'X4M', 'LHTU05CG230322X'],
  ['KUDAYKU', 'KUD', 'LHTU05CG5321MK6'], ['KSB1', 'KSB', 'LHTU05CG4244J31'], ['HV5', 'X3K', 'LHTU05CG6264WJZ'],
  ['AHP', 'AHP', 'LHTU05CG5321MKJ'], ['RSIDDARA', 'AS6', 'LHTU05CG2122SJB'], ['SHS6', 'SHS', 'LHTU05CG230322S'],
  ['PTO20', 'PTO', 'LHTU05CG5331DPT'], ['PS119', 'PSO', 'LHTU05CG4244J5K'], ['NV25', 'NVA', 'LHTU05CG5331DK5'],
  ['NPONGENE', 'WJC', 'LHTU05CG5331DPZ'], ['SKAMBL19', 'HK5', 'LHTU05CG2122T52'], ['BSANABAM', 'ZIO', 'LHTU05CG2122TCV'],
  ['NSUBRA10', 'NS5', 'LHTU05CG2122WHK'], ['MR53', 'KXN', 'LHTU05CG5331DPG'], ['JBOMMASA', 'JAB', 'LHTU05CG2122T58'],
];
export const ROLES = [['admin', 'Admin'], ['mgr', 'Manager'], ['sme', 'SME'], ['entry', 'Data Entry'], ['employee', 'Employee']];
const ROLE3 = ['mgr', 'sme', 'entry', 'employee'];
export const FEAT = [
  ['dump', 'Dump / paste / upload data', 'Dump', 'Actions', [1, 1, 1, 1]],
  ['replace', 'Replace a date that is already saved', 'Replace', 'Actions', [1, 1, 0, 0]],
  ['msave', 'Master Save (tick processes to save)', 'M.Save', 'Actions', [1, 1, 0, 0]],
  ['mclear', 'Master Clear (tick screens to clear)', 'M.Clear', 'Actions', [1, 1, 1, 1]],
  ['recall', 'Recall cleared screens', 'Recall', 'Actions', [1, 1, 1, 1]],
  ['dates', 'Saved dates window (all processes)', 'Dates', 'Actions', [1, 1, 1, 1]],
  ['final', 'Download all assign claims (all processes, one Excel)', 'Assign XL', 'Actions', [1, 1, 0, 0]],
  ['dayxl', 'Download all open claims (open date, all processes, one Excel)', 'Open XL', 'Actions', [1, 1, 0, 0]],
  ['delrow', 'Remove a saved row (✕)', 'Row ✕', 'Actions', [1, 1, 0, 0]],
  ['deldate', 'Delete a saved date / saved pick', 'Del date', 'Actions', [1, 1, 0, 0]],
  ['pick', 'Run QA pick (% per date / per user)', 'Pick', 'Actions', [1, 1, 1, 0]],
  ['pickcnt', 'Fixed claims mode (e.g. 50 claims to each user)', 'Fixed #', 'Actions', [1, 1, 1, 0]],
  ['savepick', 'Save / lock a QA pick', 'Save pick', 'Actions', [1, 1, 1, 0]],
  ['export', 'Excel export', 'Excel', 'Actions', [1, 1, 1, 1]],
  ['copy', 'Copy pick result', 'Copy', 'Actions', [1, 1, 1, 1]],
  ['history', 'Pick history', 'History', 'Actions', [1, 1, 1, 0]],
  ['refresh', 'Refresh from the server', 'Refresh', 'Actions', [1, 1, 1, 1]],
  ['otherset', 'Change Other process date / user column', 'Other set', 'Actions', [1, 1, 0, 0]],
  ['rail', 'Process buttons', 'Procs', 'Screen', [1, 1, 1, 1]],
  ['kpis', 'Summary strip', 'Strip', 'Screen', [1, 1, 1, 1]],
  ['lights', 'Column lights (red / green)', 'Lights', 'Screen', [1, 1, 1, 1]],
  ['filters', 'Heading dropdown filters + search', 'Filters', 'Screen', [1, 1, 1, 1]],
  ['range', 'Date range bar', 'Dates', 'Screen', [1, 1, 1, 1]],
  ['notice', 'Loudspeaker strip', 'Notice', 'Screen', [1, 1, 1, 1]],
  ['theme', 'Light / dark button', 'Theme', 'Screen', [1, 1, 1, 1]],
  ['help', 'Help button', 'Help', 'Screen', [1, 1, 1, 1]],
];
const FK = FEAT.map((f) => f[0]);
const DEFPERM = () => Object.fromEntries(ROLE3.map((r, i) => [r, Object.fromEntries(FEAT.map((f) => [f[0], f[4][i]]))]));
const DEFSCOPE = () => ({ mgr: 'all', sme: 'all', entry: 'all', employee: 'own' });
const clone = (o) => JSON.parse(JSON.stringify(o));

const S = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const idN = (v) => String(v || '').trim().toUpperCase().replace(/\s+/g, '');
const sameId = (a, b) => {
  a = idN(a);
  b = idN(b);
  if (!a || !b) return false;
  if (a === b) return true;
  return /^\d+$/.test(a) && /^\d+$/.test(b) && a.replace(/^0+/, '') === b.replace(/^0+/, '');
};
const isAdminId = (v) => ADMIN_IDS.some((a) => sameId(a, v));
const norm = (s) => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, '');
const colI = (L) => {
  L = String(L || '').toUpperCase().replace(/[^A-Z]/g, '');
  let n = 0;
  for (const ch of L) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};
const sigOf = (v) => v.map((x) => String(x == null ? '' : x).trim()).join('\u0001');
const rnd = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, '0')).join('');
const istDay = (ms) => new Date((ms || Date.now()) + 330 * 6e4).toISOString().slice(0, 10);
const okDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
const okProc = (k) => /^[\w.\- ]{1,40}$/.test(String(k || ''));

/* ---------- storage (D1 compatible) ---------- */
let tbl = null;
async function tables() {
  if (!tbl)
    tbl = (async () => {
      await q(
        'CREATE TABLE IF NOT EXISTS pp_day (tool TEXT NOT NULL, p TEXT NOT NULL, d TEXT NOT NULL, cols TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, ver TEXT NOT NULL, at INTEGER NOT NULL, by TEXT, PRIMARY KEY (tool, p, d))'
      );
      await q(
        'CREATE TABLE IF NOT EXISTS pp_chunk (tool TEXT NOT NULL, p TEXT NOT NULL, d TEXT NOT NULL, ver TEXT NOT NULL, i INTEGER NOT NULL, rows TEXT NOT NULL, PRIMARY KEY (tool, p, d, ver, i))'
      );
      await q(
        'CREATE TABLE IF NOT EXISTS pp_stage (tk TEXT NOT NULL, i INTEGER NOT NULL, rows TEXT NOT NULL, dk TEXT, at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (tk, i))'
      );
      await q(
        'CREATE TABLE IF NOT EXISTS pp_pick (tool TEXT NOT NULL, p TEXT NOT NULL, id TEXT NOT NULL, at INTEGER NOT NULL, by TEXT, n INTEGER NOT NULL DEFAULT 0, o TEXT NOT NULL, PRIMARY KEY (tool, p, id))'
      );
    })().catch((e) => {
      tbl = null;
      throw e;
    });
  return tbl;
}

function fixCfg(c) {
  c = c || {};
  c.users = Array.isArray(c.users) ? c.users : [];
  c.users.forEach((u) => {
    if (u.role === 'manager') u.role = 'sme';
    if (!ROLES.some((r) => r[0] === u.role)) u.role = 'employee';
  });
  c.perms = c.perms || {};
  const dp = DEFPERM();
  ROLE3.forEach((r) => {
    c.perms[r] = Object.assign({}, dp[r], c.perms[r] || {});
  });
  c.scope = Object.assign(DEFSCOPE(), c.scope || {});
  c.fon = c.fon || {};
  if (!Array.isArray(c.procs) || !c.procs.length) c.procs = clone(PROC0);
  if (!c.procs.some((p) => p.dyn)) c.procs.push(clone(PROC0.find((p) => p.dyn)));
  c.procs.forEach((p) => {
    const d = PROC0.find((x) => x.k === p.k) || {};
    p.roles = Object.assign({ mgr: 1, sme: 1, entry: 1, employee: 1 }, p.roles || {});
    p.label = p.label || d.label || p.k;
    p.status = p.status || 'live';
    if (d.dyn || p.dyn) {
      p.dyn = true;
      p.cols = Array.isArray(p.cols) ? p.cols : [];
      p.dh = p.dh || '';
      p.uh = p.uh || '';
    } else {
      p.cols = Array.isArray(p.cols) && p.cols.length ? p.cols : d.cols || [];
      p.dc = p.dc || d.dc || 'A';
      p.uc = p.uc || d.uc || 'B';
    }
    p.ic = p.ic || d.ic || String(p.k).slice(0, 2).toUpperCase();
  });
  c.pcts = Array.isArray(c.pcts) && c.pcts.length ? c.pcts : Array.of(5);
  if (c.minOne === undefined) c.minOne = true;
  if (c.cntOn === undefined) c.cntOn = true;
  if (c.cntFill === undefined) c.cntFill = true;
  if (!c.cntDef) c.cntDef = 50;
  if (c.pickDays == null) c.pickDays = 1;
  if (c.idleMin == null) c.idleMin = 0;
  if (c.askEvery === undefined) c.askEvery = false;
  if (c.wm === undefined) c.wm = true;
  if (!Array.isArray(c.noLocal)) c.noLocal = ['entry', 'employee'];
  if (!c.maxTry) c.maxTry = 5;
  if (!Array.isArray(c.alertMails)) c.alertMails = ['akshay.ranjan@uhc.com', '', ''];
  while (c.alertMails.length < 3) c.alertMails.push('');
  if (c.helpPop === undefined) c.helpPop = true;
  c.notice = Object.assign({ on: false, text: '', type: 'info', speed: 25 }, c.notice || {});
  if (c.login === undefined) c.login = true;
  c.maint = c.maint || 'Provider Pick QA is under maintenance. Please try again later.';
  c.exp = okDate(c.exp) ? c.exp : APP_EXPIRY;
  if (!c.seeded) {
    ROSTER.forEach(([m, code, mc]) => {
      if (!c.users.some((u) => u.pc === m)) c.users.push({ pc: m, role: 'employee', name: '', team: '', code, mc });
    });
    c.seeded = 1;
  }
  return c;
}
export async function cget(t) {
  return fixCfg(await kget('pp:' + t.id));
}
const cput = (t, c) => kset('pp:' + t.id, c);
async function ev(t, who, act, res, rows, pc) {
  await q('INSERT INTO cr_ev (tool, who, act, res, rows, pc, pw) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
    t.id,
    S(who, 80).toLowerCase(),
    S(act, 40).toUpperCase(),
    S(res, 300),
    Math.max(0, rows | 0),
    S(pc, 60),
    '',
  ]);
}

/* ---------- rights ---------- */
const userBy = (c, v) => c.users.find((u) => sameId(u.pc, v)) || c.users.find((u) => u.code && sameId(u.code, v)) || null;
function can(c, me, f) {
  if (c.fon[f] === false) return false;
  if (me.admin) return true;
  const u = me.u;
  if (u && u.ov && u.ov[f] != null) return !!u.ov[f];
  return !!((c.perms[u.role] || {})[f]);
}
const scopeOf = (c, me) => (me.admin ? 'all' : me.u.scope || c.scope[me.u.role] || 'all');
function procVisible(c, me, p) {
  if (me.admin) return true;
  if (p.status === 'hidden') return false;
  if (Array.isArray(me.u.procs)) return me.u.procs.includes(p.k);
  return (p.roles || {})[me.u.role] !== 0;
}
const accOf = (c, me) => Object.fromEntries(FK.map((f) => [f, can(c, me, f)]));
const procOf = (c, k) => c.procs.find((p) => p.k === k);
function needProc(c, me, k) {
  const p = procOf(c, k);
  if (!p || !procVisible(c, me, p)) throw E('This process is not open for your login.');
  return p;
}
function need(c, me, f, msg) {
  if (!can(c, me, f)) throw E(msg || 'This is not allowed for your login.');
}
function ownFilter(c, me, p, cols) {
  if (scopeOf(c, me) !== 'own') return null;
  const head = p.dyn ? p.uh : p.cols[colI(p.uc)];
  const ui = head ? cols.findIndex((x) => norm(x) === norm(head)) : -1;
  const keys = [me.u.name, me.u.code, me.u.pc].filter(Boolean).map(norm).filter(Boolean);
  return (v) => {
    if (ui < 0) return false;
    const u = norm(v[ui]);
    if (!u) return false;
    return keys.some((k) => u === k || (u.includes(k) && k.length >= 4));
  };
}

/* ---------- saved dates (rows in parts, D1 compatible) ---------- */
async function dayMeta(t, p, d) {
  const r = await q('SELECT cols, n, CAST(ver AS TEXT) AS ver, at, by FROM pp_day WHERE tool = $1 AND p = $2 AND d = $3', [t.id, p, d]);
  return r.at(0) || null;
}
async function dayRows(t, p, d, ver) {
  const r = await q('SELECT rows FROM pp_chunk WHERE tool = $1 AND p = $2 AND d = $3 AND ver = $4 ORDER BY i', [
    t.id,
    p,
    d,
    String(ver),
  ]);
  const out = new Array();
  r.forEach((x) => {
    const a = typeof x.rows === 'string' ? JSON.parse(x.rows) : x.rows;
    out.push(...a);
  });
  return out;
}
const asArr = (x) => (typeof x === 'string' ? JSON.parse(x) : x);
const remap = (rows, from, to) => {
  if (JSON.stringify(from) === JSON.stringify(to)) return rows;
  const mp = to.map((c) => from.findIndex((x) => norm(x) === norm(c)));
  return rows.map((v) => mp.map((j) => (j < 0 ? '' : v[j] == null ? '' : v[j])));
};
const cleanRow = (v, n) => {
  const a = (Array.isArray(v) ? v : new Array()).slice(0, n).map((x) => String(x == null ? '' : x).slice(0, 4000));
  while (a.length < n) a.push('');
  return a;
};
async function stagePut(tk, i, rows, dk) {
  if (!/^[a-f0-9]{24}$/.test(String(tk))) throw E('Bad upload key');
  if (!Array.isArray(rows) || rows.length > 5000) throw E('Too many rows in one part');
  await q(
    'INSERT INTO pp_stage (tk, i, rows, dk, at) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (tk, i) DO UPDATE SET rows = EXCLUDED.rows, dk = EXCLUDED.dk, at = EXCLUDED.at',
    [tk, i | 0, JSON.stringify(rows), JSON.stringify(Array.isArray(dk) ? dk : new Array()), Date.now()]
  );
}
async function commitDay(t, who, x) {
  const p = x.p,
    d = x.d,
    mode = x.mode,
    cols = (Array.isArray(x.cols) ? x.cols : new Array()).map((c) => S(c, 200)).slice(0, 300);
  if (!cols.length) throw E('No headings');
  const st = await q('SELECT i, rows, dk FROM pp_stage WHERE tk = $1 ORDER BY i', [x.tk]);
  if (st.length !== (x.parts | 0)) throw E('Upload was not complete. Please save again.');
  const inc = new Array(),
    dk = new Array();
  st.forEach((s) => {
    const r = asArr(s.rows),
      k = asArr(s.dk) || new Array();
    r.forEach((v, j) => {
      inc.push(cleanRow(v, cols.length));
      dk.push(!!k[j]);
    });
  });
  let res = null;
  for (let tries = 0; tries < 5 && !res; tries++) {
    const cur = await dayMeta(t, p, d);
    let old = cur ? remap(await dayRows(t, p, d, cur.ver), asArr(cur.cols), cols) : new Array();
    let out,
      added = 0,
      removed = 0;
    if (mode === 'del') {
      const gone = new Set(inc.map(sigOf));
      out = old.filter((v) => !gone.has(sigOf(v)));
      removed = old.length - out.length;
    } else {
      out = mode === 'over' ? new Array() : old.slice();
      const sg = new Set(out.map(sigOf));
      inc.forEach((v, j) => {
        const s = sigOf(v);
        if (!sg.has(s) || dk[j]) {
          out.push(v);
          sg.add(s);
          added++;
        }
      });
    }
    const ver = String(Date.now() * 1000 + Math.floor(Math.random() * 1000)),
      at = Date.now();
    if (!out.length) {
      if (cur) {
        const g = await q('DELETE FROM pp_day WHERE tool = $1 AND p = $2 AND d = $3 AND ver = $4 RETURNING 1', [
          t.id,
          p,
          d,
          String(cur.ver),
        ]);
        if (!g.length) continue;
        await q('DELETE FROM pp_chunk WHERE tool = $1 AND p = $2 AND d = $3', [t.id, p, d]);
      }
      res = { added, removed, n: 0, ver: '', gone: 1 };
      break;
    }
    for (let i = 0; i * PART < out.length; i++)
      await q('INSERT INTO pp_chunk (tool, p, d, ver, i, rows) VALUES ($1,$2,$3,$4,$5,$6)', [
        t.id,
        p,
        d,
        ver,
        i,
        JSON.stringify(out.slice(i * PART, (i + 1) * PART)),
      ]);
    let ok;
    if (cur)
      ok = await q(
        'UPDATE pp_day SET cols = $4, n = $5, ver = $6, at = $7, by = $8 WHERE tool = $1 AND p = $2 AND d = $3 AND ver = $9 RETURNING 1',
        [t.id, p, d, JSON.stringify(cols), out.length, ver, at, who, String(cur.ver)]
      );
    else
      ok = await q(
        'INSERT INTO pp_day (tool, p, d, cols, n, ver, at, by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (tool, p, d) DO NOTHING RETURNING 1',
        [t.id, p, d, JSON.stringify(cols), out.length, ver, at, who]
      );
    if (!ok.length) {
      await q('DELETE FROM pp_chunk WHERE tool = $1 AND p = $2 AND d = $3 AND ver = $4', [t.id, p, d, ver]);
      continue;
    }
    await q('DELETE FROM pp_chunk WHERE tool = $1 AND p = $2 AND d = $3 AND ver <> $4', [t.id, p, d, ver]);
    res = { added, removed, n: out.length, ver, at, by: who };
  }
  await q('DELETE FROM pp_stage WHERE tk = $1 OR at < $2', [x.tk, Date.now() - 86400000]);
  if (!res) throw E('This date is busy (many saves at once). Please save again.');
  return res;
}
async function dayDel(t, p, d) {
  await q('DELETE FROM pp_day WHERE tool = $1 AND p = $2 AND d = $3', [t.id, p, d]);
  await q('DELETE FROM pp_chunk WHERE tool = $1 AND p = $2 AND d = $3', [t.id, p, d]);
}
async function dayGet(t, p, d, i, filt) {
  const m = await dayMeta(t, p, d);
  if (!m) return { none: 1 };
  const parts = Math.max(1, Math.ceil(m.n / PART));
  i = Math.max(0, Math.min(parts - 1, i | 0));
  const r = await q('SELECT rows FROM pp_chunk WHERE tool = $1 AND p = $2 AND d = $3 AND ver = $4 AND i = $5', [
    t.id,
    p,
    d,
    String(m.ver),
    i,
  ]);
  let rows = r.length ? asArr(r.at(0).rows) : new Array();
  if (filt) rows = rows.filter(filt);
  return { cols: asArr(m.cols), n: m.n, ver: m.ver, at: +m.at, by: m.by, parts, i, rows };
}
const idxOf = async (t, ks) => {
  if (!ks || !ks.length) return new Array();
  const ph = ks.map((_, idx) => '$' + (idx + 2)).join(',');
  const r = await q('SELECT p, d, n, CAST(ver AS TEXT) AS ver, at, by FROM pp_day WHERE tool = $1 AND p IN (' + ph + ') ORDER BY p, d DESC', [t.id, ...ks]);
  return r.map((x) => ({ p: x.p, d: x.d, n: x.n, ver: x.ver, at: +x.at, by: x.by }));
};

/* ---------- saved picks ---------- */
async function cleanPicks(t, c, all) {
  const days = c.pickDays == null ? 1 : +c.pickDays;
  if (!days && !all) return 0;
  const k = new Date(istDay() + 'T12:00:00Z');
  k.setUTCDate(k.getUTCDate() - Math.max(0, days - 1));
  const keepFrom = k.toISOString().slice(0, 10);
  const cut = Date.parse(keepFrom + 'T00:00:00+05:30');
  const r = all
    ? await q('DELETE FROM pp_pick WHERE tool = $1 RETURNING 1', [t.id])
    : await q('DELETE FROM pp_pick WHERE tool = $1 AND at < $2 RETURNING 1', [t.id, cut]);
  return r.length;
}
/* ---------- sessions ---------- */
const PP_LOCK_SEC = 30 * 60;

async function sess(t, c, tok) {
  const s = tok ? await kget('pps:' + tok) : null;
  if (!s || s.tool !== t.id) throw E('Please sign in again.', 401);
  if (s.admin) return { admin: true, m: 'ARANJA14', u: { pc: 'ARANJA14', role: 'admin', name: 'Akshay Ranjan' } };
  const u = userBy(c, s.m);
  if (!u) {
    await kdel('pps:' + tok);
    throw E('Your ID is not registered any more. Please contact Administration.', 401);
  }
  if (u.until && u.until < istDay()) {
    await kdel('pps:' + tok);
    throw E('Access expired on ' + u.until + '. Please contact Administration.', 401);
  }
  if (!c.login) {
    await kdel('pps:' + tok);
    throw E(c.maint, 401);
  }
  if (c.exp < istDay()) {
    await kdel('pps:' + tok);
    throw E('Provider Pick QA access has ended. Please contact Administration.', 401);
  }
  const ak = 'ppa:' + t.id + ':' + u.pc;
  const a = await kget(ak);
  if (!a || a.did !== s.did) {
    await kdel('pps:' + tok);
    throw E(
      a
        ? 'This ID is now linked to another PC. Please contact Administration.'
        : 'Your login was reset by Admin. Sign in again with your ID.',
      401
    );
  }
  if (Date.now() - (a.last || a.at || 0) > 60000) {
    a.last = Date.now();
    await kset(ak, a, PP_LOCK_SEC);
  }
  return { admin: false, m: u.pc, u };
}
const meOut = (me) => ({
  pc: me.admin ? 'ARANJA14' : me.u.pc,
  role: me.admin ? 'admin' : me.u.role,
  name: me.u.name || '',
  team: me.u.team || '',
  code: me.u.code || '',
  admin: me.admin ? 1 : 0,
});
const pubNotice = (c) =>
  c.notice && c.notice.on && String(c.notice.text || '').trim()
    ? { on: true, text: c.notice.text, type: c.notice.type, speed: c.notice.speed }
    : { on: false };
const RULES = [
  'pcts',
  'minOne',
  'cntOn',
  'cntDef',
  'cntFill',
  'pickDays',
  'idleMin',
  'askEvery',
  'wm',
  'noLocal',
  'maxTry',
  'alertMails',
  'helpPop',
  'exp',
];

export async function ppPub(t, a, p, ip) {
  await tables();
  const c = await cget(t);
  if (a === 'boot')
    return {
      name: t.name,
      notice: pubNotice(c),
      login: !!c.login,
      maint: c.login ? '' : c.maint,
      exp: c.exp,
      askEvery: !!c.askEvery,
      helpPop: c.helpPop !== false,
      alertMails: c.alertMails.filter((x) => /@/.test(x)),
      maxTry: +c.maxTry || 5,
    };

  if (a === 'login') {
    const id = idN(p.id),
      did = S(p.did, 80),
      pw = String(p.pw || '').slice(0, 100),
      dev = S(p.pc, 60);
    if (id.length < 2) throw E('Enter your MSID or Employee ID.');
    if (did.length < 8) throw E('This browser could not make its ID. Allow site storage and try again.');
    const fk = 'ppf:' + t.id + ':' + id;
    const f = (await kget(fk)) || 0;
    const max = Math.max(2, +c.maxTry || 5);
    if (f >= max) {
      await ev(t, id, 'LOGIN BLOCKED', 'paused 15 min after ' + max + ' wrong tries', 0, dev);
      throw E('PAUSED|Sign-in is paused for 15 minutes after ' + max + ' wrong tries.');
    }
    let tok, me;
    if (isAdminId(id)) {
      const dk = 'ppd:' + t.id + ':' + did,
        known = await kget(dk);
      if (!known) {
        if (!pw) throw E('PASSKEY|Admin passkey is needed the first time on this PC.');
        const o = await kget('owner');
        if (!o || (await hash(pw)) !== o.h) {
          await kset(fk, f + 1, 900);
          await ev(t, 'aranja14', 'WRONG PASSWORD', 'Admin passkey · ' + (max - f - 1) + ' tries left', 0, dev);
          throw E('PASSKEY|Passkey is wrong.' + (max - f - 1 <= 2 ? ' (' + (max - f - 1) + ' tries left)' : ''));
        }
        await kset(dk, { at: Date.now(), ip });
        await ev(t, 'aranja14', 'ADMIN PC', 'This PC is now trusted for Admin', 0, dev);
      }
      me = { admin: true, u: { pc: 'ARANJA14', role: 'admin', name: 'Akshay Ranjan' } };
      tok = rnd(24);
      await kset('pps:' + tok, { tool: t.id, admin: true, m: 'ARANJA14', did, at: Date.now() }, c.askEvery ? 12 * 3600 : 30 * 86400);
    } else {
      const u = userBy(c, id);
      if (!u) {
        await ev(t, id, 'WRONG ID', 'ID not registered', 0, dev);
        throw E('<b>Access Denied.</b> ID ' + id + ' is not registered. Please contact Administration.');
      }
      const deny = async (msg) => {
        await ev(t, u.pc, 'ACCESS DENIED', msg, 0, dev);
        throw E(msg);
      };
      if (!c.login) await deny(c.maint);
      if (c.exp < istDay()) await deny('Provider Pick QA access has ended. Please contact Administration.');
      if (u.until && u.until < istDay()) await deny('<b>Access expired</b> on ' + u.until + '. Please contact Administration.');
      const ak = 'ppa:' + t.id + ':' + u.pc,
        au = await kget(ak);
      const lastSeen = au ? au.last || au.at || 0 : 0;
      const expiredLock = au && Date.now() - lastSeen > PP_LOCK_SEC * 1000;
      if (!au || expiredLock) {
        await kset(
          ak,
          { did, at: Date.now(), last: Date.now(), mc: String(u.mc || '').toUpperCase(), dev },
          PP_LOCK_SEC
        );
        await ev(
          t,
          u.pc,
          'PC LINKED',
          (u.name || u.pc) + (expiredLock ? ' · previous PC lock expired' : ' · first sign-in on this PC'),
          0,
          dev
        );
      } else if (au.did !== did) {
        const leftMin = Math.ceil((PP_LOCK_SEC * 1000 - (Date.now() - lastSeen)) / 60000);
        await ev(t, u.pc, 'LOGIN BLOCKED', 'Sign in from a different PC (' + leftMin + 'm left)', 0, dev);
        throw E(
          '<b>This ID is linked to another PC.</b> Try again in ' + leftMin + ' min or ask Administration to reset the login.'
        );
      } else {
        au.last = Date.now();
        await kset(ak, au, PP_LOCK_SEC);
      }
      me = { admin: false, u };
      tok = rnd(24);
      await kset('pps:' + tok, { tool: t.id, admin: false, m: u.pc, did, at: Date.now() }, c.askEvery ? 12 * 3600 : 30 * 86400);
    }
    await kdel(fk);
    const roleMatch = ROLES.find((r) => r[0] === me.u.role);
    await ev(
      t,
      me.admin ? 'aranja14' : me.u.pc,
      'LOGIN',
      me.admin ? 'Admin' : (me.u.name || '') + ' · ' + (roleMatch ? roleMatch[1] : ''),
      0,
      dev
    );
    return { t: tok, me: meOut(me) };
  }

  if (a === 'out') {
    try {
      const me = await sess(t, c, p.t);
      if (!me.admin) await kdel('ppa:' + t.id + ':' + me.m);
      await ev(t, me.admin ? 'aranja14' : me.m, 'LOGOUT', '', 0, S(p.pc, 60));
    } catch (e) {}
    if (p.t) await kdel('pps:' + p.t);
    return {};
  }

  const me = await sess(t, c, p.t);
  const who = me.admin ? 'aranja14' : me.m;
  const vis = c.procs.filter((x) => procVisible(c, me, x));

  if (a === 'sync') {
    const R = Object.fromEntries(RULES.map((k) => [k, c[k]]));
    R.alertMails = c.alertMails.filter((x) => /@/.test(x));
    const out = {
      me: meOut(me),
      acc: accOf(c, me),
      scope: scopeOf(c, me),
      procs: vis,
      rules: R,
      notice: pubNotice(c),
      idx: await idxOf(
        t,
        vis.map((x) => x.k)
      ),
      at: Date.now(),
    };
    if (me.admin) {
      out.perms = c.perms;
      out.scopeDef = c.scope;
      out.fon = c.fon;
    }
    return out;
  }
  if (a === 'day') {
    const pr = needProc(c, me, S(p.p, 40));
    const d = S(p.d, 10);
    if (!okDate(d)) throw E('Bad date');
    const m = await dayMeta(t, pr.k, d);
    if (!m) return { none: 1 };
    return await dayGet(t, pr.k, d, p.i, ownFilter(c, me, pr, asArr(m.cols)));
  }
  if (a === 'put') {
    const pr = needProc(c, me, S(p.p, 40));
    if (!can(c, me, 'msave') && !can(c, me, 'delrow') && !can(c, me, 'replace'))
      throw E('Saving is not allowed for your login.');
    void pr;
    await stagePut(p.tk, p.i, p.rows, p.dk);
    return {};
  }
  if (a === 'commit') {
    const pr = needProc(c, me, S(p.p, 40));
    const d = S(p.d, 10);
    if (!okDate(d)) throw E('Bad date');
    const mode = ['add', 'over', 'del'].includes(p.mode) ? p.mode : 'add';
    if (mode === 'add') need(c, me, 'msave', 'Saving is not allowed for your login.');
    if (mode === 'over') {
      need(c, me, 'msave', 'Saving is not allowed for your login.');
      need(c, me, 'replace', 'Replacing a saved date is not allowed for your login.');
    }
    if (mode === 'del') need(c, me, 'delrow', 'Removing saved rows is not allowed for your login.');
    if (scopeOf(c, me) === 'own' && mode !== 'add')
      throw E('Your login sees only its own claims, so it cannot replace or delete saved dates.');
    const r = await commitDay(t, who, { p: pr.k, d, mode, cols: p.cols, tk: p.tk, parts: p.parts });
    await ev(
      t,
      who,
      mode === 'del' ? 'DEL ROW' : mode === 'over' ? 'REPLACE' : 'SAVE',
      pr.label + ' · ' + d + ' (' + r.n + ' rows)',
      r.n,
      S(p.pc, 60)
    );
    return r;
  }
  if (a === 'dayDel') {
    const pr = needProc(c, me, S(p.p, 40));
    const d = S(p.d, 10);
    if (!okDate(d)) throw E('Bad date');
    need(c, me, 'deldate', 'Deleting a saved date is not allowed for your login.');
    if (scopeOf(c, me) === 'own') throw E('Your login sees only its own claims, so it cannot delete saved dates.');
    await dayDel(t, pr.k, d);
    await ev(t, who, 'DELETE DATE', pr.label + ' · ' + d, 0, S(p.pc, 60));
    return {};
  }
  if (a === 'picks') {
    const pr = needProc(c, me, S(p.p, 40));
    need(c, me, 'history', 'Pick history is not allowed for your login.');
    await cleanPicks(t, c, false);
    const r = await q('SELECT id, at, by, n, o FROM pp_pick WHERE tool = $1 AND p = $2 ORDER BY at DESC LIMIT 500', [
      t.id,
      pr.k,
    ]);
    return r.map((x) => {
      let o = {};
      try {
        o = typeof x.o === 'string' ? JSON.parse(x.o) : x.o;
      } catch (e) {}
      return { id: x.id, at: +x.at, by: x.by, n: x.n, o };
    });
  }
  if (a === 'savePick') {
    const pr = needProc(c, me, S(p.p, 40));
    need(c, me, 'savepick', 'Saving picks is not allowed for your login.');
    const id = S(p.id, 60) || rnd(8),
      n = Math.max(0, p.n | 0),
      at = Date.now(),
      o = JSON.stringify(p.o || {});
    await q(
      'INSERT INTO pp_pick (tool, p, id, at, by, n, o) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (tool, p, id) DO UPDATE SET at = EXCLUDED.at, by = EXCLUDED.by, n = EXCLUDED.n, o = EXCLUDED.o',
      [t.id, pr.k, id, at, who, n, o]
    );
    await ev(t, who, 'SAVE PICK', pr.label + ' · ' + n + ' claims', n, S(p.pc, 60));
    return { id, at };
  }
  if (a === 'delPick') {
    const pr = needProc(c, me, S(p.p, 40));
    need(c, me, 'deldate', 'Deleting picks is not allowed for your login.');
    const r = await q('DELETE FROM pp_pick WHERE tool = $1 AND p = $2 AND id = $3 RETURNING n', [
      t.id,
      pr.k,
      S(p.id, 60),
    ]);
    await ev(
      t,
      who,
      'DELETE PICK',
      pr.label + ' · ' + (r.at(0) ? r.at(0).n : 0) + ' claims can be picked again',
      0,
      S(p.pc, 60)
    );
    return {};
  }
  if (a === 'otherSet') {
    const pr = needProc(c, me, S(p.p, 40));
    if (!pr.dyn) throw E('Only the Other process can change headings here.');
    need(c, me, 'otherset', 'Changing Other headings is not allowed for your login.');
    const cols = (Array.isArray(p.cols) ? p.cols : new Array())
      .map((x) => S(x, 200))
      .filter(Boolean)
      .slice(0, 300);
    const cp = c.procs.find((x) => x.k === pr.k);
    cp.cols = cols;
    cp.dh = S(p.dh, 200);
    cp.uh = S(p.uh, 200);
    await cput(t, c);
    return {};
  }
  if (a === 'log') {
    const act = S(p.act, 30).toUpperCase();
    if (!/^(CLEAR|EXCEL|FINAL XL|OPEN XL|COPY|RECALL|VIEW AS)$/.test(act)) throw E('Bad log');
    await ev(t, who, act, S(p.n, 250), +p.rows || 0, S(p.pc, 60));
    return {};
  }
  if (a === 'help') {
    await ev(t, S(p.id, 40) || who, 'HELP ASKED', S(p.why, 200), 0, S(p.pc, 60));
    return {};
  }
  throw E('Unknown action');
}
/* ================= Control Room panel ================= */
const SW = (c) => [
  { k: 'login', n: 'Login for users', type: 'on', v: !!c.login, note: 'OFF = maintenance, only Admin can sign in' },
  { k: 'maint', n: 'Maintenance message', type: 'text', v: c.maint },
  { k: 'exp', n: 'Tool works till', type: 'date', v: c.exp },
];
const CFG_KEYS = [
  'users',
  'perms',
  'scope',
  'fon',
  'procs',
  'pcts',
  'minOne',
  'cntOn',
  'cntDef',
  'cntFill',
  'pickDays',
  'idleMin',
  'askEvery',
  'wm',
  'noLocal',
  'maxTry',
  'alertMails',
  'helpPop',
  'notice',
  'exp',
  'login',
  'maint',
];

function cleanUsers(list) {
  const seen = new Set(),
    out = new Array();
  (Array.isArray(list) ? list : new Array()).forEach((x) => {
    const pc = idN(x.pc);
    if (pc.length < 2 || isAdminId(pc) || seen.has(pc)) return;
    seen.add(pc);
    const u = {
      pc,
      role: ROLES.some((r) => r[0] === x.role && r[0] !== 'admin') ? x.role : 'employee',
      name: S(x.name, 80),
      team: S(x.team, 60),
      code: S(x.code, 30),
      mc: S(x.mc, 40).toUpperCase(),
    };
    if (okDate(x.until)) u.until = x.until;
    if (['all', 'own'].includes(x.scope)) u.scope = x.scope;
    if (Array.isArray(x.procs)) u.procs = x.procs.map((k) => S(k, 40)).filter(Boolean);
    if (x.ov && typeof x.ov === 'object') {
      const o = {};
      FK.forEach((f) => {
        if (x.ov[f] != null) o[f] = x.ov[f] ? 1 : 0;
      });
      if (Object.keys(o).length) u.ov = o;
    }
    out.push(u);
  });
  return out;
}

function cleanProcs(list) {
  const out = new Array(),
    seen = new Set();
  (Array.isArray(list) ? list : new Array()).forEach((x) => {
    const k = S(x.k, 40);
    if (!okProc(k) || seen.has(k)) return;
    seen.add(k);
    const p = {
      k,
      label: S(x.label, 60) || k,
      ic: S(x.ic, 3) || k.slice(0, 2).toUpperCase(),
      status: ['live', 'soon', 'hidden'].includes(x.status) ? x.status : 'live',
      roles: {},
      cols: (Array.isArray(x.cols) ? x.cols : new Array()).map((c) => S(c, 200)).filter(Boolean).slice(0, 300),
    };
    ROLE3.forEach((r) => {
      p.roles[r] = (x.roles || {})[r] === 0 ? 0 : 1;
    });
    if (x.dyn) {
      p.dyn = true;
      p.dh = S(x.dh, 200);
      p.uh = S(x.uh, 200);
    } else {
      p.dc = S(x.dc, 3).toUpperCase().replace(/[^A-Z]/g, '') || 'A';
      p.uc = S(x.uc, 3).toUpperCase().replace(/[^A-Z]/g, '') || 'B';
    }
    out.push(p);
  });
  return out;
}

export async function ppCall(t, a, p) {
  await tables();
  const c = await cget(t);
  const O = await opt();
  switch (a) {
    case 'info':
      return {
        title: t.name,
        ver: { main: t.ver },
        hosted: 1,
        pp: 1,
        sheets: {},
        ann: { on: !!c.notice.on, text: c.notice.text },
        users: c.users.length,
        logDays: O.evDays,
        features: ['loudspeaker', 'logs'],
        noBackup: 1,
        sw: SW(c),
      };
    case 'setAnn':
      c.notice.on = !!p.on;
      c.notice.text = S(p.text, 2000);
      await cput(t, c);
      return {};
    case 'setOpts': {
      const x = p.sw || {};
      if ('login' in x) c.login = !!x.login;
      if ('maint' in x) c.maint = S(x.maint, 300) || c.maint;
      if ('exp' in x) {
        if (!okDate(x.exp)) throw E('Tool works till: choose a date');
        c.exp = x.exp;
      }
      await cput(t, c);
      return {};
    }
    case 'logs': {
      const days = Math.max(1, +(O.evDays || 30));
      const r = await q(
        'SELECT at, who, act, res FROM cr_ev WHERE tool = $1 AND at > $2 ORDER BY id DESC LIMIT 5000',
        [t.id, Date.now() - days * 86400000]
      );
      return r.map((x) => ({ at: x.at, u: x.who, a: x.act, d: x.res }));
    }
    case 'users':
      return c.users.map((u) => ({
        msid: u.pc,
        name: u.name,
        id: u.code,
        role: u.role,
        active: true,
        sheets: new Array(),
        pwSet: false,
        pc: u.mc,
      }));
    case 'cfgGet': {
      const [idx, pk, au, ad] = await Promise.all([
        q(
          'SELECT p, COUNT(*) AS dates, COALESCE(SUM(n), 0) AS rows, MAX(d) AS last, MIN(d) AS first FROM pp_day WHERE tool = $1 GROUP BY p',
          [t.id]
        ),
        q('SELECT p, COUNT(*) AS n, COALESCE(SUM(n), 0) AS c FROM pp_pick WHERE tool = $1 GROUP BY p', [t.id]),
        q('SELECT k, v FROM cr_kv WHERE k LIKE $1', ['ppa:' + t.id + ':%']),
        q('SELECT k, v FROM cr_kv WHERE k LIKE $1', ['ppd:' + t.id + ':%']),
      ]);
      const logins = au
        .map((x) => {
          let v = {};
          try {
            v = JSON.parse(x.v);
          } catch (e) {}
          return Object.assign({ m: x.k.slice(('ppa:' + t.id + ':').length) }, v);
        })
        .sort((x, y) => x.m.localeCompare(y.m));
      return { cfg: c, feat: FEAT, roles: ROLES, proc0: PROC0, idx, picks: pk, logins, adminPcs: ad.length };
    }
    case 'cfgSet': {
      const x = p.cfg || {};
      for (const k of CFG_KEYS) {
        if (!(k in x)) continue;
        const v = x[k];
        if (k === 'users') c.users = cleanUsers(v);
        else if (k === 'procs') {
          const pr = cleanProcs(v);
          if (!pr.length) throw E('Keep at least one process.');
          c.procs = pr;
        } else if (k === 'perms') {
          ROLE3.forEach((r) => {
            FK.forEach((f) => {
              if (v && v[r] && v[r][f] != null) c.perms[r][f] = v[r][f] ? 1 : 0;
            });
          });
        } else if (k === 'scope') {
          ROLE3.forEach((r) => {
            if (v && ['all', 'own'].includes(v[r])) c.scope[r] = v[r];
          });
        } else if (k === 'fon') {
          const o = {};
          FK.forEach((f) => {
            if (v && v[f] === false) o[f] = false;
          });
          c.fon = o;
        } else if (k === 'pcts') {
          const a2 = [...new Set((Array.isArray(v) ? v : new Array()).map(Number).filter((n) => n > 0 && n <= 100))].sort(
            (m, n) => m - n
          );
          c.pcts = a2.length ? a2 : Array.of(5);
        } else if (k === 'noLocal') c.noLocal = (Array.isArray(v) ? v : new Array()).filter((r) => ROLE3.includes(r));
        else if (k === 'alertMails') {
          c.alertMails = (Array.isArray(v) ? v : new Array()).slice(0, 3).map((m) => S(m, 120));
          while (c.alertMails.length < 3) c.alertMails.push('');
        } else if (k === 'notice')
          c.notice = {
            on: !!(v && v.on),
            text: S(v && v.text, 2000),
            type: v && v.type === 'urgent' ? 'urgent' : 'info',
            speed: Math.max(8, Math.min(90, +(v && v.speed) || 25)),
          };
        else if (k === 'exp') {
          if (okDate(v)) c.exp = v;
        } else if (k === 'maint') c.maint = S(v, 300) || c.maint;
        else if (['minOne', 'cntOn', 'cntFill', 'askEvery', 'wm', 'helpPop', 'login'].includes(k)) c[k] = !!v;
        else if (k === 'cntDef') c.cntDef = Math.max(1, Math.min(100000, Math.floor(+v || 50)));
        else if (k === 'pickDays') c.pickDays = Math.max(0, Math.min(365, Math.floor(+v || 0)));
        else if (k === 'idleMin') c.idleMin = Math.max(0, Math.min(600, Math.floor(+v || 0)));
        else if (k === 'maxTry') c.maxTry = Math.max(2, Math.min(20, Math.floor(+v || 5)));
      }
      await cput(t, fixCfg(c));
      await ev(t, 'control room', 'SETTINGS', 'Provider Pick QA settings saved', 0, '');
      return {};
    }
    case 'loginReset': {
      const m = idN(p.m);
      if (m) {
        await kdel('ppa:' + t.id + ':' + m);
        await ev(t, 'control room', 'LOGIN RESET', m + ' · PC link cleared', 0, '');
      }
      return {};
    }
    case 'adminPcReset': {
      await q('DELETE FROM cr_kv WHERE k LIKE $1', ['ppd:' + t.id + ':%']);
      await ev(t, 'control room', 'LOGIN RESET', 'All Admin PCs must use the passkey again', 0, '');
      return {};
    }
    case 'days':
      return await idxOf(
        t,
        c.procs.map((x) => x.k)
      );
    case 'day': {
      const k = S(p.p, 40),
        d = S(p.d, 10);
      if (!okProc(k) || !okDate(d)) throw E('Bad date');
      return await dayGet(t, k, d, p.i, null);
    }
    case 'put':
      await stagePut(p.tk, p.i, p.rows, p.dk);
      return {};
    case 'commit': {
      const k = S(p.p, 40),
        d = S(p.d, 10);
      if (!okProc(k) || !okDate(d)) throw E('Bad date');
      return await commitDay(t, 'control room', {
        p: k,
        d,
        mode: p.mode === 'add' ? 'add' : 'over',
        cols: p.cols,
        tk: p.tk,
        parts: p.parts,
      });
    }
    case 'dayDel': {
      const list = Array.isArray(p.list) ? p.list : new Array();
      for (const x of list) {
        if (okProc(x.p) && okDate(x.d)) await dayDel(t, x.p, x.d);
      }
      await ev(t, 'control room', 'DELETE DATE', list.map((x) => x.p + ' ' + x.d).join(', ').slice(0, 280), list.length, '');
      return { n: list.length };
    }
    case 'picksClean': {
      const n = await cleanPicks(t, c, !!p.all);
      await ev(t, 'control room', 'PICK CLEAN', n + ' saved picks removed', n, '');
      return { n };
    }
    default:
      throw E('Unknown action');
  }
}
