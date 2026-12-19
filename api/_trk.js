/* OPTUM · Alpha NextGen Eclipse · CONTROL ROOM
   TRACKER — lives inside Control Room (Cloudflare D1) */
import { q, kget, kset } from './_lib.js';
import { makeTrk } from '../../tracker/core.js';

let tbl = null,
  core = null;
async function tables() {
  if (!tbl)
    tbl = (async () => {
      await q(
        'CREATE TABLE IF NOT EXISTS trk_row (kind TEXT NOT NULL, k TEXT NOT NULL, v TEXT NOT NULL, up INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (kind, k))'
      );
      await q(
        'CREATE TABLE IF NOT EXISTS trk_log (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL DEFAULT 0, topic TEXT, act TEXT, who TEXT, tgt TEXT, detail TEXT, n INTEGER NOT NULL DEFAULT 0)'
      );
      await q('CREATE INDEX IF NOT EXISTS trk_log_at ON trk_log (at)');
    })().catch((e) => {
      tbl = null;
      throw e;
    });
  return tbl;
}
const J = (s) => {
  try {
    return JSON.parse(s);
  } catch (e) {
    return null;
  }
};
const IST_DAY = "date((at + 19800000)/1000, 'unixepoch')";
const IST_TODAY = "date((unixepoch('now')*1000 + 19800000)/1000, 'unixepoch')";

const store = {
  all: async (kind) =>
    (await q('SELECT k, v FROM trk_row WHERE kind = $1 ORDER BY up, k', [kind])).map((r) =>
      Object.assign(J(r.v) || {}, { _k: r.k })
    ),
  get: async (kind, ks) => {
    const o = {};
    if (ks.length)
      (await q('SELECT k, v FROM trk_row WHERE kind = $1 AND k = ANY($2)', [kind, ks])).forEach((r) => {
        o[r.k] = J(r.v);
      });
    return o;
  },
  put: async (kind, list) => {
    for (let i = 0; i < list.length; i += 1000) {
      const b = list.slice(i, i + 1000);
      await q(
        'INSERT INTO trk_row (kind, k, v) SELECT $1, a.k, a.v FROM unnest($2::text[], $3::text[]) AS a(k, v) ON CONFLICT (kind, k) DO UPDATE SET v = EXCLUDED.v, up = now()',
        [
          kind,
          b.map((x) => x.k),
          b.map((x) => {
            const v = Object.assign({}, x.v);
            delete v._k;
            return JSON.stringify(v);
          }),
        ]
      );
    }
  },
  del: (kind, ks) => q('DELETE FROM trk_row WHERE kind = $1 AND k = ANY($2)', [kind, ks]),
  counts: async () => {
    const o = {};
    (await q('SELECT kind, count(*)::int AS n FROM trk_row GROUP BY kind')).forEach((r) => {
      o[r.kind] = r.n;
    });
    o.log = +((await q('SELECT count(*)::int AS n FROM trk_log'))[0].n);
    return o;
  },
  getSet: () => kget('trk:set'),
  putSet: (v) => kset('trk:set', v),
  log: (e) =>
    q('INSERT INTO trk_log (topic, act, who, tgt, detail, n) VALUES ($1,$2,$3,$4,$5,$6)', [
      e.topic,
      e.act,
      e.who,
      e.tgt,
      e.detail,
      e.n | 0,
    ]),
  logs: async (o) => {
    const w = [],
      a = [];
    if (o.topic) {
      a.push(o.topic);
      w.push('topic = $' + a.length);
    }
    if (o.act) {
      a.push(o.act);
      w.push('act = $' + a.length);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(o.from)) {
      a.push(o.from);
      w.push(IST_DAY + ' >= $' + a.length);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(o.to)) {
      a.push(o.to);
      w.push(IST_DAY + ' <= $' + a.length);
    }
    if (o.q) {
      a.push('%' + o.q + '%');
      w.push('(tgt LIKE $' + a.length + ' OR detail LIKE $' + a.length + ' OR who LIKE $' + a.length + ')');
    }
    const W = w.length ? ' WHERE ' + w.join(' AND ') : '';
    const [rows, tot] = await Promise.all([
      q(
        'SELECT id, at, topic, act, who, tgt, detail, n FROM trk_log' +
          W +
          ' ORDER BY id DESC LIMIT ' +
          o.size +
          ' OFFSET ' +
          o.page * o.size,
        a
      ),
      q('SELECT count(*)::int AS n FROM trk_log' + W, a),
    ]);
    return { rows, total: tot[0].n, page: o.page, size: o.size };
  },
  logStats: async () => ({
    acts: await q(
      'SELECT topic, act, count(*)::int AS n, coalesce(sum(n),0)::int AS rows, max(at) AS last FROM trk_log GROUP BY 1, 2 ORDER BY 3 DESC'
    ),
    to: await q(
      "SELECT tgt, count(*)::int AS n, max(at) AS last FROM trk_log WHERE act IN ('MAIL','EXCEL','PPT','REPORT') AND tgt <> '' GROUP BY 1 ORDER BY 2 DESC LIMIT 200"
    ),
  }),
};

function load() {
  if (!core) core = makeTrk(store);
  return core;
}

async function hub(tools) {
  const [today, last] = await Promise.all([
    q(`SELECT tool, act, count(*)::int AS n FROM cr_ev WHERE ${IST_DAY} = ${IST_TODAY} GROUP BY 1, 2`),
    q('SELECT tool, max(at) AS last, count(*)::int AS n FROM cr_ev GROUP BY 1'),
  ]);
  return {
    tools: tools.map((t) => ({ id: t.id, name: t.name, ver: t.ver, url: t.url, color: t.color })),
    today,
    last,
  };
}

export async function trkCall(a, p, who, tools) {
  await tables();
  if (a === 'hub') return hub(tools);
  return load().run(a, p, who);
}
