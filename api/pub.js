/* OPTUM · Alpha NextGen Eclipse · CONTROL ROOM V7.7.7
   PUBLIC door for HOSTED tools (no server / no database of their own), e.g. PCRL SUPERLOAD & RESEARCH.
   The tool page calls: POST /api/pub  {a, tool:"SUPERLOAD", ...}
   Only projects ticked "Hosted in Control Room" answer here, and only for pages opened from that project's own link. */
import { init, tools, send, body, E } from './_lib.js';
import { pubCall } from './_hosted.js';
import { isOH, ohPub } from './_ophub.js';
import { isPP, ppPub } from './_ppqa.js';

const originOk = (t, origin) => {
  if (!origin) return true; /* server-to-server / same site */
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true; /* local test */
  if (!t.url) return true; /* link not saved yet */
  try { return new URL(t.url).origin.toLowerCase() === String(origin).toLowerCase(); } catch (e) { return false; }
};

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); }
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method !== 'POST') return send(res, { ok: 1, r: { ok: 1 } });
    await init(); const b = body(req);
    const name = String(b.tool || '').trim().toUpperCase();
    const T = await tools();
    const t = T.find(x => (x.hosted || isOH(x) || isPP(x)) && [x.log, x.name].map(v => String(v || '').toUpperCase()).includes(name)) || (/PROVIDER\s*PICK/.test(name) ? T.find(isPP) : null);
    if (!t) throw E('Project "' + name + '" is not set as Hosted in Control Room (TOOLS & LINKS).', 404);
    if (!originOk(t, origin)) throw E('This page is not the saved link of ' + t.name + '. Check TOOLS & LINKS.', 403);
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    send(res, { ok: 1, r: isOH(t) ? await ohPub(t, String(b.a || ''), b.p || {}, ip) : isPP(t) ? await ppPub(t, String(b.a || ''), b.p || {}, ip) : await pubCall(t, String(b.a || ''), b.p || {}, ip) });
  } catch (e) { send(res, { ok: 0, err: e.message || 'Error', code: e.code || 400 }); }
}
