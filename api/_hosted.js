/* OPTUM · Alpha NextGen Eclipse · CONTROL ROOM V7.7.7
   HOSTED PROJECTS: tools that have NO server / NO database of their own (e.g. PCRL SUPERLOAD & RESEARCH).
   Their users, software list, settings and loudspeaker live here, in the Control Room database (cr_kv 'h:<project id>').
   - hostedCall(): what Control Room panels ask (USERS / SOFTWARE / LOUDSPEAKER / SETTINGS / LOGS)
   - pubCall():    what the tool page asks (boot / login / me / machine / download / open / logout) — see api/pub.js */
import { q, kget, kset, kdel, opt, hash, E } from './_lib.js';
import SEED_SUPERLOAD from './_seed_superload.js';

const ROLES = ['Employee', 'Lead', 'SME', 'Manager', 'Automation'];
const ADMIN_IDS = ['aranja14', 'ara', '1328467'];
const COLS = ['ocean', 'green', 'sky', 'rose', 'gold', 'violet', 'red', 'teal'];
const LOGIN_ACTS = ['LOGIN', 'LOGOUT', 'WRONG ID', 'WRONG PASSWORD', 'ACCESS DENIED', 'MACHINE SHOWN', 'LOGIN BLOCKED'];
const DEF_RULES = { login: true, dl: true, days: 7, till: '2027-12-31', reset: true, xlpc: true, clock: true, gspeed: 3, maint: 'Superload is under maintenance. Please try again later.' };

const S = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const normId = (s) => { s = String(s || '').trim().toLowerCase(); return /^\d+$/.test(s) ? s.replace(/^0+/, '') : s; };
const normPc = (s) => String(s || '').toUpperCase().replace(/\s+/g, '').replace(/O/g, '0');
const rnd = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
const isLoad = (t) => String(t.log || '').toUpperCase() === 'SUPERLOAD';

/* ---------- data ---------- */
export async function hget(t) {
  let h = await kget('h:' + t.id);
  if (!h) {
    const s = isLoad(t) ? SEED_SUPERLOAD : { users: new Array(), soft: { cats: new Array(), tools: new Array() }, rules: {}, ann: { on: false, text: '' } };
    h = JSON.parse(JSON.stringify(s)); await kset('h:' + t.id, h);
  }
  h.users = h.users || new Array(); h.soft = h.soft || { cats: new Array(), tools: new Array() }; h.ann = h.ann || { on: false, text: '' };
  h.rules = Object.assign({}, DEF_RULES, h.rules || {});
  return h;
}
const hput = (t, h) => kset('h:' + t.id, h);
const findU = (h, id) => { const n = normId(id); if (!n) return null; return h.users.find(u => normId(u.e) === n || (u.m && u.m.toLowerCase() === n)) || null; };
async function ev(t, who, act, res, pc, pw) {
  await q('INSERT INTO cr_ev (tool, who, act, res, pc, pw) VALUES ($1,$2,$3,$4,$5,$6)', [t.id, S(who, 80).toLowerCase(), S(act, 40).toUpperCase(), S(res, 300), S(pc, 60), S(pw, 20)]);
}

/* ---------- Control Room panels ---------- */
const SW = (r) => [
  { k: 'login', n: 'Login for users', type: 'on', v: !!r.login, note: 'OFF = maintenance, only Admin can log in' },
  { k: 'maint', n: 'Maintenance message', type: 'text', v: r.maint },
  { k: 'dl', n: 'Excel download', type: 'on', v: !!r.dl, note: 'OFF = nobody can download (Admin can)' },
  { k: 'days', n: 'Excel copy valid (days)', type: 'num', min: 1, max: 30, v: r.days },
  { k: 'xlpc', n: 'Excel locked to the user\'s machine', type: 'on', v: !!r.xlpc },
  { k: 'clock', n: 'Clock lock (PC date moved back = Excel closes)', type: 'on', v: !!r.clock },
  { k: 'reset', n: '"Show my machine name" on login board', type: 'on', v: !!r.reset },
  { k: 'till', n: 'Portal valid till', type: 'date', v: r.till },
  { k: 'gspeed', n: 'Globe speed (0 = stopped)', type: 'num', min: 0, max: 10, v: r.gspeed }
];
const pubUser = (u) => ({ msid: u.e, name: u.n, id: u.m || '', role: u.r, active: !!u.v, sheets: [u.dl ? 'xl' : '', u.d ? 'dump' : '', u.x ? 'del' : ''].filter(Boolean), pwSet: false, pc: '', mc: u.mc, op: u.op || '', ml: u.ml || '', pr: u.pr || '' });

export async function hostedCall(t, a, p) {
  const h = await hget(t); const O = await opt();
  switch (a) {
    case 'info': return {
      title: t.name, ver: { main: t.ver }, hosted: 1, sheets: { xl: 'EXCEL', dump: 'DUMP', del: 'DELETE' }, roles: ROLES, heads: { main: new Array() },
      ann: h.ann, users: h.users.length, keepDays: 0, logDays: O.evDays, features: ['users', 'loudspeaker', 'logs'],
      keyLabel: 'EMP ID', idLabel: 'MSID', noPc: 1, noPw: 1,
      ufields: [{ k: 'mc', n: 'MACHINE' }, { k: 'op', n: 'OPID' }, { k: 'pr', n: 'PROCESS' }, { k: 'ml', n: 'OUTLOOK MAIL', hide: 1 }],
      userNote: 'Login = EMP ID + last 4 characters of MACHINE. EXCEL = may download the Superload Excel. DUMP / DELETE go inside the Excel copy.',
      soft: h.soft, sw: SW(h.rules)
    };
    case 'users': return h.users.map(pubUser);
    case 'saveUser': {
      const x = p.user || {}; const e = S(x.msid, 20), n = S(x.name, 80), mc = S(x.mc, 40).toUpperCase();
      if (!e) throw E('EMP ID is needed.'); if (!n) throw E('Name is needed.'); if (mc.length < 4) throw E('Machine name is needed (password = its last 4).');
      const old = p.old ? findU(h, p.old) : null; const dup = findU(h, e);
      if (p.isNew && dup) throw E('This EMP ID is already in the list.');
      if (!p.isNew && dup && dup !== old) throw E('This EMP ID is already used by ' + dup.n + '.');
      const sh = Array.isArray(x.sheets) ? x.sheets : new Array();
      const u = old || {}; Object.assign(u, { e, n, m: S(x.id, 30), r: ROLES.includes(x.role) ? x.role : 'Employee', mc, op: S(x.op, 20), ml: S(x.ml, 120), pr: S(x.pr, 60), v: x.active === undefined ? 1 : (x.active ? 1 : 0), dl: sh.includes('xl') ? 1 : 0, d: sh.includes('dump') ? 1 : 0, x: sh.includes('del') ? 1 : 0 });
      if (!old) h.users.push(u); await hput(t, h); return {};
    }
    case 'removeUser': { const u = findU(h, p.msid); if (u) { h.users = h.users.filter(x => x !== u); await hput(t, h); } return {}; }
    case 'resetPw': case 'resetPc': return {};
    case 'setAnn': h.ann = { on: !!p.on, text: S(p.text, 2000), at: new Date().toISOString() }; await hput(t, h); return {};
    case 'setOpts': {
      const x = p.sw || {}; const r = h.rules;
      for (const d of SW(r)) {
        if (!(d.k in x)) continue; const v = x[d.k];
        if (d.type === 'on') r[d.k] = !!v;
        else if (d.type === 'num') { const nv = Math.round(+v); if (!(nv >= d.min && nv <= d.max)) throw E(d.n + ': ' + d.min + ' to ' + d.max); r[d.k] = nv; }
        else if (d.type === 'date') { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) throw E(d.n + ': choose a date'); r[d.k] = v; }
        else r[d.k] = S(v, 300);
      }
      await hput(t, h); return {};
    }
    case 'setSoft': {
      const c = Array.isArray(p.cats) ? p.cats : new Array(), tl = Array.isArray(p.tools) ? p.tools : new Array();
      const cats = c.slice(0, 30).map((x, i) => ({ id: S(x.id, 20) || 'c' + rnd(3), name: S(x.name, 40).toUpperCase() || 'CATEGORY ' + (i + 1), ico: S(x.ico, 8), col: COLS.includes(x.col) ? x.col : 'ocean' }));
      if (!cats.length) throw E('Keep at least one category.');
      const ids = cats.map(x => x.id);
      const tools = tl.slice(0, 100).map(x => ({ id: S(x.id, 20) || 't' + rnd(3), cat: ids.includes(x.cat) ? x.cat : ids.at(0), name: S(x.name, 60) || 'New tool', ico: S(x.ico, 8), status: ['ready', 'soon', 'hidden'].includes(x.status) ? x.status : 'soon' }));
      h.soft = { cats, tools }; await hput(t, h); return {};
    }
    case 'logs': {
      const days = Math.max(1, +(O.evDays || 30));
      const cut = Date.now() - days * 86400000;
      const ph = LOGIN_ACTS.map((_, idx) => '$' + (idx + 2)).join(',');
      const r = await q('SELECT at, who, act, res FROM cr_ev WHERE tool = $1 AND act IN (' + ph + ') AND at > $' + (LOGIN_ACTS.length + 2) + ' ORDER BY id DESC LIMIT 5000', [t.id, ...LOGIN_ACTS, cut]);
      return r.map(x => ({ at: x.at, u: x.who, a: x.act, d: x.res }));
    }
    case 'setOpts0': return {};
    case 'server': return { idx: {}, bk: {}, rs: {}, keepDays: 0, cfgBytes: JSON.stringify(h).length };
    case 'stats': return { d: p.d || '', users: h.users.length, sheets: {}, month: {} };
    case 'range': return { days: new Array(), heads: new Array(), expected: new Array() };
    case 'day': return { ent: {}, leave: {}, expected: new Array() };
    default: return {};
  }
}

/* ---------- tool page (public, no Control Room login) ---------- */
const pubRules = (r) => ({ login: !!r.login, dl: !!r.dl, days: r.days, till: r.till, reset: !!r.reset, xlpc: !!r.xlpc, clock: !!r.clock, gspeed: r.gspeed, maint: r.maint });
const pubSoft = (h) => ({ cats: h.soft.cats, tools: h.soft.tools.filter(x => x.status !== 'hidden') });
const pubAnn = (h) => (h.ann && h.ann.on && h.ann.text ? h.ann.text : '');
const tillOver = (r) => { const d = new Date((r.till || '2099-12-31') + 'T23:59:59+05:30'); return !isNaN(d) && Date.now() > d.getTime(); };
const meOf = (u, admin) => admin ? { e: '0001328467', n: 'Akshay Ranjan', m: 'aranja14', r: 'Admin', mc: '', op: 'ARA', pr: 'PCRL', dl: 1, d: 1, x: 1, admin: 1 }
  : { e: u.e, n: u.n, m: u.m || '', r: u.r, mc: u.mc, op: u.op || '', pr: u.pr || '', dl: u.dl ? 1 : 0, d: u.d ? 1 : 0, x: u.x ? 1 : 0, admin: 0 };
const mask = (p) => p ? String(p).slice(0, 2) + '****' : '';

async function sess(t, h, tok) {
  const s = tok ? await kget('ps:' + tok) : null;
  if (!s || s.tool !== t.id) throw E('Please log in again.', 401);
  if (s.admin) return { s, u: null, admin: true };
  const u = findU(h, s.e);
  if (!u || !u.v) { await kdel('ps:' + tok); throw E('Your access is switched off by admin.', 401); }
  if (!h.rules.login) { await kdel('ps:' + tok); throw E(h.rules.maint || 'Superload is under maintenance.', 401); }
  return { s, u, admin: false };
}
const full = (h, u, admin) => ({ me: meOf(u, admin), rules: pubRules(h.rules), soft: pubSoft(h), ann: pubAnn(h) });

export async function pubCall(t, a, p, ip) {
  const h = await hget(t);
  if (a === 'boot') return { name: t.name, ver: t.ver, rules: pubRules(h.rules), soft: pubSoft(h), ann: pubAnn(h), users: h.users.length };

  if (a === 'login') {
    const id = S(p.id, 60), pw = String(p.pw || '').slice(0, 100), pc = S(p.pc, 60), n = normId(id);
    if (!id || !pw) throw E('Enter Employee ID and password.');
    const fk = 'pf:' + t.id + ':' + n; const f = (await kget(fk)) || 0;
    if (f >= 8) { await ev(t, id, 'LOGIN BLOCKED', 'too many wrong tries · 10 min', pc); throw E('Too many wrong tries. Wait 10 minutes.'); }
    const fail = async (act, msg, res, p2) => { await kset(fk, f + 1, 600); await ev(t, id, act, res, pc, p2); throw E(msg); };
    let u = null, admin = false;
    if (ADMIN_IDS.includes(n)) {
      const o = await kget('owner');
      if (!o || (await hash(pw)) !== o.h) await fail('WRONG PASSWORD', 'Wrong admin password.', 'admin · Control Room password', mask(pw));
      admin = true;
    } else {
      u = findU(h, id);
      if (!u) await fail('WRONG ID', 'This Employee ID has no access. Ask Akshay Ranjan (PCRL).', 'ID not in list');
      if (normPc(pw) !== normPc(String(u.mc).slice(-4))) await fail('WRONG PASSWORD', 'Wrong password (last 4 of machine name).', u.n + ' · last 4 not matching', mask(pw));
      const deny = async (msg) => { await ev(t, u.m || u.e, 'ACCESS DENIED', u.n + ' · ' + msg, pc); throw E(msg); };
      if (!u.v) await deny('Your access is switched off by admin.');
      if (!h.rules.login) await deny(h.rules.maint || 'Superload is under maintenance. Please try later.');
      if (tillOver(h.rules)) await deny('This portal has expired (' + h.rules.till + '). Contact Akshay Ranjan (PCRL).');
    }
    await kdel(fk);
    const tok = rnd(24); await kset('ps:' + tok, { tool: t.id, e: admin ? 'admin' : u.e, admin, at: Date.now() }, p.rem ? 30 * 86400 : 12 * 3600);
    await ev(t, admin ? 'aranja14' : (u.m || u.e), 'LOGIN', admin ? 'Admin' : (u.e + ' · ' + u.n + ' · ' + u.r), pc, admin ? '***' : '');
    return Object.assign({ t: tok }, full(h, u, admin));
  }

  if (a === 'me') { const { u, admin } = await sess(t, h, p.t); return full(h, u, admin); }

  if (a === 'machine') {
    if (!h.rules.reset) throw E('This option is switched off by admin.');
    const id = S(p.id, 60); const u = findU(h, id);
    if (!u || ADMIN_IDS.includes(normId(id))) { await ev(t, id, 'WRONG ID', 'Show machine · ID not in list', S(p.pc, 60)); throw E('This Employee ID is not on the list. Ask Akshay Ranjan (PCRL).'); }
    await ev(t, u.m || u.e, 'MACHINE SHOWN', u.e + ' · ' + u.n, S(p.pc, 60));
    return { mc: u.mc };
  }

  if (a === 'dl') {
    const { u, admin } = await sess(t, h, p.t);
    if (!admin && (!h.rules.dl || !u.dl)) throw E(!h.rules.dl ? 'Downloads are paused by admin.' : 'Excel download is not switched on for you. Ask admin.');
    if (!admin && tillOver(h.rules)) throw E('This portal has expired (' + h.rules.till + ').');
    const me = meOf(u, admin);
    await ev(t, me.m || me.e, 'DOWNLOAD', 'Superload Excel · ' + me.e + ' · ' + me.n + ' · valid till ' + S(p.till, 40), S(p.pc, 60));
    return { ok: 1 };
  }

  if (a === 'open') {
    const { u, admin } = await sess(t, h, p.t); const me = meOf(u, admin);
    await ev(t, me.m || me.e, 'OPEN TOOL', me.n + ' · ' + S(p.name, 60), S(p.pc, 60)); return {};
  }

  if (a === 'out') {
    try { const { u, admin } = await sess(t, h, p.t); const me = meOf(u, admin); await ev(t, me.m || me.e, 'LOGOUT', me.n, S(p.pc, 60)); } catch (e) {}
    if (p.t) await kdel('ps:' + p.t); return {};
  }
  throw E('Unknown action');
}
