/* OPTUM · Alpha NextGen Eclipse · CONTROL ROOM V7.7.7
   SCORE CARD REPORT — poora control Control Room se (Cloudflare D1, table sc_data) */
import { q, E, OWNER, bulk } from './_lib.js';

export const isSC = (t) => /SCORE\s*CARD/i.test(String((t && t.log) || '') + ' ' + String((t && t.name) || ''));

const DEF = {
  motion: true,
  news: 'Welcome to the Score Card Report — please complete the month score cards before the 5th. Month tabs turn green once the data is saved.',
  w: { prod: 25, eff: 0, qual: 25, pkt: 0, att: 5, dam: 10, tp: 5, pd: 5, ai: 5, int: 5, bi: 15 },
  share: { 5: 1, 4: 0.8, 3: 0.6, 2: 0.4, 1: 0.1 },
  bands: {
    prod: [140, 125.01, 100, 90],
    eff: [140, 125.01, 100, 90],
    qual: [100, 99.71, 99.6, 98.6],
    pkt: [100, 99.71, 99.6, 98.6],
    att: new Array(100, 90, 75, 0),
    dam: [85, 80, 75.78, 0],
  },
  cuts: new Array(10, 60, 80, 90),
  biDefault: 2,
  damGoal: 75.29,
  keepYears: 25,
};
const FIELDS = ['name', 'emp', 'proc', 'team', 'msid', 'opid', 'email', 'phone', 'desig', 'lvl', 'to', 'shift', 'site', 'doj', 'status', 'notes'];
const STATUS = ['Active', 'Leave', 'Exit'];
const S = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const rndHex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, '0')).join('');
async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const normId = (s) => String(s == null ? '' : s).replace(/\D/g, '').replace(/^0+/, '');
const obj = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
const okDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));

let ready = null;
async function tb() {
  if (!ready)
    ready = q(
      "CREATE TABLE IF NOT EXISTS sc_data (kind TEXT NOT NULL, id TEXT NOT NULL, team TEXT NOT NULL DEFAULT '', v TEXT NOT NULL, PRIMARY KEY (kind, id))"
    ).catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}
const one = async (kind, id) => {
  const r = await q('SELECT team, v FROM sc_data WHERE kind = $1 AND id = $2', [kind, String(id)]);
  return r.length ? obj(r[0].v) : null;
};
const list = async (kind) => (await q('SELECT v FROM sc_data WHERE kind = $1 ORDER BY id', [kind])).map((r) => obj(r.v));
let WQ = null; /* bulk import: writes are collected and sent together (D1 allows few queries per request) */
const put = (kind, id, team, v) => {
  if (WQ) { WQ.push([kind, String(id), team || '', JSON.stringify(v)]); return Promise.resolve(); }
  return q(
    'INSERT INTO sc_data (kind, id, team, v) VALUES ($1,$2,$3,$4) ON CONFLICT (kind, id) DO UPDATE SET team = EXCLUDED.team, v = EXCLUDED.v',
    [kind, String(id), team || '', JSON.stringify(v)]
  );
};
async function flushWQ() {
  const rows = WQ, mv = UQ; WQ = null; UQ = null;
  if (rows && rows.length) await bulk('INSERT INTO sc_data (kind, id, team, v)', rows, 'ON CONFLICT (kind, id) DO UPDATE SET team = excluded.team, v = excluded.v');
  for (const tm of Object.keys(mv || {}))
    await q("UPDATE sc_data SET team = $1 WHERE kind = 'rec' AND v->>'e' = ANY($2)", [tm, mv[tm]]);
}
const del = (kind, id) => q('DELETE FROM sc_data WHERE kind = $1 AND id = $2', [kind, String(id)]);
const cfgGet = async () => Object.assign({}, DEF, (await one('cfg', 'main')) || {});

async function note(t, act, det) {
  const at = Date.now();
  await put('log', at + '-' + rndHex(3), '', {
    at,
    who: 'Control Room (Admin)',
    role: 'Admin',
    act,
    det: S(det, 500),
  });
  await q('INSERT INTO cr_ev (tool, who, act, res) VALUES ($1,$2,$3,$4)', [
    t.id,
    OWNER,
    S(act, 40).toUpperCase(),
    S(det, 300),
  ]);
}
const pubUser = (u) => {
  const o = Object.assign({}, u);
  o.pwSet = !!(u.hash && u.salt);
  delete o.hash;
  delete o.salt;
  return o;
};

async function setTeamMgrs(teamId, mgrs) {
  const want = new Set(mgrs || []);
  for (const u of await list('user')) {
    if (u.role !== 'Manager') continue;
    const has = (u.teams || []).includes(teamId),
      need = want.has(u.id);
    if (has === need) continue;
    u.teams = need ? [...(u.teams || []), teamId] : (u.teams || []).filter((x) => x !== teamId);
    await put('user', u.id, '', u);
  }
}

async function cleanEmp(x, old, teams, emps) {
  const o = Object.assign({}, old || {});
  for (const k of FIELDS) if (x[k] !== undefined) o[k] = S(x[k], k === 'notes' ? 500 : 120);
  o.name = S(o.name, 120);
  if (!o.name) throw E('Name is needed.');
  const n = normId(o.emp);
  if (!n) throw E('Employee ID must have numbers.');
  o.emp = n;
  if (emps.some((e) => e.id !== o.id && e.on !== false && e.emp === n)) throw E('Employee ID ' + n + ' already exists.');
  if (o.team && !teams.some((t) => t.id === o.team)) throw E('Team not found.');
  o.team = o.team || '';
  o.status = STATUS.includes(o.status) ? o.status : 'Active';
  o.on = o.status !== 'Exit';
  if (o.doj && !okDate(o.doj)) throw E('Date of joining: use the date picker.');
  if (o.to && (o.to === o.id || !emps.some((e) => e.id === o.to))) o.to = '';
  return o;
}
let UQ = null;
async function saveEmp(o, oldTeam) {
  await put('emp', o.id, o.team, o);
  if (oldTeam != null && oldTeam !== o.team) {
    if (UQ) (UQ[o.team || ''] = UQ[o.team || ''] || []).push(o.id);
    else await q("UPDATE sc_data SET team = $1 WHERE kind = 'rec' AND v->>'e' = $2", [o.team || '', o.id]);
  }
}
export async function scCall(t, a, p) {
  await tb();
  p = p || {};
  switch (a) {
    case 'info':
      return { title: t.name, ver: { main: t.ver }, hosted: 1, sc: 1, sheets: {}, features: [], noBackup: 1, noPc: 1 };
    case 'stats':
      return { d: p.d || '', users: (await list('user')).length, sheets: {}, month: {} };
    case 'setAnn': {
      const c = await cfgGet();
      if (p.on && p.text) c.news = S(p.text, 400);
      await put('cfg', 'main', '', Object.assign(c, { trial: false }));
      return {};
    }
    case 'logs': {
      const r = await q('SELECT at, who, act, res FROM cr_ev WHERE tool = $1 ORDER BY id DESC LIMIT 3000', [t.id]);
      return r.map((x) => ({ at: x.at, u: x.who, a: x.act, d: x.res }));
    }

    /* ---------- sab kuch ek saath ---------- */
    case 'scAll': {
      const [users, teams, emps, cfg, rc, lg] = await Promise.all([
        list('user'),
        list('team'),
        list('emp'),
        cfgGet(),
        q("SELECT v->>'e' AS e, count(*)::int AS n, max(v->>'ym') AS last FROM sc_data WHERE kind = 'rec' GROUP BY 1"),
        q("SELECT v FROM sc_data WHERE kind = 'log' ORDER BY rowid DESC LIMIT 300"),
      ]);
      const recs = {};
      rc.forEach((r) => {
        recs[r.e] = { n: +r.n, last: r.last };
      });
      return {
        users: users.map(pubUser),
        teams,
        emps,
        cfg,
        recs,
        logs: lg.map((r) => obj(r.v)),
        owner: OWNER,
      };
    }

    /* ---------- employees ---------- */
    case 'scEmpSave': {
      const [teams, emps] = await Promise.all([list('team'), list('emp')]);
      const x = p.emp || {};
      const old = x.id ? emps.find((e) => e.id === x.id) : null;
      if (x.id && !old) throw E('Employee not found.');
      const o = await cleanEmp(x, old, teams, emps);
      if (!old) o.id = uid();
      await saveEmp(o, old ? old.team : null);
      await note(t, old ? 'EMPLOYEE EDIT' : 'EMPLOYEE ADD', o.name + ' (' + o.emp + ')');
      return { id: o.id };
    }
    case 'scEmpDel': {
      const e = await one('emp', p.id);
      if (!e) throw E('Employee not found.');
      const n = await q("SELECT count(*)::int AS n FROM sc_data WHERE kind = 'rec' AND v->>'e' = $1", [e.id]);
      await q("DELETE FROM sc_data WHERE kind = 'rec' AND v->>'e' = $1", [e.id]);
      await del('emp', e.id);
      for (const y of await list('emp'))
        if (y.to === e.id) {
          y.to = '';
          await put('emp', y.id, y.team, y);
        }
      await note(t, 'EMPLOYEE DELETE', e.name + ' (' + e.emp + ') · ' + n[0].n + ' months removed');
      return {};
    }
    case 'scEmpMove': {
      const teams = await list('team');
      const tm = p.team || '';
      if (tm && !teams.some((x) => x.id === tm)) throw E('Team not found.');
      let c = 0;
      for (const id of p.ids || []) {
        const e = await one('emp', id);
        if (!e) continue;
        const ot = e.team;
        e.team = tm;
        await saveEmp(e, ot);
        c++;
      }
      await note(t, 'EMPLOYEE MOVE', c + ' employees -> ' + ((teams.find((x) => x.id === tm) || {}).name || 'No team'));
      return { n: c };
    }
    case 'scEmpBulk': {
      let [teams, emps] = await Promise.all([list('team'), list('emp')]);
      const mode = p.mode === 'new' ? 'new' : 'upd';
      let add = 0,
        upd = 0,
        skip = 0,
        mk = 0;
      const bad = [];
      WQ = [];
      UQ = {};
      try {
      for (const [i, r] of (p.rows || []).entries()) {
        try {
          const x = {};
          for (const k of FIELDS) if (r[k] !== undefined && r[k] !== '') x[k] = r[k];
          const key = normId(x.emp);
          if (!key) {
            skip++;
            continue;
          }
          const tn = S(r.team, 80).toLowerCase();
          if (tn) {
            let tm = teams.find((z) => z.name.toLowerCase() === tn);
            if (!tm) {
              tm = { id: uid(), name: S(r.team, 80) };
              await put('team', tm.id, tm.id, tm);
              teams.push(tm);
              mk++;
            }
            x.team = tm.id;
          } else delete x.team;
          if (x.to) {
            const b = emps.find((e) => e.emp === normId(x.to));
            x.to = b ? b.id : '';
          }
          const old = emps.find((e) => e.on !== false && e.emp === key) || emps.find((e) => e.emp === key);
          if (old) {
            if (mode === 'new') {
              skip++;
              continue;
            }
            x.id = old.id;
            const o = await cleanEmp(x, old, teams, emps);
            await saveEmp(o, old.team);
            Object.assign(old, o);
            upd++;
          } else {
            const o = await cleanEmp(x, null, teams, emps);
            o.id = uid();
            await saveEmp(o, null);
            emps.push(o);
            add++;
          }
        } catch (e) {
          bad.push('Row ' + (i + 1) + ': ' + e.message);
        }
      }
      } finally {
        await flushWQ();
      }
      await note(t, 'EMPLOYEE IMPORT', add + ' added · ' + upd + ' updated · ' + skip + ' skipped · ' + mk + ' new teams');
      return { add, upd, skip, mk, bad: bad.slice(0, 30) };
    }

    /* ---------- teams (process folders) ---------- */
    case 'scTeamSave': {
      const name = S(p.name, 80);
      if (!name) throw E('Team / process name is needed.');
      const teams = await list('team');
      if (teams.some((x) => x.id !== p.id && x.name.toLowerCase() === name.toLowerCase()))
        throw E('This team name already exists.');
      let tm = p.id ? teams.find((x) => x.id === p.id) : null;
      if (p.id && !tm) throw E('Team not found.');
      const isNew = !tm;
      if (!tm) tm = { id: uid() };
      tm.name = name;
      await put('team', tm.id, tm.id, tm);
      if (Array.isArray(p.mgrs)) await setTeamMgrs(tm.id, p.mgrs);
      await note(
        t,
        isNew ? 'TEAM ADD' : 'TEAM EDIT',
        name + (Array.isArray(p.mgrs) ? ' · managers: ' + p.mgrs.length : '')
      );
      return { id: tm.id };
    }
    case 'scTeamDel': {
      const tm = await one('team', p.id);
      if (!tm) throw E('Team not found.');
      const emps = (await list('emp')).filter((e) => e.team === tm.id);
      if (emps.length && !p.to && !p.force)
        throw E('This team has ' + emps.length + ' employees. Move them to another team first.');
      for (const e of emps) {
        e.team = p.to || '';
        await saveEmp(e, tm.id);
      }
      await setTeamMgrs(tm.id, []);
      await del('team', tm.id);
      await note(t, 'TEAM DELETE', tm.name + ' · ' + emps.length + ' employees moved');
      return {};
    }

    /* ---------- managers / users ---------- */
    case 'scUserSave': {
      const [users, teams] = await Promise.all([list('user'), list('team')]);
      const x = p.user || {};
      const old = x.id ? users.find((u) => u.id === x.id) : null;
      if (x.id && !old) throw E('User not found.');
      const name = S(x.name, 80),
        login = S(x.login, 40);
      if (!name || !login) throw E('Name and login ID are needed.');
      if (login.toLowerCase() === OWNER) throw E('This login ID is the owner ID (Admin). Use another one.');
      if (users.some((u) => u.id !== x.id && String(u.login).toLowerCase() === login.toLowerCase()))
        throw E('This login ID is already used.');
      if (!['Manager', 'User', 'Admin'].includes(x.role)) throw E('Role must be Manager, User or Admin.');
      if (!okDate(x.exp)) throw E('Access till: choose a date.');
      const u = old || { id: uid(), on: true };
      Object.assign(u, {
        name,
        full: S(x.full, 80) || name,
        login,
        role: x.role,
        exp: x.exp,
        on: x.on !== false,
        teams: (x.teams || []).filter((id) => teams.some((t2) => t2.id === id)),
        perm: Object.fromEntries(['edit', 'upload', 'download', 'delete'].map((k) => [k, !!(x.perm || {})[k]])),
      });
      for (const k of ['msid', 'email', 'phone', 'emp']) if (x[k] !== undefined) u[k] = S(x[k], 80);
      if (p.pw) {
        if (String(p.pw).length < 4) throw E('Password: at least 4 characters.');
        u.salt = rndHex(8);
        u.hash = await sha(u.salt + '|' + p.pw);
      } else if (!old) throw E('Password is needed for a new user.');
      await put('user', u.id, '', u);
      await note(
        t,
        old ? 'USER EDIT' : 'USER ADD',
        name + ' · ' + u.role + ' · teams ' + u.teams.length + (p.pw ? ' · password set' : '')
      );
      return { id: u.id };
    }
    case 'scUserDel': {
      const u = await one('user', p.id);
      if (!u) throw E('User not found.');
      await del('user', u.id);
      await note(t, 'USER DELETE', u.name + ' · ' + u.role);
      return {};
    }

    /* ---------- rules ---------- */
    case 'scCfgSave': {
      const c = await cfgGet(),
        x = p.cfg || {},
        num = (v) => {
          const n = parseFloat(v);
          if (!isFinite(n)) throw E('Rules: a number is wrong.');
          return n;
        };
      if (x.w) {
        const w = {};
        for (const k in DEF.w) w[k] = num(x.w[k]);
        if (Math.round(Object.values(w).reduce((a, b) => a + b, 0) * 100) / 100 !== 100)
          throw E('Weights must add up to 100.');
        c.w = w;
      }
      if (x.bands) {
        const b = {};
        for (const k in DEF.bands) b[k] = (x.bands[k] || DEF.bands[k]).map(num);
        c.bands = b;
      }
      if (x.share) {
        const s = {};
        for (const k of new Array(5, 4, 3, 2, 1)) s[k] = num(x.share[k]);
        c.share = s;
      }
      if (x.cuts) c.cuts = x.cuts.map(num);
      if (x.damGoal !== undefined) c.damGoal = num(x.damGoal);
      if (x.biDefault !== undefined) c.biDefault = Math.max(0, Math.min(5, Math.round(num(x.biDefault))));
      if (x.news !== undefined) c.news = S(x.news, 400);
      if (x.keepYears !== undefined) c.keepYears = Math.max(1, Math.min(50, Math.round(num(x.keepYears))));
      c.trial = false;
      await put('cfg', 'main', '', c);
             await note(t, 'RULES SAVE', 'weights / bands / news updated');
      return { cfg: c };
    }
    default:
      throw E('Unknown action');
  }
}
       
