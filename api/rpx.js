/* Repricing tool -> Control Room server: users, security, logs.  POST /api/rpx {op, tool, key, path, text, entry}
   Needs the tool's CONTROL KEY (same as /api/log) and, in browsers, the page must be the saved link of the project. */
import { init, tools, send, body, E } from './_lib.js';
import { repApi, isRep } from './_rep.js';

const originOk = (t, origin) => {
  if (!origin) return false;

  try {
    const allowed = new Set();

    // Control Room registered URL
    if (t.url) {
      allowed.add(new URL(t.url).origin.toLowerCase());
    }

    // Additional approved Repricing websites
    if (isRep(t)) {
      allowed.add(
        "https://akrepricingalphanextgeneclipsev2307.vercel.app"
      );

      allowed.add(
        "https://akshayranjan-art.github.io"
      );
    }

    return allowed.has(String(origin).toLowerCase());

  } catch (e) {
    return false;
  }
};
export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); }
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method !== 'POST') return send(res, { ok: 1, r: { ok: 1 } });
    await init(); const b = body(req);
    const name = String(b.tool || '').trim().toUpperCase(), key = String(b.key || '');
    const t = (await tools()).find(x => isRep(x) && x.key && x.key === key && [x.log, x.name].map(v => String(v || '').toUpperCase()).includes(name));
    if (!t) throw E('bad key (set the CONTROL KEY of REPRICING UOM in Control Room > TOOLS & LINKS)', 403);
    if (!originOk(t, origin)) throw E('This page is not the saved link of ' + t.name + '.', 403);
    send(res, { ok: 1, r: await repApi(t, b) });
  } catch (e) { send(res, { ok: 0, err: e.message || 'Error', code: e.code || 400 }); }
}
