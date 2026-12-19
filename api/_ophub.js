/* OPTUM · Alpha NextGen Eclipse · CONTROL ROOM V7.7.7
   OPERATIONAL HUB V51.0.7 — hosted in Control Room (Cloudflare D1) */
import { q, kget, kset, kdel, opt, hash, E } from './_lib.js';

export const isOH = (t) => /OPERATIONAL\s*HUB/i.test(String((t && t.log) || '') + ' ' + String((t && t.name) || ''));

const ADMIN_IDS = ['aranja14', 'ara', '1328467'];
const LOGIN_ACTS = ['LOGIN', 'LOGOUT', 'WRONG ID', 'WRONG PASSWORD', 'ACCESS DENIED', 'LOGIN BLOCKED', 'PASSWORD SET'];
const DEF_ROLES = ['Director', 'Head', 'Manager', 'SME', 'Employee'];
const DEF_ACC = {
  Director: { rate: 1, bi: 1, e360: 1, xl: 1 },
  Head: { rate: 1, bi: 1, e360: 1, xl: 1 },
  Manager: { rate: 1, bi: 1, e360: 1, xl: 1 },
  SME: { rate: 0, bi: 0, e360: 1, xl: 0 },
  Employee: { rate: 1, bi: 0, e360: 0, xl: 0 },
};
const DEF_PROCS = [
  ['Vaccn', '#0d9488'],
  ['Provider Pick', '#ea580c'],
  ['PCRL', '#7c3aed'],
  ['UAT', '#db2777'],
];
const DEF_RULES = { login: true, till: '2027-12-31', maint: 'Operational Hub is under maintenance. Please try again later.' };
const STATUS = ['Active', 'Leave', 'Exit'];

const S = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const N = (v) => {
  const x = parseFloat(String(v == null ? '' : v).replace(/[,₹$\s%]/g, ''));
  return isFinite(x) ? x : null;
};
const normId = (s) => {
  s = String(s || '').trim().toLowerCase();
  return /^\d+$/.test(s) ? s.replace(/^0+/, '') : s;
};
const rnd = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, '0')).join('');
const mask = (p) => (p ? String(p).slice(0, 2) + '****' : '');
const pid = (n) => 'p' + String(n).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20);

let tbl = null;
async function tables() {
  if (!tbl)
    tbl = (async () => {
      await q(
        'CREATE TABLE IF NOT EXISTS oh_day (tool TEXT NOT NULL, d TEXT NOT NULL, e TEXT NOT NULL, p TEXT NOT NULL, vol REAL NOT NULL DEFAULT 0, fte REAL NOT NULL DEFAULT 0, PRIMARY KEY (tool, d, e, p))'
      );
      await q(
        'CREATE TABLE IF NOT EXISTS oh_mon (tool TEXT NOT NULL, m TEXT NOT NULL, e TEXT NOT NULL, p TEXT NOT NULL, aud INTEGER, err INTEGER, rate REAL, bia INTEGER, bid INTEGER, cba REAL, cbs TEXT, PRIMARY KEY (tool, m, e, p))'
      );
    })().catch((e) => {
      tbl = null;
      throw e;
    });
  return tbl;
}

export async function oget(t) {
  let h = await kget('oh:' + t.id);
  if (!h) {
    h = {
      procs: DEF_PROCS.map(([n, c]) => ({ id: pid(n), n, c, vt: 0, qt: 98, on: true })),
      people: [],
      roles: DEF_ROLES.slice(),
      acc: JSON.parse(JSON.stringify(DEF_ACC)),
      rules: Object.assign({}, DEF_RULES),
      ann: { on: false, text: '' },
      site: 'Bangalore',
    };
    await kset('oh:' + t.id, h);
  }
  h.procs = h.procs || [];
  h.people = h.people || [];
  h.roles = h.roles && h.roles.length ? h.roles : DEF_ROLES.slice();
  h.acc = h.acc || {};
  h.roles.forEach((r) => {
    h.acc[r] = Object.assign({ rate: 0, bi: 0, e360: 0, xl: 0 }, DEF_ACC[r] || {}, h.acc[r] || {});
  });
  h.rules = Object.assign({}, DEF_RULES, h.rules || {});
  h.ann = h.ann || { on: false, text: '' };
  h.site = h.site || 'Bangalore';
  return h;
}
const oput = (t, h) => kset('oh:' + t.id, h);
const findP = (h, id) => {
  const n = normId(id);
  if (!n) return null;
  return h.people.find((u) => normId(u.e) === n || (u.m && u.m.toLowerCase() === n)) || null;
};
async function ev(t, who, act, res, rows, pc, pw) {
  await q('INSERT INTO cr_ev (tool, who, act, res, rows, pc, pw) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
    t.id,
    S(who, 80).toLowerCase(),
    S(act, 40).toUpperCase(),
    S(res, 300),
    Math.max(0, rows | 0),
    S(pc, 60),
    S(pw, 20),
  ]);
}
const procByName = (h, n) => {
  const k = String(n || '').trim().toLowerCase();
  if (!k) return null;
  return h.procs.find((p) => p.n.toLowerCase() === k || p.id === k) || null;
};

function kidsMap(h) {
  const m = {};
  h.people.forEach((u) => {
    const k = normId(u.to);
    (m[k] = m[k] || []).push(u);
  });
  return m;
}
function below(h, u) {
  const km = kidsMap(h),
    out = [],
    seen = new Set();
  const walk = (x) => {
    const k = normId(x.e);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(x);
    (km[k] || []).forEach(walk);
  };
  walk(u);
  return out;
}
function cleanPerson(h, x, old) {
  const e = S(x.e, 30),
    n = S(x.n, 80);
  if (!e) throw E('EMP ID is needed.');
  if (!n) throw E('Name is needed for ' + e + '.');
  const role = h.roles.find((r) => r.toLowerCase() === String(x.r || '').trim().toLowerCase()) || 'Employee';
  let pr = Array.isArray(x.pr) ? x.pr : [];
  pr = pr
    .map((z) => ({ p: (procByName(h, z.p) || {}).id || '', s: Math.max(0, Math.min(100, N(z.s) == null ? 100 : N(z.s))) }))
    .filter((z) => z.p);
  if (pr.length > 1) {
    const tot = pr.reduce((a, z) => a + z.s, 0) || 1;
    pr.forEach((z) => {
      z.s = Math.round((z.s * 100) / tot);
    });
  } else if (pr.length === 1) pr[0].s = 100;
  return {
    e,
    n,
    m: S(x.m, 30).toLowerCase(),
    r: role,
    to: S(x.to, 30),
    pr,
    site: S(x.site, 40) || h.site,
    sh: S(x.sh, 20) || 'Day',
    st: STATUS.includes(x.st) ? x.st : 'Active',
    off: old ? !!old.off : false,
    ph: old ? old.ph : undefined,
    did: old ? old.did : undefined,
    at: new Date().toISOString(),
  };
}
function loopCheck(h) {
  const by = {};
  h.people.forEach((u) => {
    by[normId(u.e)] = u;
  });
  for (const u of h.people) {
    let x = u,
      n = 0;
    while (x && x.to && n < 60) {
      x = by[normId(x.to)];
      n++;
      if (x === u) throw E('Reports-to loop: ' + u.n + ' (' + u.e + ') ends up under themself.');
    }
  }
}
/* ---------- Control Room panels ---------- */
const SW = (r) => [
  { k: 'login', n: 'Login for users', type: 'on', v: !!r.login, note: 'OFF = maintenance, only Admin can log in' },
  { k: 'maint', n: 'Maintenance message', type: 'text', v: r.maint },
  { k: 'till', n: 'Hub valid till', type: 'date', v: r.till },
];
const pubUser = (u) => ({
  msid: u.e,
  name: u.n,
  id: u.m || '',
  role: u.r,
  active: !u.off && u.st !== 'Exit',
  sheets: [],
  pwSet: !!u.ph,
  pc: u.did ? 'SET' : '',
  st: u.st,
  to: u.to,
});

export async function ohCall(t, a, p) {
  await tables();
  const h = await oget(t);
  const O = await opt();
  switch (a) {
    case 'info':
      return {
        title: t.name,
        ver: { main: t.ver },
        hosted: 1,
        org: 1,
        sheets: {},
        roles: h.roles,
        heads: { main: [] },
        ann: h.ann,
        users: h.people.length,
        keepDays: 0,
        logDays: O.evDays,
        features: ['users', 'loudspeaker', 'logs'],
        keyLabel: 'EMP ID',
        idLabel: 'MSID',
        noPc: 1,
        firstPw: 'set by the person at first login',
        ufields: [
          { k: 'st', n: 'STATUS' },
          { k: 'to', n: 'REPORTS TO' },
        ],
        userNote:
          'Login = MSID (or EMP ID) + own password. First login sets the password. Full people list, tree and data: 🌐 ORG & SETTINGS.',
        sw: SW(h.rules),
      };
    case 'users':
      return h.people.map(pubUser);
    case 'saveUser': {
      const x = p.user || {};
      const old = p.old ? findP(h, p.old) : null;
      if (p.isNew && findP(h, x.msid)) throw E('This EMP ID is already in the list.');
      const base = old ? Object.assign({}, old) : { pr: [], to: '', sh: 'Day', st: 'Active' };
      const np = cleanPerson(
        h,
        Object.assign(base, {
          e: x.msid || (old && old.e),
          n: x.name,
          m: x.id,
          r: x.role,
          pr: (old ? old.pr : []).map((z) => ({ p: z.p, s: z.s })),
        }),
        old
      );
      np.off = x.active === undefined ? (old ? !!old.off : false) : !x.active;
      if (old) Object.assign(old, np);
      else h.people.push(np);
      await oput(t, h);
      return {};
    }
    case 'removeUser': {
      const u = findP(h, p.msid);
      if (u) {
        h.people = h.people.filter((x) => x !== u);
        await oput(t, h);
      }
      return {};
    }
    case 'resetPw': {
      const u = findP(h, p.msid);
      if (u) {
        delete u.ph;
        delete u.did;
        await oput(t, h);
      }
      return {};
    }
    case 'resetPc': {
      const u = findP(h, p.msid);
      if (u) {
        delete u.did;
        await oput(t, h);
      }
      return {};
    }
    case 'resetAllPc': {
      h.people.forEach((u) => {
        delete u.did;
      });
      await oput(t, h);
      return {};
    }
    case 'trial':
      return await trialData(t, h);
    case 'setAnn':
      h.ann = { on: !!p.on, text: S(p.text, 2000), at: new Date().toISOString() };
      await oput(t, h);
      return {};
    case 'setOpts': {
      const x = p.sw || {};
      const r = h.rules;
      for (const d of SW(r)) {
        if (!(d.k in x)) continue;
        const v = x[d.k];
        if (d.type === 'on') r[d.k] = !!v;
        else if (d.type === 'date') {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) throw E(d.n + ': choose a date');
          r[d.k] = v;
        } else r[d.k] = S(v, 300);
      }
      await oput(t, h);
      return {};
    }
    case 'logs': {
      const r = await q(
        "SELECT at, who, act, res FROM cr_ev WHERE tool = $1 AND act = ANY($2::text[]) AND at > now() - ($3::int * interval '1 day') ORDER BY id DESC LIMIT 5000",
        [t.id, LOGIN_ACTS, O.evDays || 30]
      );
      return r.map((x) => ({ at: x.at, u: x.who, a: x.act, d: x.res }));
    }
    case 'server':
      return { idx: {}, bk: {}, rs: {}, keepDays: 0, cfgBytes: JSON.stringify(h).length };
    case 'stats':
      return { d: p.d || '', users: h.people.length, sheets: {}, month: {} };
    case 'range':
      return { days: [], heads: [], expected: [] };
    case 'day':
      return { ent: {}, leave: {}, expected: [] };

    /* ---- 🌐 ORG & SETTINGS ---- */
    case 'orgGet': {
      const [dm, mm] = await Promise.all([
        q(
          "SELECT to_char(d, 'YYYY-MM') AS m, count(*)::int AS n, count(DISTINCT e)::int AS u, min(d)::text AS a, max(d)::text AS b FROM oh_day WHERE tool = $1 GROUP BY 1 ORDER BY 1 DESC",
          [t.id]
        ),
        q('SELECT m, count(*)::int AS n, count(DISTINCT e)::int AS u FROM oh_mon WHERE tool = $1 GROUP BY 1 ORDER BY 1 DESC', [t.id]),
      ]);
      return {
        procs: h.procs,
        people: h.people.map((u) => Object.assign({}, u, { ph: undefined, did: undefined, pwSet: !!u.ph, pcSet: !!u.did })),
        roles: h.roles,
        acc: h.acc,
        site: h.site,
        days: dm,
        mons: mm,
      };
    }
    case 'orgSet': {
      if (Array.isArray(p.roles)) {
        const r = p.roles.map((x) => S(x, 30)).filter(Boolean);
        if (r.length < 2) throw E('Keep at least 2 levels.');
        if (new Set(r.map((x) => x.toLowerCase())).size !== r.length) throw E('Level names must be different.');
        h.roles = r;
      }
      if (p.acc && typeof p.acc === 'object') {
        for (const r of h.roles) {
          const x = p.acc[r] || {};
          h.acc[r] = { rate: x.rate ? 1 : 0, bi: x.bi ? 1 : 0, e360: x.e360 ? 1 : 0, xl: x.xl ? 1 : 0 };
        }
      }
      if (Array.isArray(p.procs)) {
        const seen = new Set();
        h.procs = p.procs.slice(0, 200).map((x) => {
          const n = S(x.n, 50);
          if (!n) throw E('Process name is needed.');
          const id = S(x.id, 30) || pid(n);
          if (seen.has(n.toLowerCase())) throw E('Process "' + n + '" is twice.');
          seen.add(n.toLowerCase());
          return {
            id,
            n,
            c: /^#[0-9a-f]{6}$/i.test(x.c || '') ? x.c : '#2563eb',
            vt: Math.max(0, N(x.vt) || 0),
            qt: Math.max(0, Math.min(100, N(x.qt) == null ? 98 : N(x.qt))),
            on: x.on !== false,
          };
        });
      }
      if (p.site !== undefined) h.site = S(p.site, 40) || 'Bangalore';
      h.people.forEach((u) => {
        if (!h.roles.includes(u.r)) u.r = h.roles[h.roles.length - 1];
      });
      await oput(t, h);
      return {};
    }
    case 'personSave': {
      const x = p.person || {};
      const old = p.old ? findP(h, p.old) : null;
      const dup = findP(h, x.e);
      if (!old && dup) throw E('EMP ID ' + x.e + ' is already in the list.');
      if (old && dup && dup !== old) throw E('EMP ID ' + x.e + ' is used by ' + dup.n + '.');
      const np = cleanPerson(h, x, old);
      if (normId(np.to) === normId(np.e)) throw E('A person cannot report to themself.');
      if (old) {
        const oe = old.e;
        Object.assign(old, np);
        if (normId(oe) !== normId(np.e))
          h.people.forEach((u) => {
            if (normId(u.to) === normId(oe)) u.to = np.e;
          });
      } else h.people.push(np);
      loopCheck(h);
      await oput(t, h);
      return {};
    }
    case 'personDel': {
      const u = findP(h, p.e);
      if (!u) return {};
      const kids = h.people.filter((x) => normId(x.to) === normId(u.e));
      if (kids.length && !p.force) throw E(u.n + ' has ' + kids.length + ' people reporting. Move them first.');
      h.people = h.people.filter((x) => x !== u);
      await oput(t, h);
      return {};
    }
    case 'import':
      return importRows(t, h, p);
    case 'dataDel': {
      if (p.kind === 'day') {
        await q("DELETE FROM oh_day WHERE tool = $1 AND to_char(d, 'YYYY-MM') = $2", [t.id, S(p.m, 7)]);
        await ev(t, 'aranja14', 'DATA DELETE', 'Daily · ' + S(p.m, 7), 0);
        return {};
      }
      if (p.kind === 'mon') {
        await q('DELETE FROM oh_mon WHERE tool = $1 AND m = $2', [t.id, S(p.m, 7)]);
        await ev(t, 'aranja14', 'DATA DELETE', 'Monthly · ' + S(p.m, 7), 0);
        return {};
      }
      throw E('Unknown data type');
    }
    case 'dataXl': {
      const m = S(p.m, 7);
      if (!/^\d{4}-\d{2}$/.test(m)) throw E('Pick a month');
      const [d, mo] = await Promise.all([
        q("SELECT d::text AS d, e, p, vol::float AS vol, fte::float AS fte FROM oh_day WHERE tool = $1 AND to_char(d, 'YYYY-MM') = $2 ORDER BY d, e", [
          t.id,
          m,
        ]),
        q('SELECT m, e, p, aud, err, rate::float AS rate, bia, bid, cba::float AS cba, cbs FROM oh_mon WHERE tool = $1 AND m = $2 ORDER BY e', [
          t.id,
          m,
        ]),
      ]);
      return { days: d, mons: mo };
    }
    default:
      return {};
  }
}
/* ---------- import ---------- */
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function toDate(v) {
  v = String(v || '').trim();
  let m;
  if ((m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return iso(+m[1], +m[2], +m[3]);
  if ((m = v.match(/^(\d{1,2})[\/\-. ]([A-Za-z]{3})[A-Za-z]*[\/\-. ](\d{2,4})$/)))
    return iso(yy(m[3]), MON[m[2].toLowerCase()], +m[1]);
  if ((m = v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/))) {
    const a = +m[1],
      b = +m[2];
    return a > 12 ? iso(yy(m[3]), b, a) : b > 12 ? iso(yy(m[3]), a, b) : iso(yy(m[3]), b, a);
  }
  if (/^\d{5}$/.test(v)) {
    const d = new Date(Date.UTC(1899, 11, 30) + +v * 86400000);
    return d.toISOString().slice(0, 10);
  }
  return null;
}
function toMonth(v) {
  v = String(v || '').trim();
  let m;
  if ((m = v.match(/^(\d{4})-(\d{1,2})$/))) return m[1] + '-' + String(+m[2]).padStart(2, '0');
  if ((m = v.match(/^([A-Za-z]{3})[A-Za-z]*[\s\-\/']*(\d{2,4})$/)) && MON[m[1].toLowerCase()])
    return yy(m[2]) + '-' + String(MON[m[1].toLowerCase()]).padStart(2, '0');
  const d = toDate(v);
  return d ? d.slice(0, 7) : null;
}
const yy = (s) => {
  s = +s;
  return s < 100 ? 2000 + s : s;
};
function iso(y, mo, d) {
  if (!y || !mo || !d || mo > 12 || d > 31) return null;
  const x = new Date(Date.UTC(y, mo - 1, d));
  return x.getUTCMonth() === mo - 1 ? x.toISOString().slice(0, 10) : null;
}
const col = (hd, ...names) => {
  const H = hd.map((x) => String(x || '').trim().toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim());
  for (const n of names) {
    const i = H.indexOf(n);
    if (i >= 0) return i;
  }
  return -1;
};

async function importRows(t, h, p, lim) {
  const WHO = lim ? lim.who : 'aranja14';
  if (lim && p.mode === 'rep') throw E('Replace is only for the admin. Use Update or Only new.');
  const kind = p.kind,
    mode = ['upd', 'new', 'rep'].includes(p.mode) ? p.mode : 'upd',
    dry = !!p.dry;
  const rows = Array.isArray(p.rows) ? p.rows.slice(0, 20001) : [];
  if (rows.length < 2) throw E('Paste the heading row and at least one data row.');
  const hd = rows[0],
    body = rows.slice(1).filter((r) => Array.isArray(r) && r.some((c) => String(c || '').trim() !== ''));
  const err = [];
  const bad = (i, m) => {
    if (err.length < 200) err.push({ row: i + 2, m });
  };

  if (kind === 'people') {
    const ci = {
      e: col(hd, 'emp id', 'empid', 'employee id', 'emp no'),
      n: col(hd, 'name', 'employee name', 'full name'),
      m: col(hd, 'msid'),
      r: col(hd, 'role', 'level'),
      to: col(hd, 'reports to', 'reports to emp id', 'manager emp id', 'reporting to'),
      pr: col(hd, 'process', 'processes'),
      s: col(hd, 'split %', 'split', 'split%'),
      site: col(hd, 'site', 'location'),
      sh: col(hd, 'shift'),
      st: col(hd, 'status'),
    };
    if (ci.e < 0 || ci.n < 0) throw E('Heading row must have "EMP ID" and "Name" (download the People template).');
    const list = [];
    const seen = new Set();
    body.forEach((r, i) => {
      const g = (k) => (ci[k] >= 0 ? String(r[ci[k]] == null ? '' : r[ci[k]]).trim() : '');
      const e = g('e');
      if (!e) return bad(i, 'EMP ID empty');
      if (seen.has(normId(e))) return bad(i, 'EMP ID ' + e + ' repeated in the paste');
      seen.add(normId(e));
      const ps = g('pr')
        .split(/[;|,\/]+/)
        .map((x) => x.trim())
        .filter(Boolean),
        ss = g('s')
          .split(/[;|,\/]+/)
          .map((x) => x.trim());
      const unknown = ps.filter((x) => !procByName(h, x));
      if (unknown.length) return bad(i, 'Process not in list: ' + unknown.join(', ') + ' (add it in Processes first)');
      const rl = g('r');
      if (rl && !h.roles.some((x) => x.toLowerCase() === rl.toLowerCase()))
        return bad(i, 'Role "' + rl + '" is not a level (' + h.roles.join(' / ') + ')');
      const stv = g('st');
      const st = STATUS.find((x) => x.toLowerCase() === stv.toLowerCase()) || 'Active';
      if (lim) {
        const old = findP(h, e);
        if (old ? !lim.es.has(normId(old.e)) : !lim.es.has(normId(g('to'))))
          return bad(i, old ? e + ' is not in your team' : 'Reports to must be someone in your team');
        if (old && normId(old.e) === lim.self) return bad(i, 'You cannot change your own row');
      }
      try {
        list.push(
          cleanPerson(
            h,
            {
              e,
              n: g('n'),
              m: g('m'),
              r: rl,
              to: g('to'),
              pr: ps.map((x, k) => ({ p: x, s: ss[k] })),
              site: g('site'),
              sh: g('sh'),
              st,
            },
            findP(h, e)
          )
        );
      } catch (x) {
        bad(i, x.message);
      }
    });
    let add = 0,
      upd = 0,
      skip = 0;
    const next = mode === 'rep' ? [] : h.people.slice();
    for (const np of list) {
      const old = mode === 'rep' ? h.people.find((u) => normId(u.e) === normId(np.e)) : findP(h, np.e);
      if (old && mode === 'new') {
        skip++;
        continue;
      }
      if (old) {
        np.ph = old.ph;
        np.off = old.off;
        np.did = old.did;
      }
      const i = next.findIndex((u) => normId(u.e) === normId(np.e));
      if (i >= 0) {
        next[i] = np;
        upd++;
      } else {
        next.push(np);
        old ? upd++ : add++;
      }
    }
    const known = new Set(next.map((u) => normId(u.e)));
    const warn = [];
    next.forEach((u) => {
      if (u.to && !known.has(normId(u.to)) && warn.length < 200)
        warn.push(u.n + ' (' + u.e + ') reports to ' + u.to + ', who is not in People yet');
    });
    const res = {
      add,
      upd,
      skip,
      err,
      warn,
      removed: mode === 'rep' ? h.people.filter((u) => !known.has(normId(u.e))).length : 0,
      total: next.length,
    };
    if (dry) return res;
    const keep = h.people;
    h.people = next;
    try {
      loopCheck(h);
    } catch (x) {
      h.people = keep;
      throw x;
    }
    await oput(t, h);
    await ev(t, WHO, 'PEOPLE IMPORT', mode + ' · +' + add + ' · ' + upd + ' updated', add + upd);
    return res;
  }

  if (kind === 'day') {
    const ci = {
      d: col(hd, 'date', 'day'),
      e: col(hd, 'emp id', 'empid', 'employee id', 'msid'),
      p: col(hd, 'process'),
      v: col(hd, 'volume', 'vol', 'count', 'production'),
      f: col(hd, 'fte', 'fte hours', 'hours'),
    };
    if (ci.d < 0 || ci.e < 0 || ci.v < 0)
      throw E('Heading row must have "Date", "EMP ID" and "Volume" (download the Daily Productivity template).');
    const isHours = ci.f >= 0 && /hour/i.test(String(hd[ci.f]));
    const D = [],
      E2 = [],
      P = [],
      V = [],
      F = [];
    const seen = new Set();
    body.forEach((r, i) => {
      const d = toDate(r[ci.d]);
      if (!d) return bad(i, 'Date not understood: ' + r[ci.d]);
      const u = findP(h, r[ci.e]);
      if (!u) return bad(i, 'EMP ID / MSID not in People: ' + r[ci.e]);
      let pr = ci.p >= 0 ? procByName(h, r[ci.p]) : null;
      if (ci.p >= 0 && String(r[ci.p] || '').trim() && !pr) return bad(i, 'Process not in list: ' + r[ci.p]);
      if (!pr) {
        if (u.pr.length === 1) pr = { id: u.pr[0].p };
        else return bad(i, u.n + ' is in ' + (u.pr.length ? 'more than one' : 'no') + ' process — fill the Process column');
      }
      if (lim && (!lim.es.has(normId(u.e)) || (lim.ps && !lim.ps.has(pr.id))))
        return bad(
          i,
          lim.es.has(normId(u.e))
            ? 'Process ' + ((h.procs.find((x) => x.id === pr.id) || {}).n || '') + ' is not yours'
            : u.n + ' is not in your team'
        );
      const v = N(r[ci.v]);
      if (v == null || v < 0) return bad(i, 'Volume is not a number');
      let f = ci.f >= 0 ? N(r[ci.f]) : 1;
      if (f == null) f = 1;
      if (isHours) f = f / 8;
      if (f < 0 || f > 3) return bad(i, 'FTE looks wrong: ' + r[ci.f]);
      const k = d + '|' + u.e + '|' + pr.id;
      if (seen.has(k)) return bad(i, 'Same date + EMP ID + process twice');
      seen.add(k);
      D.push(d);
      E2.push(u.e);
      P.push(pr.id);
      V.push(v);
      F.push(f);
    });
    if (!D.length) return { add: 0, upd: 0, skip: 0, err };
    const ex = await q(
      'SELECT d::text AS d, e, p FROM oh_day WHERE tool = $1 AND (d, e, p) IN (SELECT * FROM unnest($2::date[], $3::text[], $4::text[]))',
      [t.id, D, E2, P]
    );
    const exs = new Set(ex.map((x) => x.d + '|' + x.e + '|' + x.p));
    const upd = D.filter((d, i) => exs.has(d + '|' + E2[i] + '|' + P[i])).length;
    const months = [...new Set(D.map((d) => d.slice(0, 7)))];
    const res = { add: D.length - upd, upd: mode === 'new' ? 0 : upd, skip: mode === 'new' ? upd : 0, err, months };
    if (mode === 'rep') {
      const old = await q('SELECT count(*)::int AS n FROM oh_day WHERE tool = $1 AND d = ANY($2::date[])', [
        t.id,
        [...new Set(D)],
      ]);
      res.removed = Math.max(0, old[0].n - upd);
    }
    if (dry) return res;
    if (mode === 'rep') await q('DELETE FROM oh_day WHERE tool = $1 AND d = ANY($2::date[])', [t.id, [...new Set(D)]]);
    await q(
      'INSERT INTO oh_day (tool, d, e, p, vol, fte) SELECT $1, * FROM unnest($2::date[], $3::text[], $4::text[], $5::numeric[], $6::numeric[]) ' +
        (mode === 'new'
          ? 'ON CONFLICT DO NOTHING'
          : 'ON CONFLICT (tool, d, e, p) DO UPDATE SET vol = EXCLUDED.vol, fte = EXCLUDED.fte'),
      [t.id, D, E2, P, V, F]
    );
    await ev(t, WHO, 'DAILY IMPORT', mode + ' · ' + months.join(', '), D.length);
    return res;
  }
  if (kind === 'mon') {
    const ci = {
      m: col(hd, 'month'),
      e: col(hd, 'emp id', 'empid', 'employee id', 'msid'),
      p: col(hd, 'process'),
      a: col(hd, 'audited', 'audit', 'audited count'),
      x: col(hd, 'errors', 'error', 'error count'),
      r: col(hd, 'rating', 'monthly rating', 'stars'),
      ba: col(hd, 'bi active', 'bright ideas active'),
      bd: col(hd, 'bi completed', 'bright ideas completed', 'bi done'),
      c: col(hd, 'cba', 'cba value', 'cba ₹', 'cba inr', 'cost benefit'),
      cs: col(hd, 'cba status'),
    };
    if (ci.m < 0 || ci.e < 0) throw E('Heading row must have "Month" and "EMP ID" (download the Monthly template).');
    const R = [];
    const seen = new Set();
    body.forEach((r, i) => {
      const m = toMonth(r[ci.m]);
      if (!m) return bad(i, 'Month not understood: ' + r[ci.m]);
      const u = findP(h, r[ci.e]);
      if (!u) return bad(i, 'EMP ID / MSID not in People: ' + r[ci.e]);
      let pr = '';
      if (ci.p >= 0 && String(r[ci.p] || '').trim()) {
        const x = procByName(h, r[ci.p]);
        if (!x) return bad(i, 'Process not in list: ' + r[ci.p]);
        pr = x.id;
      } else if (u.pr.length === 1) pr = u.pr[0].p;
      if (lim && (!lim.es.has(normId(u.e)) || (lim.ps && !lim.ps.has(pr))))
        return bad(i, lim.es.has(normId(u.e)) ? 'Fill a Process that is yours' : u.n + ' is not in your team');
      const g = (k) => (ci[k] >= 0 ? N(r[ci[k]]) : null);
      const rate = g('r');
      if (rate != null && (rate < 0 || rate > 5)) return bad(i, 'Rating must be 0 to 5');
      const aud = g('a'),
        er = g('x');
      if (aud != null && er != null && er > aud) return bad(i, 'Errors are more than audited');
      const k = m + '|' + u.e + '|' + pr;
      if (seen.has(k)) return bad(i, 'Same month + EMP ID + process twice');
      seen.add(k);
      R.push([
        m,
        u.e,
        pr,
        aud == null ? null : Math.round(aud),
        er == null ? null : Math.round(er),
        rate,
        g('ba') == null ? null : Math.round(g('ba')),
        g('bd') == null ? null : Math.round(g('bd')),
        g('c'),
        ci.cs >= 0 ? S(r[ci.cs], 30) : null,
      ]);
    });
    if (!R.length) return { add: 0, upd: 0, skip: 0, err };
    const col2 = (j) => R.map((x) => x[j]);
    const ex = await q(
      'SELECT m, e, p FROM oh_mon WHERE tool = $1 AND (m, e, p) IN (SELECT * FROM unnest($2::text[], $3::text[], $4::text[]))',
      [t.id, col2(0), col2(1), col2(2)]
    );
    const exs = new Set(ex.map((x) => x.m + '|' + x.e + '|' + x.p));
    const upd = R.filter((x) => exs.has(x[0] + '|' + x[1] + '|' + x[2])).length;
    const months = [...new Set(col2(0))];
    const res = { add: R.length - upd, upd: mode === 'new' ? 0 : upd, skip: mode === 'new' ? upd : 0, err, months };
    if (mode === 'rep') {
      const old = await q('SELECT count(*)::int AS n FROM oh_mon WHERE tool = $1 AND m = ANY($2::text[])', [t.id, months]);
      res.removed = Math.max(0, old[0].n - upd);
    }
    if (dry) return res;
    if (mode === 'rep') await q('DELETE FROM oh_mon WHERE tool = $1 AND m = ANY($2::text[])', [t.id, months]);
    await q(
      'INSERT INTO oh_mon (tool, m, e, p, aud, err, rate, bia, bid, cba, cbs) SELECT $1, * FROM unnest($2::text[], $3::text[], $4::text[], $5::int[], $6::int[], $7::numeric[], $8::int[], $9::int[], $10::numeric[], $11::text[]) ' +
        (mode === 'new'
          ? 'ON CONFLICT DO NOTHING'
          : 'ON CONFLICT (tool, m, e, p) DO UPDATE SET aud = coalesce(EXCLUDED.aud, oh_mon.aud), err = coalesce(EXCLUDED.err, oh_mon.err), rate = coalesce(EXCLUDED.rate, oh_mon.rate), bia = coalesce(EXCLUDED.bia, oh_mon.bia), bid = coalesce(EXCLUDED.bid, oh_mon.bid), cba = coalesce(EXCLUDED.cba, oh_mon.cba), cbs = coalesce(EXCLUDED.cbs, oh_mon.cbs)'),
      [t.id, col2(0), col2(1), col2(2), col2(3), col2(4), col2(5), col2(6), col2(7), col2(8), col2(9)]
    );
    await ev(t, WHO, 'MONTHLY IMPORT', mode + ' · ' + months.join(', '), R.length);
    return res;
  }
  throw E('Unknown template');
}

/* ---------- Operational Hub page (VIEW ONLY) ---------- */
const OH_LOCK_SEC = 30 * 60;
const tillOver = (r) => {
  const d = new Date((r.till || '2099-12-31') + 'T23:59:59+05:30');
  return !isNaN(d) && Date.now() > d.getTime();
};
const meOf = (u, admin) =>
  admin ? { e: 'ADMIN', n: 'Admin', m: 'aranja14', r: 'Admin', admin: 1 } : { e: u.e, n: u.n, m: u.m, r: u.r, admin: 0 };
const accOf = (h, u, admin) =>
  admin ? { rate: 1, bi: 1, e360: 1, xl: 1 } : h.acc[u.r] || { rate: 0, bi: 0, e360: 0, xl: 0 };

async function sess(t, h, tok) {
  const s = tok ? await kget('ohs:' + tok) : null;
  if (!s || s.tool !== t.id) throw E('Please log in again.', 401);
  if (s.admin) return { s, u: null, admin: true };
  const u = findP(h, s.e);
  if (!u || u.off || u.st === 'Exit') {
    await kdel('ohs:' + tok);
    throw E('Your access is switched off by admin.', 401);
  }
  if (!h.rules.login) {
    await kdel('ohs:' + tok);
    throw E(h.rules.maint || 'Operational Hub is under maintenance.', 401);
  }
  return { s, u, admin: false };
}

export async function ohPub(t, a, p, ip) {
  await tables();
  const h = await oget(t);
  if (a === 'boot')
    return {
      name: t.name,
      ver: t.ver,
      site: h.site,
      rules: { login: !!h.rules.login, till: h.rules.till, maint: h.rules.maint },
      ann: h.ann && h.ann.on ? h.ann.text : '',
      users: h.people.length,
    };

  if (a === 'login') {
    const id = S(p.id, 60),
      pw = String(p.pw || '').slice(0, 100),
      pc = S(p.pc, 60),
      did = S(p.did, 120),
      n = normId(id);
    if (!id || !pw) throw E('Enter MSID / EMP ID and password.');
    const fk = 'ohf:' + t.id + ':' + n;
    const f = (await kget(fk)) || 0;
    if (f >= 8) {
      await ev(t, id, 'LOGIN BLOCKED', 'too many wrong tries · 30 min', 0, pc);
      throw E('Too many wrong tries. Wait 30 minutes.');
    }
    const fail = async (act, msg, res, p2) => {
      await kset(fk, f + 1, OH_LOCK_SEC);
      await ev(t, id, act, res, 0, pc, p2);
      throw E(msg);
    };
    let u = null,
      admin = false,
      first = 0;
    if (ADMIN_IDS.includes(n)) {
      const o = await kget('owner');
      if (!o || (await hash(pw)) !== o.h)
        await fail('WRONG PASSWORD', 'Wrong admin password.', 'admin · Control Room password', mask(pw));
      admin = true;
    } else {
      u = findP(h, id);
      if (!u) await fail('WRONG ID', 'This ID is not in Operational Hub. Ask Admin.', 'ID not in list');
      const deny = async (msg) => {
        await ev(t, u.m || u.e, 'ACCESS DENIED', u.n + ' · ' + msg, 0, pc);
        throw E(msg);
      };
      if (u.off || u.st === 'Exit') await deny('Your access is switched off by admin.');
      if (!h.rules.login) await deny(h.rules.maint || 'Operational Hub is under maintenance. Please try later.');
      if (tillOver(h.rules)) await deny('This portal has expired (' + h.rules.till + ').');
      if (!u.ph) {
        if (pw.length < 6) throw E('First login: choose a password (at least 6 characters).');
        u.ph = await hash('OH|' + normId(u.e) + '|' + pw);
        first = 1;
        await ev(t, u.m || u.e, 'PASSWORD SET', u.n + ' · first login', 0, pc);
      } else {
        if ((await hash('OH|' + normId(u.e) + '|' + pw)) !== u.ph)
          await fail('WRONG PASSWORD', 'Wrong password.', u.n, mask(pw));
      }
      if (did) {
        if (u.did && u.did !== did) await deny('Locked to another browser/PC. Ask Admin to reset PC.');
        if (!u.did) {
          u.did = did;
          u.didAt = Date.now();
        }
      }
      await oput(t, h);
    }
    await kdel(fk);
    const tok = rnd(24);
    await kset('ohs:' + tok, { tool: t.id, e: admin ? 'admin' : u.e, admin, at: Date.now() }, p.rem ? 30 * 86400 : 12 * 3600);
    await ev(t, admin ? 'aranja14' : u.m || u.e, 'LOGIN', admin ? 'Admin' : u.e + ' · ' + u.n + ' · ' + u.r, 0, pc);
    return { t: tok, first, me: meOf(u, admin) };
  }

  if (a === 'view') {
    const { u, admin } = await sess(t, h, p.t);
    const acc = accOf(h, u, admin);
    const ppl = admin ? h.people.slice() : below(h, u);
    const ids = ppl.map((x) => x.e);
    const y = Math.max(2020, Math.min(2100, parseInt(p.y, 10) || new Date().getFullYear()));
    const from = y - 1 + '-10',
      to = y + '-12';
    const [dm, mo] = await Promise.all([
      q(
        "SELECT to_char(d, 'YYYY-MM') AS m, e, p, sum(vol)::float AS vol, sum(fte)::float AS fte, count(*)::int AS n FROM oh_day WHERE tool = $1 AND e = ANY($2::text[]) AND substr(d, 1, 7) >= $3 AND substr(d, 1, 7) <= $4 GROUP BY 1, 2, 3",
        [t.id, ids, from, to]
      ),
      q('SELECT m, e, p, aud, err, rate::float AS rate, bia, bid, cba::float AS cba, cbs FROM oh_mon WHERE tool = $1 AND e = ANY($2::text[]) AND m >= $3 AND m <= $4', [
        t.id,
        ids,
        from,
        to,
      ]),
    ]);
    const mon = mo.map((x) => ({
      m: x.m,
      e: x.e,
      p: x.p,
      aud: x.aud,
      err: x.err,
      rate: acc.rate ? x.rate : null,
      bia: acc.bi ? x.bia : null,
      bid: acc.bi ? x.bid : null,
      cba: acc.bi ? x.cba : null,
      cbs: acc.bi ? x.cbs : null,
    }));
    const last = await q('SELECT max(d)::text AS d FROM oh_day WHERE tool = $1 AND e = ANY($2::text[])', [t.id, ids]);
    return {
      me: meOf(u, admin),
      acc,
      roles: h.roles,
      site: h.site,
      ann: h.ann && h.ann.on ? h.ann.text : '',
      y,
      last: last[0] ? last[0].d : null,
      procs: h.procs.filter((x) => x.on !== false).map((x) => ({ id: x.id, n: x.n, c: x.c, vt: x.vt, qt: x.qt })),
      people: ppl.map((x) => ({ e: x.e, n: x.n, m: x.m, r: x.r, to: x.to, pr: x.pr, sh: x.sh, st: x.st, site: x.site })),
      dm,
      mon,
    };
  }
  if (a === 'days') {
    const { u, admin } = await sess(t, h, p.t);
    const acc = accOf(h, u, admin);
    const m = S(p.m, 7);
    if (!/^\d{4}-\d{2}$/.test(m)) throw E('Pick a month');
    const ppl = admin ? h.people : below(h, u);
    const want = (Array.isArray(p.e) ? p.e : [p.e]).map(String);
    const ok = ppl.filter((x) => want.includes(x.e)).map((x) => x.e);
    if (want.length === 1 && !ok.length) throw E('You cannot see this person.');
    if (!admin && !acc.e360 && !(ok.length === 1 && normId(ok[0]) === normId(u.e)))
      throw E('Employee details are not switched on for your role.');
    return await q(
      "SELECT d::text AS d, e, p, vol::float AS vol, fte::float AS fte FROM oh_day WHERE tool = $1 AND e = ANY($2::text[]) AND to_char(d, 'YYYY-MM') = $3 ORDER BY d",
      [t.id, ok, m]
    );
  }

  if (a === 'xl') {
    const { u, admin } = await sess(t, h, p.t);
    if (!accOf(h, u, admin).xl) throw E('Excel export is not switched on for your role.');
    await ev(t, admin ? 'aranja14' : u.m || u.e, 'EXPORT', S(p.what, 120), 0, S(p.pc, 60));
    return {};
  }

  if (a === 'ed' || a === 'edDump' || a === 'edProcs' || a === 'edLog' || a === 'edTrial') {
    const { u, admin } = await sess(t, h, p.t);
    const lv = admin ? 'Admin' : u.r;
    const head = admin || ['Director', 'Head'].includes(lv),
      mgr = lv === 'Manager';
    if (!head && !mgr) throw E('Editing is only for the Head and Managers.');
    const set = admin ? null : below(h, u);
    const es = set ? new Set(set.map((x) => normId(x.e))) : null;
    const myPs = mgr ? new Set((u.pr || []).map((z) => z.p)) : null;
    const who = admin ? 'aranja14' : (u.m || u.e) + ' · ' + u.n;
    if (a === 'ed')
      return {
        lv,
        head,
        mgr,
        procs: h.procs,
        roles: h.roles,
        myProcs: myPs ? [...myPs] : h.procs.map((x) => x.id),
        people: (set || h.people).map((x) => Object.assign({}, x, { ph: undefined, did: undefined })),
      };
    if (a === 'edDump') {
      const kind = p.kind;
      if (kind === 'people' && !head) throw E('Only the Head can change People.');
      if (!['people', 'day', 'mon'].includes(kind)) throw E('Unknown template');
      return await importRows(t, h, p, admin ? null : { es, ps: myPs, who, self: normId(u.e) });
    }
    if (a === 'edProcs') {
      if (!head) throw E('Only the Head can change processes.');
      const seen = new Set();
      h.procs = (Array.isArray(p.procs) ? p.procs : []).slice(0, 200).map((x) => {
        const n = S(x.n, 50);
        if (!n) throw E('Process name is needed.');
        if (seen.has(n.toLowerCase())) throw E('Process "' + n + '" is twice.');
        seen.add(n.toLowerCase());
        return {
          id: S(x.id, 30) || pid(n),
          n,
          c: /^#[0-9a-f]{6}$/i.test(x.c || '') ? x.c : '#2563eb',
          vt: Math.max(0, N(x.vt) || 0),
          qt: Math.max(0, Math.min(100, N(x.qt) == null ? 98 : N(x.qt))),
          on: x.on !== false,
        };
      });
      await oput(t, h);
      await ev(t, who, 'PROCESSES', h.procs.length + ' processes saved', h.procs.length);
      return {};
    }
    if (a === 'edLog') {
      if (!head) throw E('Only the Head can see the activity log.');
      const r = await q("SELECT at, who, act, res, rows FROM cr_ev WHERE tool = $1 AND at > now() - interval '30 days' ORDER BY id DESC LIMIT 400", [
        t.id,
      ]);
      return r.map((x) => ({ at: x.at, u: x.who, a: x.act, d: x.res, n: x.rows }));
    }
    if (a === 'edTrial') {
      if (!admin) throw E('Only the admin can load trial data.');
      return await trialData(t, h);
    }
  }

  if (a === 'pw') {
    const { u, admin } = await sess(t, h, p.t);
    if (admin) throw E('Admin password is the Control Room password.');
    if ((await hash('OH|' + normId(u.e) + '|' + String(p.old || ''))) !== u.ph) throw E('Current password is wrong.');
    if (String(p.nw || '').length < 6) throw E('Use at least 6 characters.');
    u.ph = await hash('OH|' + normId(u.e) + '|' + String(p.nw));
    await oput(t, h);
    await ev(t, u.m || u.e, 'PASSWORD SET', u.n + ' · changed', 0, S(p.pc, 60));
    return {};
  }

  if (a === 'out') {
    try {
      const { u, admin } = await sess(t, h, p.t);
      await ev(t, admin ? 'aranja14' : u.m || u.e, 'LOGOUT', admin ? 'Admin' : u.n, 0, S(p.pc, 60));
    } catch (e) {}
    if (p.t) await kdel('ohs:' + p.t);
    return {};
  }
  throw E('Unknown action');
}

/* ---------- trial data ---------- */
async function trialData(t, h) {
  const PN = [
    ['Vaccn', '#0d9488', 180],
    ['Provider Pick', '#ea580c', 140],
    ['PCRL', '#7c3aed', 95],
    ['UAT', '#db2777', 60],
    ['Cosmos', '#2563eb', 120],
    ['Ancillary', '#16a34a', 110],
    ['Repricing', '#b45309', 150],
    ['DBM', '#0891b2', 130],
    ['PCIS', '#9333ea', 100],
    ['Outreach', '#e11d48', 85],
  ];
  h.procs = PN.map(([n, c, vt]) => ({ id: pid(n), n, c, vt, qt: 98, on: true }));
  const MG = [
    ['Long', 0],
    ['Mayur', 0],
    ['Vinesh', 1],
    ['Harish', 1],
    ['Nuthan', 4],
    ['Sanketh', 2],
    ['Yogi', 3],
    ['Ravi Kumar', 5],
    ['Meena Rao', 6],
    ['Arjun Shetty', 7],
  ];
  const FN = [
    'Aarav', 'Diya', 'Kiran', 'Sneha', 'Rahul', 'Pooja', 'Vikram', 'Anjali', 'Rohit', 'Kavya',
    'Suresh', 'Divya', 'Manoj', 'Lakshmi', 'Naveen', 'Priya', 'Ganesh', 'Shruti', 'Ajay', 'Nisha',
  ];
  const LN = ['Reddy', 'Gowda', 'Nair', 'Iyer', 'Rao', 'Shetty', 'Kumar', 'Hegde', 'Pillai', 'Menon'];
  const P = [];
  let n = 1;
  const add = (name, r, to, pr) => {
    const e = String(900000 + n++);
    P.push({
      e,
      n: name,
      m: (name.split(' ')[0].slice(0, 6) + e.slice(-2)).toLowerCase(),
      r,
      to,
      pr: pr.map(([p, s]) => ({ p: h.procs[p].id, s })),
      site: 'Bangalore',
      sh: 'Day',
      st: 'Active',
      at: new Date().toISOString(),
    });
    return e;
  };
  const head = add('Praveen Chandra', 'Head', '', [[0, 20], [1, 20], [2, 20], [3, 20], [4, 20]]);
  const smes = [];
  MG.forEach(([mn, pi], mi) => {
    const me = add(mn, 'Manager', head, [[pi, 100]]);
    for (let si = 0; si < 2; si++)
      smes.push([add(FN[(mi * 2 + si) % 20] + ' ' + LN[(mi + si) % 10], 'SME', me, [[pi, 100]]), pi]);
  });
  for (let k = 1; P.length < 200; k++) {
    const [se, pi] = smes[k % smes.length];
    add(FN[k % 20] + ' ' + LN[(k * 7) % 10] + ' ' + String(k).padStart(3, '0'), 'Employee', se, [[pi, 100]]);
  }
  P.forEach((x, i) => {
    if (i % 37 === 5) x.st = 'Leave';
  });
  const keepPw = {};
  h.people.forEach((u) => {
    keepPw[normId(u.e)] = u;
  });
  h.people = P.map((x) => {
    const o = keepPw[normId(x.e)];
    if (o) {
      x.ph = o.ph;
      x.did = o.did;
    }
    return x;
  });
  h.site = 'Bangalore';
  await oput(t, h);
  await q('DELETE FROM oh_day WHERE tool = $1', [t.id]);
  await q('DELETE FROM oh_mon WHERE tool = $1', [t.id]);
  const now = new Date(Date.now() + 330 * 6e4);
  const D = [],
    E2 = [],
    PR = [],
    V = [],
    F = [];
  const seed = (s) => {
    let x = 7;
    for (const c of s) x = (x * 31 + c.charCodeAt(0)) % 9973;
    return x;
  };
  for (let back = 92; back >= 1; back--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - back);
    const wd = d.getUTCDay();
    if (wd === 0 || wd === 6) continue;
    const ds = d.toISOString().slice(0, 10);
    P.forEach((x) => {
      if (x.r === 'Head' || x.r === 'Manager') return;
      const pr = x.pr[0].p,
        vt = (h.procs.find((z) => z.id === pr) || {}).vt || 100,
        s0 = seed(x.e + ds);
      if (s0 % 23 === 0) return;
      const f = x.r === 'SME' ? 0.5 : 1;
      D.push(ds);
      E2.push(x.e);
      PR.push(pr);
      V.push(Math.round(vt * f * (0.86 + (seed(x.e) % 20) / 100 + (s0 % 9) / 100)));
      F.push(f);
    });
  }
  for (let i = 0; i < D.length; i += 4000)
    await q(
      'INSERT INTO oh_day (tool, d, e, p, vol, fte) SELECT $1, * FROM unnest($2::date[], $3::text[], $4::text[], $5::numeric[], $6::numeric[]) ON CONFLICT DO NOTHING',
      [t.id, D.slice(i, i + 4000), E2.slice(i, i + 4000), PR.slice(i, i + 4000), V.slice(i, i + 4000), F.slice(i, i + 4000)]
    );
  const M = [...new Set(D.map((d) => d.slice(0, 7)))];
  const R = [];
  M.forEach((m) =>
    P.forEach((x) => {
      if (x.r === 'Head') return;
      const s0 = seed(x.e + m),
        aud = x.r === 'Manager' ? 0 : 40 + (s0 % 30);
      R.push([
        m,
        x.e,
        x.pr[0].p,
        aud || null,
        aud ? s0 % 3 : null,
        Math.round((3 + (s0 % 20) / 10) * 10) / 10,
        s0 % 4 === 0 ? 1 : 0,
        s0 % 9 === 0 ? 1 : 0,
        s0 % 9 === 0 ? 5000 + (s0 % 20) * 1000 : 0,
        s0 % 9 === 0 ? 'Approved' : null,
      ]);
    })
  );
  const c2 = (j) => R.map((x) => x[j]);
  await q(
    'INSERT INTO oh_mon (tool, m, e, p, aud, err, rate, bia, bid, cba, cbs) SELECT $1, * FROM unnest($2::text[], $3::text[], $4::text[], $5::int[], $6::int[], $7::numeric[], $8::int[], $9::int[], $10::numeric[], $11::text[]) ON CONFLICT DO NOTHING',
    [t.id, c2(0), c2(1), c2(2), c2(3), c2(4), c2(5), c2(6), c2(7), c2(8), c2(9)]
  );
  await ev(
    t,
    'aranja14',
    'TRIAL DATA',
    '200 people · 10 processes · ' + D.length + ' daily rows · ' + R.length + ' monthly rows',
    D.length
  );
  return { people: P.length, procs: h.procs.length, day: D.length, mon: R.length };
}

