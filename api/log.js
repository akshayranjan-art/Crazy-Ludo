/* Tools yaha live event bhejte hain: POST /api/log  {tool, key, who, act, res, pw, pc, rows} */
import { bindEnv, getEnv, init, q, tools, opt, trim, json } from './_lib.js';

export async function onRequest({ request, env, waitUntil }) {
  bindEnv(env);
  try {
    if (request.method !== 'POST') return json({ ok: 1 });
    await init();
    const b = await request.json().catch(() => ({}));
    const name = String(b.tool || '').trim().toUpperCase();
    const key = String(b.key || '');
    const t = (await tools()).find(
      (x) => x.key && x.key === key && [x.log, x.name].map((v) => String(v || '').toUpperCase()).includes(name)
    );
    const ing = getEnv('INGEST_KEY');
    if (!t && !(ing && key === ing && name)) return json({ ok: 0, err: 'bad key' });

    const s = (v, n) => String(v == null ? '' : v).slice(0, n);
    await q(
      'INSERT INTO cr_ev (tool, who, act, res, rows, pc, pw) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [
        t ? t.id : name,
        s(b.who, 80).toLowerCase(),
        s(b.act, 40).toUpperCase(),
        s(b.res, 300),
        Math.max(0, Math.min(100000, parseInt(b.rows, 10) || 0)),
        s(b.pc, 60),
        s(b.pw, 20),
      ]
    );

    if (Math.random() < 0.03) {
      const cleanup = opt().then((o) => trim(o.evDays));
      if (waitUntil) waitUntil(cleanup);
      else await cleanup;
    }

    return json({ ok: 1 });
  } catch (e) {
    return json({ ok: 0, err: e.message });
  }
}
