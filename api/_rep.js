/* OPTUM · Alpha NextGen Eclipse · CONTROL ROOM
   REPRICING UOM & PRODUCTIVITY: ACCESS + LOGS live here (Cloudflare D1) */
import { q, kget, kset, kdel, E } from './_lib.js';

export const LOG_DAYS = 5475; /* 15 years */
export const isRep = (t) => /REPRICING/i.test(String((t && t.log) || '') + ' ' + String((t && t.name) || ''));

/* ---------- Web Crypto AES-GCM (same key as tool) ---------- */
const KP = ['AnE#Rp23', '0rb!t-Saffr0n', '2rjj~eclipse', 'V23.0.7'].join('|');
let KEY = null;
async function key() {
  if (KEY) return KEY;
  const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(KP), 'PBKDF2', false, ['deriveKey']);
  KEY = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: new TextEncoder().encode('AlphaNextGenEclipse.Repricing'), iterations: 60000, hash: 'SHA-256' },
    b,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
  return KEY;
}
function toB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
function fromB64(b64) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
export async function enc(o) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(), new TextEncoder().encode(JSON.stringify(o)))
  );
  const a = new Uint8Array(12 + ct.length);
  a.set(iv);
  a.set(ct, 12);
  return 'RPX1:' + toB64(a);
}
export async function dec(t) {
  t = String(t || '').trim();
  if (!t.startsWith('RPX1:')) throw new Error('Not an .rpx file');
  const a = fromB64(t.slice(5).trim());
  return JSON.parse(
    new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, await key(), a.slice(12)))
  );
}

/* ---------- paths ---------- */
const NAMES = { 'Repricing_Users.rpx': 'users', 'Repricing_Security.rpx': 'sec', 'Repricing_Config.rpx': 'cfg' };
const LOGP = /^Logs\/Log_(\d{4}-\d{2}-\d{2})\.rpx$/,
  DATAP = /^Data\/(\d{4}-\d{2}-\d{2})\.rpx$/,
  SESP = /^Sessions\/([a-z0-9._@-]{1,40})\.rpx$/i;
function route(path) {
  path = String(path || '');
  if (NAMES[path]) return { k: NAMES[path] };
  let m = path.match(LOGP);
  if (m) return { k: 'log', d: m[1] };
  if ((m = path.match(DATAP))) return { k: 'data', d: m[1] };
  if ((m = path.match(SESP))) return { k: 'ses', d: m[1].toLowerCase() };
  if (/^Backups\//.test(path)) return { k: 'bk' };
  throw E('This file is not stored on the Control Room server.');
}
const subKey = (R) => (R.k === 'data' ? 'data:' + R.d : R.k === 'ses' ? 'ses:' + R.d : R.k);
const sk = (t, k) => 'rpx:' + t.id + ':' + k;
const S = (v, n) => String(v == null ? '' : v).slice(0, n);
const IST_DAY = "date((at + 19800000)/1000, 'unixepoch')";
const istParts = (at) => {
  const ms = typeof at === 'number' ? at : +new Date(at);
  const s = new Date(ms + 330 * 60000).toISOString();
  return [s.slice(0, 10), s.slice(11, 19)];
};

async function ins(t, at, who, act, res, pc) {
  const ms = typeof at === 'number' ? at : Date.parse(at) || Date.now();
  const w = S(who, 80).toLowerCase(),
    a = S(act, 40).toUpperCase(),
    r = S(res, 1000),
    p = S(pc, 60);
  const ex = await q('SELECT 1 FROM cr_ev WHERE tool = $1 AND at = $2 AND who = $3 AND act = $4 AND res = $5 LIMIT 1', [
    t.id,
    ms,
    w,
    a,
    r,
  ]);
  if (!ex.length) {
    await q('INSERT INTO cr_ev (at, tool, who, act, res, pc) VALUES ($1, $2, $3, $4, $5, $6)', [ms, t.id, w, a, r, p]);
  }
}
async function dayBlob(t, d) {
  const r = await q('SELECT at, who, act, res, pc FROM cr_ev WHERE tool = $1 AND ' + IST_DAY + ' = $2 ORDER BY id', [t.id, d]);
  if (!r.length) return null;
  return await enc(
    r.map((x) => {
      const [dd, tt] = istParts(x.at);
      return { d: dd, t: tt, msid: x.who, pc: x.pc || '', action: x.act, detail: x.res || '' };
    })
  );
}
async function importLogs(t, arr) {
  let n = 0;
  for (const e of Array.isArray(arr) ? arr : []) {
    if (!e || !e.action) continue;
    let at = new Date((e.d || '') + 'T' + (e.t || '00:00:00') + '+05:30');
    if (isNaN(at)) at = new Date();
    await ins(t, at.getTime(), e.msid || '-', e.action, e.detail, e.pc);
    n++;
  }
  return n;
}
/* ---------- Repricing tool -> server ---------- */
export async function repApi(t, b) {
  const op = String(b.op || '');
  if (op === 'ping') return { ok: 1 };
  if (op === 'log') {
    const e = b.entry || {};
    if (!e.action) return {};
    await ins(
      t,
      Date.now(),
      e.msid || '-',
      e.action,
      typeof e.detail === 'string' ? e.detail : JSON.stringify(e.detail || ''),
      e.pc
    );
    return {};
  }
  if (op === 'ann') {
    const v = await kget(sk(t, 'ann'));
    if (!v || !v.on) return { on: false, text: '' };
    return { on: true, text: v.text || '' };
  }
  if (op === 'ls') {
    const dir = String(b.dir || 'Logs');
    if (dir === 'Data' || dir === 'Sessions') {
      const pre = 'rpx:' + t.id + ':' + (dir === 'Data' ? 'data:' : 'ses:');
      const r = await q('SELECT k FROM cr_kv WHERE k LIKE $1 AND (exp IS NULL OR exp > now()) ORDER BY k', [pre + '%']);
      return { names: r.map((x) => String(x.k).slice(pre.length) + '.rpx') };
    }
    if (dir !== 'Logs') return { names: [] };
    const r = await q('SELECT DISTINCT ' + IST_DAY + ' AS d FROM cr_ev WHERE tool = $1 ORDER BY 1', [t.id]);
    return { names: r.map((x) => 'Log_' + x.d + '.rpx') };
  }
  const R = route(b.path);
  if (op === 'get') {
    if (R.k === 'log') return { text: await dayBlob(t, R.d) };
    if (R.k === 'bk') return { text: null };
    const v = await kget(sk(t, subKey(R)));
    return { text: v ? v.t : null };
  }
  if (op === 'put') {
    const text = String(b.text || '');
    let o;
    try {
      o = await dec(text);
    } catch (e) {
      throw E('Rejected: file is not a valid Repricing .rpx');
    }
    if (R.k === 'log') {
      await importLogs(t, o);
      return {};
    }
    if (R.k === 'bk') return {};
    if (!Array.isArray(o) && R.k === 'users') throw E('Rejected: not a users file');
    await kset(sk(t, subKey(R)), { t: text, at: new Date().toISOString() }, R.k === 'ses' ? 3600 : 0);
    return {};
  }
  if (op === 'rm') {
    if (R.k === 'log') await q('DELETE FROM cr_ev WHERE tool = $1 AND ' + IST_DAY + ' = $2', [t.id, R.d]);
    else if (R.k === 'data' || R.k === 'ses') await kdel(sk(t, subKey(R)));
    return {};
  }
  throw E('Unknown op');
}
/* ---------- Control Room panels ---------- */
const ROLES = ['Employee', 'Lead', 'SME', 'Manager', 'Admin'];
const ADMIN = 'aranja14';
const allPerms = (v) =>
  Object.fromEntries(
    [
      'paste',
      'headers',
      'save',
      'reports',
      'mail',
      'export',
      'comments',
      'tabUom',
      'tabWk',
      'dump',
      'addrows',
      'resethead',
      'ppl',
      'srv',
      'del',
      'edit',
      'noidle',
    ].map((k) => [k, v])
  );
const newPerms = () =>
  Object.assign(allPerms(false), {
    paste: true,
    save: true,
    reports: true,
    mail: true,
    export: true,
    tabUom: true,
    tabWk: true,
    dump: true,
    addrows: true,
    ppl: true,
    srv: true,
  });
async function getF(t, k, def) {
  const v = await kget(sk(t, k));
  if (!v) return def;
  try {
    return await dec(v.t);
  } catch (e) {
    return def;
  }
}
async function putF(t, k, o) {
  await kset(sk(t, k), { t: await enc(o), at: new Date().toISOString() });
}
const pubUser = (u) => ({
  msid: u.msid,
  name: u.name,
  id: u.empId || '',
  role: u.role,
  sheets: [],
  active: !!u.active,
  pwSet: !!u.pw,
  pc: u.pc ? 1 : '',
  pcn: u.pc || '',
  email: u.email || '',
});
async function audit(t, act, res) {
  await q("INSERT INTO cr_ev (tool, who, act, res) VALUES ($1,'hub',$2,$3)", [t.id, S(act, 40).toUpperCase(), S(res, 300)]);
}

export async function repCall(t, a, p) {
  switch (a) {
    case 'info': {
      const us = await getF(t, 'users', []);
      const an = (await kget(sk(t, 'ann'))) || { on: false, text: '' };
      return {
        title: t.name,
        ver: { main: t.ver },
        hosted: 1,
        sheets: {},
        roles: ROLES,
        heads: {},
        ann: an,
        users: Array.isArray(us) ? us.length : 0,
        keepDays: 0,
        logDays: LOG_DAYS,
        features: ['users', 'loudspeaker', 'logs', 'rpx'],
        noBackup: 1,
        pcn: 1,
        idLabel: 'EMP ID',
        firstPw: 'created by the user at first sign-in',
        userNote:
          'Users, access and logs of this tool are kept on this server. Reset password = user creates a new one at next sign-in. Admin (aranja14) cannot be changed here.',
      };
    }
    case 'users': {
      const us = await getF(t, 'users', []);
      return (Array.isArray(us) ? us : []).map(pubUser);
    }
    case 'saveUser': {
      const x = p.user || {};
      const msid = S(x.msid, 40).trim(),
        name = S(x.name, 80).trim();
      if (!msid) throw E('MSID is needed.');
      if (!name) throw E('Name is needed.');
      const us = await getF(t, 'users', []);
      const lc = msid.toLowerCase();
      const old = p.old ? us.find((u) => String(u.msid).toLowerCase() === String(p.old).toLowerCase()) : null;
      const dup = us.find((u) => String(u.msid).toLowerCase() === lc);
      if (p.isNew && dup) throw E('This MSID is already in the list.');
      if (!p.isNew && !old) throw E('User not found.');
      if (lc === ADMIN) throw E('Admin (aranja14) is managed inside the tool only.');
      const role = ROLES.includes(x.role) && x.role !== 'Admin' ? x.role : old ? old.role : 'Employee';
      if (old)
        Object.assign(old, {
          name,
          empId: S(x.id, 20),
          role,
          active: x.active === undefined ? old.active : !!x.active,
          pc: x.pcn === undefined ? old.pc : S(x.pcn, 40).trim(),
        });
      else
        us.push({
          msid,
          empId: S(x.id, 20),
          name,
          email: '',
          team: '',
          pc: S(x.pcn, 40).trim(),
          opid: '',
          role,
          pw: '',
          validTill: '2027-12-31',
          active: x.active === undefined ? true : !!x.active,
          perms: newPerms(),
          created: new Date().toISOString(),
        });
      await putF(t, 'users', us);
      await audit(t, 'HUB USER SAVE', msid + ' · ' + role);
      return {};
    }
    case 'removeUser': {
      if (String(p.msid).toLowerCase() === ADMIN) throw E('Admin cannot be removed.');
      const us = (await getF(t, 'users', [])).filter((u) => String(u.msid).toLowerCase() !== String(p.msid).toLowerCase());
      await putF(t, 'users', us);
      await audit(t, 'HUB USER REMOVE', p.msid);
      return {};
    }
    case 'resetPw':
    case 'resetPc': {
      const us = await getF(t, 'users', []);
      const u = us.find((x) => String(x.msid).toLowerCase() === String(p.msid).toLowerCase());
      if (!u) throw E('User not found.');
      if (String(u.msid).toLowerCase() === ADMIN) throw E('Admin is managed inside the tool only.');
      if (a === 'resetPw') u.pw = '';
      else u.pc = '';
      await putF(t, 'users', us);
      await audit(t, a === 'resetPw' ? 'HUB PW RESET' : 'HUB PC RESET', u.msid);
      return {};
    }
    case 'setAnn': {
      const enabled = !!p.on;
      const announcement = {
        on: enabled,
        text: enabled ? S(p.text, 2000) : '',
        at: new Date().toISOString(),
      };
      await kset(sk(t, 'ann'), announcement);
      await audit(t, 'HUB LOUDSPEAKER', enabled ? 'ON · ' + S(p.text, 120) : 'OFF · Announcement cleared');
      return { ok: true, on: announcement.on, text: announcement.text };
    }
    case 'logs': {
      const r = await q('SELECT at, who, act, res FROM cr_ev WHERE tool = $1 ORDER BY id DESC LIMIT 5000', [t.id]);
      return r.map((x) => ({ at: x.at, u: x.who, a: x.act, d: x.res }));
    }
    case 'rpxInfo': {
      const us = await getF(t, 'users', []),
        sec = await getF(t, 'sec', {});
      const r = await q(
        'SELECT count(*)::int AS n, min(at) AS a, max(at) AS b, count(DISTINCT ' +
          IST_DAY +
          ')::int AS d FROM cr_ev WHERE tool = $1',
        [t.id]
      );
      const dd = await q("SELECT count(*)::int AS n, min(k) AS a, max(k) AS b FROM cr_kv WHERE k LIKE $1", [
        'rpx:' + t.id + ':data:%',
      ]);
      return {
        dataDays: dd[0].n,
        dataFrom: dd[0].a ? String(dd[0].a).slice(('rpx:' + t.id + ':data:').length) : '',
        dataTo: dd[0].b ? String(dd[0].b).slice(('rpx:' + t.id + ':data:').length) : '',
        users: Array.isArray(us) ? us.length : 0,
        alerts: (sec.alerts || []).length,
        locked: Object.keys(sec.locked || {}).length,
        events: r[0].n,
        days: r[0].d,
        first: r[0].a,
        last: r[0].b,
        keepDays: LOG_DAYS,
      };
    }
    case 'rpxGet': {
      const k = p.w === 'sec' ? 'sec' : 'users';
      const v = await kget(sk(t, k));
      return { text: v ? v.t : null, name: k === 'sec' ? 'Repricing_Security.rpx' : 'Repricing_Users.rpx' };
    }
    case 'rpxDrop': {
      let o;
      try {
        o = await dec(p.text);
      } catch (e) {
        return { kind: 'bad', msg: 'Not a valid Repricing .rpx (or edited / corrupted)' };
      }
      const over = !!p.overwrite;
      if (Array.isArray(o) && o.length && o[0] && o[0].action !== undefined) {
        const n = await importLogs(t, o);
        await audit(t, 'HUB RPX LOGS', n + ' log line(s)');
        return { kind: 'logs', msg: n + ' log line(s) added (' + S(o[0].d, 10) + ')' };
      }
      if (Array.isArray(o) && o.length && o[0] && o[0].msid !== undefined) {
        const us = await getF(t, 'users', []);
        const list = Array.isArray(us) ? us : [];
        let add = 0,
          upd = 0;
        for (const u of o) {
          const i = list.findIndex((x) => String(x.msid).toLowerCase() === String(u.msid).toLowerCase());
          if (i < 0) {
            list.push(u);
            add++;
          } else if (over) {
            if (String(u.msid).toLowerCase() === ADMIN) {
              if (u.pw) {
                list[i].pw = u.pw;
                upd++;
              }
            } else {
              list[i] = u;
              upd++;
            }
          }
        }
        await putF(t, 'users', list);
        await audit(t, 'HUB RPX USERS', add + ' added · ' + upd + ' replaced');
        return {
          kind: 'users',
          msg: add + ' user(s) added' + (over ? ' · ' + upd + ' replaced' : ' · existing kept'),
        };
      }
      if (o && !Array.isArray(o) && o.date && (Array.isArray(o.rep) || Array.isArray(o.uom))) {
        const d = S(o.date, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { kind: 'bad', msg: 'Data file has no valid date' };
        const cur = await getF(t, 'data:' + d, null);
        if (cur && !over && String(cur.savedAt || '') > String(o.savedAt || ''))
          return { kind: 'data', msg: d + ' · server copy is newer, kept (tick overwrite to replace)' };
        await putF(t, 'data:' + d, o);
        return { kind: 'data', msg: d + ' saved on server' };
      }
      if (o && !Array.isArray(o) && !o.rep && !o.uom && (o.locked || o.fails || o.alerts)) {
        const cur = await getF(t, 'sec', { fails: {}, locked: {}, alerts: [] });
        cur.alerts = Array.isArray(cur.alerts) ? cur.alerts : [];
        const seen = new Set(cur.alerts.map((x) => x.t + '|' + x.type + '|' + x.msid + '|' + x.msg));
        let add = 0;
        for (const x of Array.isArray(o.alerts) ? o.alerts : []) {
          const k = x.t + '|' + x.type + '|' + x.msid + '|' + x.msg;
          if (!seen.has(k)) {
            cur.alerts.push(x);
            seen.add(k);
            add++;
          }
        }
        cur.alerts = cur.alerts.slice(0, 300);
        cur.locked = Object.assign({}, o.locked || {}, cur.locked || {});
        cur.fails = Object.assign({}, o.fails || {}, cur.fails || {});
        await putF(t, 'sec', cur);
        await audit(t, 'HUB RPX SECURITY', add + ' alert(s) added');
        return { kind: 'security', msg: add + ' alert(s) added · locks merged' };
      }
      if (o && !Array.isArray(o) && o.th && o.mail) {
        await putF(t, 'cfg', o);
        await audit(t, 'HUB RPX CONFIG', 'settings replaced');
        return { kind: 'config', msg: 'Settings replaced' };
      }

      if (o && o.snaps)
        return { kind: 'skip', msg: 'Old tool backup: not needed on server (Control Room backs up to your folder)' };
      return { kind: 'skip', msg: 'Not a Users / Security / Log / Data / Settings file' };
    }
    case 'exportAll': {
      const files = [];
      for (const [k, n] of [
        ['users', 'Repricing_Users.rpx'],
        ['sec', 'Repricing_Security.rpx'],
        ['cfg', 'Repricing_Config.rpx'],
      ]) {
        const v = await kget(sk(t, k));
        if (v) files.push({ path: n, text: v.t });
      }
      const pre = 'rpx:' + t.id + ':data:';
      const r = await q('SELECT k FROM cr_kv WHERE k LIKE $1 ORDER BY k', [pre + '%']);
      const from = /^\d{4}-\d{2}-\d{2}$/.test(p.from || '') ? p.from : '0000-00-00';
      for (const x of r) {
        const d = String(x.k).slice(pre.length);
        if (d < from) continue;
        const v = await kget(x.k);
        if (v) files.push({ path: 'Data/' + d + '.rpx', text: v.t, d });
      }
      return { files };
    }
    case 'delData': {
      const upto = /^\d{4}-\d{2}-\d{2}$/.test(p.upto || '') ? p.upto : '';
      if (!upto) throw E('Choose a date.');
      const pre = 'rpx:' + t.id + ':data:';
      const r = await q('SELECT k FROM cr_kv WHERE k LIKE $1', [pre + '%']);
      let n = 0;
      for (const x of r) {
        if (String(x.k).slice(pre.length) <= upto) {
          await kdel(x.k);
          n++;
        }
      }
      await audit(t, 'HUB DATA DELETED', 'up to ' + upto + ' · ' + n + ' day file(s) (after backup)');
      return { n };
    }
    case 'delLogs': {
      const upto = /^\d{4}-\d{2}-\d{2}$/.test(p.upto || '') ? p.upto : '';
      if (!upto) throw E('Choose a date.');
      const r = await q(
        'WITH d AS (DELETE FROM cr_ev WHERE tool = $1 AND ' + IST_DAY + ' <= $2 RETURNING 1) SELECT count(*)::int AS n FROM d',
        [t.id, upto]
      );
      await audit(t, 'HUB LOGS DELETED', 'up to ' + upto + ' · ' + r[0].n + ' line(s) (after backup)');
      return { n: r[0].n };
    }
    case 'server': {
      const z = await q("SELECT coalesce(sum(octet_length(v)),0)::bigint AS b FROM cr_kv WHERE k LIKE $1", [
        'rpx:' + t.id + ':%',
      ]);
      return { idx: {}, bk: {}, rs: {}, keepDays: 0, cfgBytes: +z[0].b };
    }
    case 'stats':
      return { d: p.d || '', users: 0, sheets: {}, month: {} };
    case 'range':
      return { days: [], heads: [], expected: [] };
    case 'day':
      return { ent: {}, leave: {}, expected: [] };
    default:
      return {};
  }
}
