/* Repricing tool -> Control Room server: users, security, logs.  POST /api/rpx {op, tool, key, path, text, entry} */
import { bindEnv, init, tools, json, E } from './_lib.js';
import { repApi, isRep } from './_rep.js';

const originOk = (t, origin) => {
  if (!origin) return false;
  try {
    const o = String(origin).toLowerCase();
    if (o === 'https://pages.dev') return true;
    if (o.endsWith('.pages.dev') || o === 'https://github.io') return true;
    if (t.url && new URL(t.url).origin.toLowerCase() === o) return true;
    return false;
  } catch (e) {
    return false;
  }
};

export async function onRequest({ request, env }) {
  bindEnv(env);
  const origin = request.headers.get('origin') || '';
  const cors = origin
    ? {
        'Access-Control-Allow-Origin': origin,
        Vary: 'Origin',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    : {};

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  try {
    if (request.method !== 'POST') return json({ ok: 1, r: { ok: 1 } }, 200, cors);
    await init();
    const b = await request.json().catch(() => ({}));
    const name = String(b.tool || '').trim().toUpperCase();
    const key = String(b.key || '');
    const t = (await tools()).find(
      (x) => isRep(x) && x.key && x.key === key && [x.log, x.name].map((v) => String(v || '').toUpperCase()).includes(name)
    );

    if (!t) throw E('bad key (set the CONTROL KEY of REPRICING UOM in Control Room > TOOLS & LINKS)', 403);
    if (!originOk(t, origin)) throw E('This page is not the saved link of ' + t.name + '.', 403);

    return json({ ok: 1, r: await repApi(t, b) }, 200, cors);
  } catch (e) {
    return json({ ok: 0, err: e.message || 'Error', code: e.code || 400 }, 200, cors);
  }
}
