/* OPTUM · Alpha NextGen Eclipse · OPERATIONAL HUB V37.0.7
   View-only page. Data + settings come from Control Room (POST /api/pub, tool "OPERATIONAL HUB").
   Everything shown is limited by the server to the signed-in person and the people under them. */
(() => {
'use strict';
const TOOL = 'OPERATIONAL HUB';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const nf = (x, d = 0) => (x == null || !isFinite(x)) ? '—' : Number(x).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (x, d = 1) => (x == null || !isFinite(x)) ? '—' : nf(x, d) + '%';
const inr = (x) => (x == null || !isFinite(x)) ? '—' : '₹' + (x >= 100000 ? nf(x / 100000, 2) + ' L' : nf(x, 0));
const low = (s) => String(s == null ? '' : s).trim().toLowerCase();
const mk = (y, m) => y + '-' + String(m + 1).padStart(2, '0');
const shiftM = (key, d) => { let [y, m] = key.split('-').map(Number); m = m - 1 + d; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return mk(y, m); };
const mLabel = (key) => { const [y, m] = key.split('-').map(Number); return MN[m - 1] + ' ' + y; };

const store = { get: (k) => { try { return localStorage.getItem(k) || sessionStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v, keep) => { try { (keep ? localStorage : sessionStorage).setItem(k, v); } catch (e) {} },
  del: (k) => { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) {} } };

async function api(a, p) {
  let r, j;
  try { r = await fetch('/api/pub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tool: TOOL, a, p: p || {} }) }); j = await r.json(); }
  catch (e) { const er = new Error('Server not reachable. Check your connection and press Refresh.'); er.code = 0; throw er; }
  if (!j.ok) { const er = new Error(j.err || 'Error'); er.code = j.code || 400; throw er; }
  return j.r;
}
function toast(m, bad) { const t = $('#toast'); t.textContent = m; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 4200); }

/* ================= state ================= */
const ST = { t: store.get('oh_t'), y: new Date().getFullYear(), pt: 'M', m: null, q: null, cf: 0, ct: 11, proc: '', focus: null, view: 'direct', sort: { k: 'vf', d: -1 }, open: new Set(), tq: '' };
let D = null; /* last view from server */
let IX = null; /* indexes */

/* ================= login ================= */
async function boot() {
  try { const b = await api('boot'); $('#lgSite').textContent = b.site || 'Bangalore'; $('#lgSrv').textContent = 'Server connected'; $('#lgSrv').parentNode.className = 'lg-live on';
    if (b.ann) { $('#lgAnn').textContent = b.ann; $('#lgAnn').hidden = false; } }
  catch (e) { $('#lgSrv').textContent = 'Server not reachable'; $('#lgSrv').parentNode.className = 'lg-live off'; }
  if (ST.t) { try { await load(); return; } catch (e) { if (e.code !== 401 && e.code !== 0) toast(e.message, true); if (e.code === 401) { store.del('oh_t'); ST.t = null; } } }
  showLogin();
}
function showLogin(msg) { $('#app').hidden = true; $('#login').hidden = false; $('#lgErr').textContent = msg || ''; setTimeout(() => $('#lgId').focus(), 50); }
$('#lgForm').addEventListener('submit', async (e) => {
  e.preventDefault(); const b = $('#lgGo'); b.disabled = true; $('#lgErr').textContent = '';
  try {
    const r = await api('login', { id: $('#lgId').value, pw: $('#lgPw').value, rem: $('#lgRem').checked });
    ST.t = r.t; store.del('oh_t'); store.set('oh_t', r.t, $('#lgRem').checked); $('#lgPw').value = '';
    if (r.first) toast('Password saved. Use it next time.');
    await load();
  } catch (er) { $('#lgErr').textContent = er.message; }
  finally { b.disabled = false; }
});
async function signOut() { try { await api('out', { t: ST.t }); } catch (e) {} store.del('oh_t'); ST.t = null; D = null; showLogin(); }

/* ================= load + indexes ================= */
async function load(keepFocus) {
  const v = await api('view', { t: ST.t, y: ST.y }); D = v; ST.y = v.y;
  const ppl = v.people; const byE = {}; ppl.forEach(p => { byE[low(p.e)] = p; });
  const kids = {}; ppl.forEach(p => { const k = low(p.to); if (k && byE[k] && k !== low(p.e)) (kids[k] = kids[k] || []).push(p); });
  const rank = (p) => { const i = v.roles.indexOf(p.r); return i < 0 ? 99 : i; };
  Object.values(kids).forEach(a => a.sort((x, y) => rank(x) - rank(y) || x.n.localeCompare(y.n)));
  const roots = v.me.admin ? ppl.filter(p => !p.to || !byE[low(p.to)] || low(p.to) === low(p.e)).sort((x, y) => rank(x) - rank(y) || x.n.localeCompare(y.n)) : ppl.filter(p => low(p.e) === low(v.me.e));
  const procs = {}; v.procs.forEach(p => { procs[p.id] = p; });
  const dmBy = {}; v.dm.forEach(r => { (dmBy[r.m] = dmBy[r.m] || []).push(r); });
  const moBy = {}; v.mon.forEach(r => { (moBy[r.m] = moBy[r.m] || []).push(r); });
  const sub = {}; const subOf = (p) => { const k = low(p.e); if (sub[k]) return sub[k]; const out = new Set([k]); sub[k] = out; (kids[k] || []).forEach(c => subOf(c).forEach(x => out.add(x))); return out; };
  ppl.forEach(subOf);
  const months = new Set(v.dm.map(r => r.m)); const lastM = v.last ? v.last.slice(0, 7) : null;
  IX = { byE, kids, roots, procs, dmBy, moBy, sub, rank, months, lastM };
  if (ST.m == null) { const cur = lastM && lastM.startsWith(String(ST.y)) ? +lastM.slice(5) - 1 : (new Date().getFullYear() === ST.y ? new Date().getMonth() : 11); ST.m = cur; ST.q = Math.floor(cur / 3); ST.ct = cur; ST.cf = Math.max(0, cur - 2); }
  if (!keepFocus || !ST.focus || !byE[low(ST.focus)]) { ST.focus = roots.length === 1 ? roots[0].e : null; ST.open = new Set(roots.map(r => low(r.e))); }
  $('#login').hidden = true; $('#app').hidden = false;
  $('#meN').textContent = v.me.n; $('#meR').textContent = (v.me.admin ? 'Admin · all people' : v.me.r + ' · ' + v.me.e) + ' · ' + (v.site || '');
  $('#bPw').hidden = !!v.me.admin;
  $('#ann').hidden = !v.ann; $('#annT').textContent = v.ann || '';
  $('#bXl').hidden = !v.acc.xl;
  $('#sync').textContent = 'Synced ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) + (v.last ? ' · data up to ' + v.last : ' · no data loaded yet');
  render();
}

/* ================= period ================= */
function periodMonths() {
  const y = ST.y;
  if (ST.pt === 'M') return [mk(y, ST.m)];
  if (ST.pt === 'Q') return [0, 1, 2].map(i => mk(y, ST.q * 3 + i));
  if (ST.pt === 'Y') return Array.from({ length: 12 }, (_, i) => mk(y, i));
  const a = Math.min(ST.cf, ST.ct), b = Math.max(ST.cf, ST.ct); return Array.from({ length: b - a + 1 }, (_, i) => mk(y, a + i));
}
function periodLabel() { const M = periodMonths(); if (ST.pt === 'M') return mLabel(M[0]); if (ST.pt === 'Q') return 'Q' + (ST.q + 1) + ' ' + ST.y; if (ST.pt === 'Y') return 'Year ' + ST.y; return mLabel(M[0]) + ' – ' + mLabel(M[M.length - 1]); }
function compareSets() {
  const M = periodMonths(); let last = M[M.length - 1];
  if (ST.pt !== 'M' && IX.lastM && IX.lastM < last && IX.lastM >= M[0]) last = IX.lastM; /* year/quarter still running: compare with latest month that has data */
  const pm = [shiftM(last, -1)];
  const qs = shiftM(last, -((+last.slice(5) - 1) % 3)); const pq = [shiftM(qs, -3), shiftM(qs, -2), shiftM(qs, -1)];
  const yEnd = IX.lastM && IX.lastM.startsWith(String(ST.y)) ? IX.lastM : mk(ST.y, 11);
  const ya = Array.from({ length: +yEnd.slice(5) }, (_, i) => mk(ST.y, i));
  return { pm, pq, ya };
}

/* ================= maths ================= */
function agg(set, months, proc, only) {
  const r = { vol: 0, fte: 0, tgt: 0, tf: 0, aud: 0, err: 0, qw: 0, rs: 0, rn: 0, bia: 0, bid: 0, cba: 0, pend: 0, n: 0, who: new Set() };
  const ok = (e) => only ? low(e) === only : set.has(low(e));
  const lastM = months[months.length - 1]; const rateBy = {};
  months.forEach(m => {
    (IX.dmBy[m] || []).forEach(x => { if (!ok(x.e) || (proc && x.p !== proc)) return; r.vol += x.vol; r.fte += x.fte; r.n += x.n; r.who.add(low(x.e)); const t = (IX.procs[x.p] || {}).vt; if (t > 0) { r.tgt += x.fte * t; r.tf += x.vol; } });
    (IX.moBy[m] || []).forEach(x => { if (!ok(x.e) || (proc && x.p && x.p !== proc)) return;
      if (x.aud != null) { r.aud += x.aud; r.err += x.err || 0; const qt = (IX.procs[x.p] || {}).qt; r.qw += x.aud * (qt == null ? 98 : qt); }
      if (x.rate != null) { const k = m + '|' + low(x.e); (rateBy[k] = rateBy[k] || []).push(x.rate); }
      if (x.bid != null) r.bid += x.bid; if (x.cba != null) r.cba += x.cba; if (m === lastM && x.bia != null) r.bia += x.bia;
      if (x.cbs && !/approv|done|closed/i.test(x.cbs)) r.pend++; });
  });
  Object.values(rateBy).forEach(a => { r.rs += a.reduce((s, v) => s + v, 0) / a.length; r.rn++; });
  r.vf = r.fte > 0 ? r.vol / r.fte : null; r.prod = r.tgt > 0 ? r.tf / r.tgt * 100 : null;
  r.q = r.aud > 0 ? (1 - r.err / r.aud) * 100 : null; r.rate = r.rn ? r.rs / r.rn : null; r.qt = r.aud > 0 ? r.qw / r.aud : qTarget(set, proc);
  return r;
}
function qTarget(set, proc) { if (proc) return (IX.procs[proc] || {}).qt; const ts = D.procs.map(p => p.qt).filter(x => x != null); return ts.length ? Math.min(...ts) : 98; }
const delta = (a, b) => (a == null || b == null || !b) ? null : (a - b) / b * 100;
const chip = (d, lbl) => d == null ? '<span class="chip">' + lbl + ' —</span>' : '<span class="chip ' + (d >= 0 ? 'up' : 'dn') + '">' + lbl + ' ' + (d >= 0 ? '▲ ' : '▼ ') + nf(Math.abs(d), 1) + '%</span>';
const cProd = (v) => v == null ? '' : v >= 100 ? 'c-g' : v >= 95 ? 'c-a' : 'c-r';
const cQ = (v, t) => v == null ? '' : v >= (t || 98) ? 'c-g' : v >= (t || 98) - 1 ? 'c-a' : 'c-r';
const cR = (v) => v == null ? '' : v >= 4 ? 'c-g' : v >= 3 ? 'c-a' : 'c-r';
const cD = (v) => v == null ? '' : v >= 0 ? 'c-g' : v >= -3 ? 'c-a' : 'c-r';

/* ================= render ================= */
function focusP() { return ST.focus ? IX.byE[low(ST.focus)] : null; }
function focusSet() { const f = focusP(); if (f) return IX.sub[low(f.e)]; const s = new Set(); D.people.forEach(p => s.add(low(p.e))); return s; }
function render() { renderBar(); renderTree(); renderKpis(); renderChart(); renderProcs(); renderTeam(); }

function renderBar() {
  $('#segP').innerHTML = [['M', 'Month'], ['Q', 'Quarter'], ['Y', 'Year'], ['C', 'Custom']].map(([k, l]) => '<button data-pt="' + k + '" class="' + (ST.pt === k ? 'on' : '') + '">' + l + '</button>').join('');
  const yrs = []; for (let y = new Date().getFullYear(); y >= 2025; y--) yrs.push(y); if (!yrs.includes(ST.y)) yrs.unshift(ST.y);
  const ysel = '<select class="sel" id="pY" aria-label="Year">' + yrs.map(y => '<option' + (y === ST.y ? ' selected' : '') + '>' + y + '</option>').join('') + '</select>';
  const msel = (id, v, lbl) => '<select class="sel" id="' + id + '" aria-label="' + lbl + '">' + MN.map((m, i) => '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + m + (IX.months.has(mk(ST.y, i)) ? ' ●' : '') + '</option>').join('') + '</select>';
  let h = '';
  if (ST.pt === 'M') h = msel('pM', ST.m, 'Month') + ysel;
  else if (ST.pt === 'Q') h = '<select class="sel" id="pQ" aria-label="Quarter">' + [0, 1, 2, 3].map(i => '<option value="' + i + '"' + (i === ST.q ? ' selected' : '') + '>Q' + (i + 1) + ' (' + MN[i * 3] + '–' + MN[i * 3 + 2] + ')</option>').join('') + '</select>' + ysel;
  else if (ST.pt === 'Y') h = ysel;
  else h = '<span class="mut small">From</span>' + msel('pF', ST.cf, 'From month') + '<span class="mut small">to</span>' + msel('pT', ST.ct, 'To month') + ysel;
  $('#perPick').innerHTML = h;
  const used = new Set(); D.people.forEach(p => (p.pr || []).forEach(z => used.add(z.p))); D.dm.forEach(r => used.add(r.p));
  $('#fProc').innerHTML = '<option value="">All processes</option>' + D.procs.filter(p => used.has(p.id)).map(p => '<option value="' + esc(p.id) + '"' + (p.id === ST.proc ? ' selected' : '') + '>' + esc(p.n) + '</option>').join('');
  const path = []; let f = focusP(); let g = 0; while (f && g++ < 30) { path.unshift(f); if (!D.me.admin && low(f.e) === low(D.me.e)) break; f = IX.byE[low(f.to)]; }
  $('#crumb').innerHTML = (D.me.admin ? '<button data-fc="">All people</button>' + (path.length ? '<i>›</i>' : '') : '') + path.map(p => '<button data-fc="' + esc(p.e) + '">' + esc(p.n) + ' <span class="mut small">' + esc(p.r) + '</span></button>').join('<i>›</i>');
}
function renderTree() {
  const q = low(ST.tq); const sel = low(ST.focus);
  const node = (p, d) => { const k = low(p.e); const ch = IX.kids[k] || []; const op = ST.open.has(k);
    const dot = p.st === 'Active' ? '#16a34a' : p.st === 'Leave' ? '#f59e0b' : '#dc2626';
    return '<button class="tn' + (k === sel ? ' on' : '') + '" data-tn="' + esc(p.e) + '" style="padding-left:' + (6 + d * 14) + 'px"><span class="tg" data-tt="' + esc(p.e) + '">' + (ch.length ? (op ? '▾' : '▸') : '') + '</span><span class="st" style="background:' + dot + '"></span>' + esc(p.n) + (ch.length ? ' <span class="mut small">' + (IX.sub[k].size - 1) + '</span>' : '') + '<span class="lv">' + esc(p.r) + '</span></button>' + (op ? ch.map(c => node(c, d + 1)).join('') : ''); };
  if (q) { const hits = D.people.filter(p => low(p.n + ' ' + p.e + ' ' + p.m).includes(q)).slice(0, 200); $('#tree').innerHTML = hits.map(p => '<button class="tn' + (low(p.e) === sel ? ' on' : '') + '" data-tn="' + esc(p.e) + '"><span class="tg"></span>' + esc(p.n) + '<span class="lv">' + esc(p.r) + '</span></button>').join('') || '<div class="empty">No match</div>'; }
  else $('#tree').innerHTML = IX.roots.map(r => node(r, 0)).join('') || '<div class="empty">No people yet</div>';
  $('#treeN').textContent = D.people.length + ' people';
}
function renderKpis() {
  const set = focusSet(); const M = periodMonths(); const C = compareSets(); const pr = ST.proc;
  const a = agg(set, M, pr), pm = agg(set, C.pm, pr), pq = agg(set, C.pq, pr), ya = agg(set, C.ya, pr);
  const ppl = [...set].map(k => IX.byE[k]).filter(Boolean).filter(p => low(p.e) !== low(ST.focus || '') || !IX.kids[low(p.e)]);
  const act = ppl.filter(p => p.st === 'Active').length, lv = ppl.filter(p => p.st === 'Leave').length, ex = ppl.filter(p => p.st === 'Exit').length;
  const K = [];
  K.push('<div class="card kpi"><span class="l">Productivity</span><span class="v ' + '">' + pct(a.prod) + '</span><span class="s">' + (a.prod == null ? 'Set daily targets in Control Room to see this' : 'vs target · ' + nf(a.vol) + ' volume') + '</span><div class="chips">' + chip(delta(a.prod, pm.prod), 'Prev month') + '</div></div>');
  K.push('<div class="card kpi"><span class="l">Quality</span><span class="v">' + pct(a.q, 2) + '</span><span class="s">' + (a.aud ? nf(a.err) + ' errors in ' + nf(a.aud) + ' audited · target ' + pct(a.qt, 1) : 'No audit data in this period') + '</span></div>');
  K.push('<div class="card kpi"><span class="l">Volume per FTE (daily)</span><span class="v">' + nf(a.vf, 1) + '</span><span class="s">' + nf(a.fte, 1) + ' FTE days</span><div class="chips">' + chip(delta(a.vf, ya.vf), ST.y + ' avg') + chip(delta(a.vf, pq.vf), 'Prev Qtr avg') + chip(delta(a.vf, pm.vf), 'Prev month') + '</div></div>');
  K.push('<div class="card kpi"><span class="l">People</span><span class="v">' + nf(act) + '</span><span class="s">' + nf(lv) + ' on leave · ' + nf(ex) + ' exit · ' + nf(a.who.size) + ' with data</span></div>');
  if (D.acc.rate) K.push('<div class="card kpi"><span class="l">Avg rating</span><span class="v">' + (a.rate == null ? '—' : nf(a.rate, 2) + ' ★') + '</span><span class="s">' + (a.rn ? a.rn + ' person-months rated' : 'Not rated in this period') + '</span></div>');
  if (D.acc.bi) K.push('<div class="card kpi"><span class="l">Bright Ideas · CBA</span><span class="v">' + nf(a.bia) + ' / ' + nf(a.bid) + '</span><span class="s">active / completed · CBA ' + inr(a.cba) + (a.pend ? ' · ' + a.pend + ' pending' : '') + '</span></div>');
  $('#kpis').innerHTML = K.join('');
}
function renderChart() {
  const set = focusSet(); const sel = new Set(periodMonths()); const pr = ST.proc;
  const vals = MN.map((_, i) => { const m = mk(ST.y, i); const a = agg(set, [m], pr); return { m, vf: a.vf, t: a.tgt > 0 && a.fte > 0 ? a.tgt / a.fte : null }; });
  const mx = Math.max(1, ...vals.map(v => Math.max(v.vf || 0, v.t || 0))) * 1.15;
  const W = 720, H = 220, L = 44, B = 24, bw = (W - L - 10) / 12;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Volume per FTE by month">';
  for (let g = 0; g <= 4; g++) { const y = 10 + (H - B - 10) * g / 4; s += '<line x1="' + L + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="#eef2f6"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" font-size="10" text-anchor="end" fill="#94a3b8">' + nf(mx * (1 - g / 4)) + '</text>'; }
  vals.forEach((v, i) => { const x = L + i * bw + 6; const h = v.vf ? (H - B - 10) * v.vf / mx : 0; const on = sel.has(v.m);
    s += '<rect x="' + x + '" y="' + (H - B - h) + '" width="' + (bw - 12) + '" height="' + Math.max(h, v.vf ? 2 : 0) + '" rx="4" fill="' + (on ? '#f26b1d' : '#fbd5bb') + '"><title>' + mLabel(v.m) + ': ' + nf(v.vf, 1) + '</title></rect>';
    if (v.vf) s += '<text x="' + (x + (bw - 12) / 2) + '" y="' + (H - B - h - 4) + '" font-size="10" text-anchor="middle" fill="' + (on ? '#9a3412' : '#94a3b8') + '">' + nf(v.vf) + '</text>';
    s += '<text x="' + (x + (bw - 12) / 2) + '" y="' + (H - 6) + '" font-size="11" text-anchor="middle" fill="' + (on ? '#9a3412' : '#64748b') + '" font-weight="' + (on ? 700 : 400) + '">' + MN[i] + '</text>'; });
  const tp = vals.map((v, i) => v.t ? (L + i * bw + bw / 2) + ',' + (H - B - (H - B - 10) * v.t / mx) : null).filter(Boolean);
  if (tp.length > 1) s += '<polyline points="' + tp.join(' ') + '" fill="none" stroke="#16a34a" stroke-width="2" stroke-dasharray="5 4"/>';
  s += '</svg>';
  $('#chart').innerHTML = s; $('#chY').textContent = ST.y; $('#chS').innerHTML = '<span style="color:#f26b1d">■</span> selected · <span style="color:#16a34a">- -</span> target';
}
function renderProcs() {
  const set = focusSet(); const M = periodMonths();
  const rows = D.procs.map(p => { const a = agg(set, M, p.id); const hc = [...set].map(k => IX.byE[k]).filter(x => x && (x.pr || []).some(z => z.p === p.id)).reduce((s, x) => s + ((x.pr.find(z => z.p === p.id) || {}).s || 100) / 100, 0); return { p, a, hc }; }).filter(r => r.a.n || r.a.aud || r.hc);
  $('#procT').innerHTML = rows.length ? '<table class="tbl"><thead><tr><th>Process</th><th class="num">People</th><th class="num">Vol/FTE</th><th class="num">Prod.</th><th class="num">Quality</th></tr></thead><tbody>' + rows.map(r => '<tr data-pf="' + esc(r.p.id) + '"><td><span class="pdot" style="background:' + esc(r.p.c) + '"></span>' + esc(r.p.n) + '</td><td class="num">' + nf(r.hc, r.hc % 1 ? 1 : 0) + '</td><td class="num">' + nf(r.a.vf, 1) + '</td><td class="num ' + cProd(r.a.prod) + '">' + pct(r.a.prod) + '</td><td class="num ' + cQ(r.a.q, r.p.qt) + '">' + pct(r.a.q, 2) + '</td></tr>').join('') + '</tbody></table>' : '<div class="empty">No process data in this period</div>';
}
function teamRows() {
  const f = focusP(); const M = periodMonths(); const C = compareSets(); const pr = ST.proc;
  let list;
  if (ST.view === 'all') list = [...focusSet()].map(k => IX.byE[k]).filter(p => p && (!f || low(p.e) !== low(f.e)));
  else list = f ? (IX.kids[low(f.e)] || []) : IX.roots;
  if (f && !list.length) list = [f];
  if (pr) list = list.filter(p => [...IX.sub[low(p.e)]].some(k => { const x = IX.byE[k]; return x && (x.pr || []).some(z => z.p === pr); }) || (p.pr || []).some(z => z.p === pr));
  return list.map(p => { const k = low(p.e); const set = IX.sub[k]; const leaf = set.size === 1;
    const a = agg(set, M, pr), pm = agg(set, C.pm, pr), pq = agg(set, C.pq, pr), ya = agg(set, C.ya, pr);
    return { p, leaf, n: set.size - 1, a, dy: delta(a.vf, ya.vf), dq: delta(a.vf, pq.vf), dm: delta(a.vf, pm.vf), procs: (p.pr || []).map(z => (IX.procs[z.p] || {}).n + ((p.pr.length > 1) ? ' ' + z.s + '%' : '')).filter(Boolean).join(' + ') };
  });
}
const COLS = () => [['nm', 'Name'], ['lv', 'Level'], ['pr', 'Process'], ['n', 'People', 1], ['prod', 'Prod.', 1], ['q', 'Quality', 1], ['vf', 'Vol/FTE', 1], ['dy', 'vs ' + ST.y + ' avg', 1], ['dq', 'vs Prev Qtr', 1], ['dm', 'vs Prev Month', 1]]
  .concat(D.acc.rate ? [['rate', 'Rating', 1]] : []).concat(D.acc.bi ? [['bi', 'BI act/done', 1], ['cba', 'CBA', 1]] : []);
const sv = (r, k) => ({ nm: r.p.n, lv: IX.rank(r.p), pr: r.procs, n: r.n, prod: r.a.prod, q: r.a.q, vf: r.a.vf, dy: r.dy, dq: r.dq, dm: r.dm, rate: r.a.rate, bi: r.a.bid, cba: r.a.cba }[k]);
function renderTeam() {
  const f = focusP(); const rows = teamRows(); const { k, d } = ST.sort;
  rows.sort((x, y) => { const a = sv(x, k), b = sv(y, k); if (a == null && b == null) return 0; if (a == null) return 1; if (b == null) return -1; return (typeof a === 'string' ? a.localeCompare(b) : a - b) * d; });
  $('#segV').innerHTML = [['direct', 'Direct team'], ['all', 'Everyone below']].map(([v, l]) => '<button data-vw="' + v + '" class="' + (ST.view === v ? 'on' : '') + '">' + l + '</button>').join('');
  $('#teamT').textContent = (f ? (ST.view === 'all' ? 'Everyone under ' : 'Team of ') + f.n : 'All people') + ' · ' + periodLabel() + (ST.proc ? ' · ' + (IX.procs[ST.proc] || {}).n : '');
  const cols = COLS();
  $('#tbl thead').innerHTML = '<tr>' + cols.map(([c, l, num]) => '<th data-sk="' + c + '" class="' + (num ? 'num' : '') + '">' + esc(l) + (k === c ? (d > 0 ? ' ▲' : ' ▼') : '') + '</th>').join('') + '</tr>';
  const cell = (r, c) => { const a = r.a, pt = ST.proc ? (IX.procs[ST.proc] || {}).qt : a.qt;
    switch (c) {
      case 'nm': return '<td class="nm"><b>' + esc(r.p.n) + '</b><small>' + esc(r.p.e) + (r.p.st !== 'Active' ? ' · ' + esc(r.p.st) : '') + '</small></td>';
      case 'lv': return '<td><span class="lvb">' + esc(r.p.r) + '</span></td>';
      case 'pr': return '<td>' + esc(r.procs || '—') + '</td>';
      case 'n': return '<td class="num">' + (r.leaf ? '—' : nf(r.n)) + '</td>';
      case 'prod': return '<td class="num ' + cProd(a.prod) + '">' + pct(a.prod) + '</td>';
      case 'q': return '<td class="num ' + cQ(a.q, pt) + '">' + pct(a.q, 2) + '</td>';
      case 'vf': return '<td class="num"><b>' + nf(a.vf, 1) + '</b></td>';
      case 'dy': return '<td class="num ' + cD(r.dy) + '">' + (r.dy == null ? '—' : (r.dy >= 0 ? '+' : '') + nf(r.dy, 1) + '%') + '</td>';
      case 'dq': return '<td class="num ' + cD(r.dq) + '">' + (r.dq == null ? '—' : (r.dq >= 0 ? '+' : '') + nf(r.dq, 1) + '%') + '</td>';
      case 'dm': return '<td class="num ' + cD(r.dm) + '">' + (r.dm == null ? '—' : (r.dm >= 0 ? '+' : '') + nf(r.dm, 1) + '%') + '</td>';
      case 'rate': return '<td class="num ' + cR(a.rate) + '">' + (a.rate == null ? '—' : nf(a.rate, 1) + ' ★') + '</td>';
      case 'bi': return '<td class="num">' + nf(a.bia) + ' / ' + nf(a.bid) + '</td>';
      case 'cba': return '<td class="num">' + inr(a.cba) + '</td>';
    } };
  $('#tbl tbody').innerHTML = rows.map(r => '<tr data-row="' + esc(r.p.e) + '" title="' + (r.leaf ? 'Double-click for Employee 360' : 'Click to open team · double-click for Employee 360') + '">' + cols.map(([c]) => cell(r, c)).join('') + '</tr>').join('') || '<tr><td colspan="' + cols.length + '" class="empty">Nobody here for this filter</td></tr>';
  ST._rows = rows;
}

/* ================= Employee 360 ================= */
async function open360(e) {
  const p = IX.byE[low(e)]; if (!p) return;
  if (!D.acc.e360 && low(p.e) !== low(D.me.e)) return toast('Employee details are not switched on for your role.', true);
  const k = low(p.e); const team = IX.sub[k].size > 1; const SS = IX.sub[k]; const C = compareSets(); const M = periodMonths();
  const A = (ms) => team ? agg(SS, ms, '') : agg(null, ms, '', k);
  const a = A(M), pm = A(C.pm), pq = A(C.pq), ya = A(C.ya);
  const boss = IX.byE[low(p.to)];
  const o = document.createElement('div'); o.className = 'ovl';
  const mrow = MN.map((m, i) => { const key = mk(ST.y, i); const x = A([key]); return { key, x }; });
  let selM = M[M.length - 1]; if (IX.lastM && IX.lastM < selM && IX.lastM >= M[0]) selM = IX.lastM;
  o.innerHTML = '<aside class="dr" role="dialog" aria-modal="true" aria-label="Employee 360"><div class="dr-h"><div style="display:flex;gap:14px;align-items:center"><div class="av">' + esc(p.n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()) + '</div><div><h2>' + esc(p.n) + '</h2><div class="mut">' + esc(p.e) + (p.m ? ' · MSID ' + esc(p.m) : '') + ' · ' + esc(p.r) + '</div></div></div><button class="btn3 ghost" data-x aria-label="Close">✕ Close</button></div>' +
    '<div class="facts"><div><span>Reports to</span>' + esc(boss ? boss.n + ' (' + boss.r + ')' : '—') + '</div><div><span>Process</span>' + esc((p.pr || []).map(z => (IX.procs[z.p] || {}).n + (p.pr.length > 1 ? ' ' + z.s + '%' : '')).join(' + ') || '—') + '</div><div><span>Shift · Site</span>' + esc((p.sh || '—') + ' · ' + (p.site || D.site)) + '</div><div><span>Status</span>' + esc(p.st) + '</div>' + (IX.kids[k] ? '<div><span>People under</span>' + (IX.sub[k].size - 1) + '</div>' : '') + '</div>' +
    (team ? '<div class="mut small" style="margin-bottom:-6px">Numbers below are for ' + esc(p.n) + ' and the ' + (SS.size - 1) + ' people under them.</div>' : '') + '<div class="kpis"><div class="card kpi"><span class="l">' + esc(periodLabel()) + ' · Vol/FTE</span><span class="v">' + nf(a.vf, 1) + '</span><div class="chips">' + chip(delta(a.vf, ya.vf), ST.y + ' avg') + chip(delta(a.vf, pq.vf), 'Prev Qtr') + chip(delta(a.vf, pm.vf), 'Prev month') + '</div></div>' +
    '<div class="card kpi"><span class="l">Productivity</span><span class="v">' + pct(a.prod) + '</span><span class="s">' + nf(a.vol) + ' volume · ' + nf(a.fte, 1) + ' FTE days</span></div><div class="card kpi"><span class="l">Quality</span><span class="v">' + pct(a.q, 2) + '</span><span class="s">' + (a.aud ? nf(a.err) + ' errors / ' + nf(a.aud) : 'No audit') + '</span></div>' +
    (D.acc.rate ? '<div class="card kpi"><span class="l">Rating</span><span class="v">' + (a.rate == null ? '—' : nf(a.rate, 1) + ' ★') + '</span></div>' : '') + (D.acc.bi ? '<div class="card kpi"><span class="l">Bright Ideas · CBA</span><span class="v">' + nf(a.bia) + ' / ' + nf(a.bid) + '</span><span class="s">CBA ' + inr(a.cba) + '</span></div>' : '') + '</div>' +
    '<div><b>Month by month · ' + ST.y + '</b> <span class="mut small">(tap a month for the daily calendar)</span><div class="mgrid" style="margin-top:8px">' + mrow.map(r => '<button class="mcell ' + cProd(r.x.prod) + (r.key === selM ? ' on' : '') + '" data-mm="' + r.key + '"><span>' + MN[+r.key.slice(5) - 1] + '</span><b>' + (r.x.vf == null ? '—' : nf(r.x.vf)) + '</b>' + (D.acc.rate ? '<span>' + (r.x.rate == null ? '' : nf(r.x.rate, 1) + '★') + '</span>' : '') + '</button>').join('') + '</div></div>' +
    '<div><b id="calT"></b><div class="cal" id="cal" style="margin-top:8px"></div></div></aside>';
  document.body.appendChild(o);
  o.addEventListener('click', (ev) => { if (ev.target === o || ev.target.closest('[data-x]')) o.remove(); const b = ev.target.closest('[data-mm]'); if (b) { selM = b.dataset.mm; $$('.mcell', o).forEach(x => x.classList.toggle('on', x === b)); cal(); } });
  const esc1 = (ev) => { if (ev.key === 'Escape') { o.remove(); document.removeEventListener('keydown', esc1); } }; document.addEventListener('keydown', esc1);
  async function cal() {
    $('#calT', o).textContent = 'Day by day · ' + mLabel(selM) + (team ? ' · whole team' : ''); $('#cal', o).innerHTML = '<div class="empty" style="grid-column:1/-1">Loading…</div>';
    let rows = []; try { rows = await api('days', { t: ST.t, e: team ? [...SS].map(x => IX.byE[x].e) : p.e, m: selM }); } catch (er) { $('#cal', o).innerHTML = '<div class="empty" style="grid-column:1/-1">' + esc(er.message) + '</div>'; return; }
    const by = {}; rows.forEach(r => { const x = by[r.d] = by[r.d] || { vol: 0, fte: 0 }; x.vol += r.vol; x.fte += r.fte; });
    const [y, m] = selM.split('-').map(Number); const first = new Date(Date.UTC(y, m - 1, 1)); const days = new Date(Date.UTC(y, m, 0)).getUTCDate(); const lead = (first.getUTCDay() + 6) % 7;
    const t = (D.procs.find(z => (p.pr || [])[0] && z.id === p.pr[0].p) || {}).vt;
    let h = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => '<div class="dh">' + d + '</div>').join('') + '<div></div>'.repeat(lead);
    for (let d = 1; d <= days; d++) { const key = selM + '-' + String(d).padStart(2, '0'); const x = by[key]; const vf = x && x.fte ? x.vol / x.fte : null;
      h += '<div class="d ' + (vf != null && t ? cProd(vf / t * 100) : '') + '"><b>' + d + '</b>' + (x ? nf(x.vol) + '<br><span class="mut">' + nf(vf, 0) + '/FTE</span>' : '') + '</div>'; }
    $('#cal', o).innerHTML = h;
  }
  cal();
}

/* ================= Jarvis ================= */
function jarvis(qs) {
  const box = $('#jvBox'); const q = low(qs); const set = focusSet(); const M = periodMonths(); const out = [];
  const person = (p, note) => '<button class="jv-i" data-jp="' + esc(p.e) + '"><span><b>' + esc(p.n) + '</b> <small>' + esc(p.e) + ' · ' + esc(p.r) + '</small></span><small>' + (note || '') + '</small></button>';
  const leafs = () => [...set].map(k => IX.byE[k]).filter(p => p && IX.sub[low(p.e)].size === 1);
  if (!q) { out.push('<div class="jv-h">TRY</div>' + ['below target', 'top 5', 'lowest quality', 'missing data', 'cba', 'rating'].filter(x => (x !== 'cba' || D.acc.bi) && (x !== 'rating' || D.acc.rate)).map(x => '<button class="jv-i" data-jq="' + x + '"><span>' + x + '</span><small>' + periodLabel() + '</small></button>').join('')); }
  else {
    const hits = D.people.filter(p => low(p.n + ' ' + p.e + ' ' + p.m).includes(q)).slice(0, 8);
    if (hits.length) out.push('<div class="jv-h">PEOPLE</div>' + hits.map(p => { const a = agg(null, M, '', low(p.e)); return person(p, 'Vol/FTE ' + nf(a.vf, 1) + ' · ' + pct(a.prod)); }).join(''));
    if (/below|under|target|risk/.test(q)) { const L = leafs().map(p => ({ p, a: agg(null, M, ST.proc, low(p.e)) })).filter(x => x.a.prod != null && x.a.prod < 95).sort((a, b) => a.a.prod - b.a.prod).slice(0, 15);
      out.push('<div class="jv-h">BELOW 95% OF TARGET · ' + periodLabel() + '</div>' + (L.map(x => person(x.p, pct(x.a.prod))).join('') || '<div class="empty">Nobody below 95% — or targets not set.</div>')); }
    if (/top|best|high/.test(q)) { const L = leafs().map(p => ({ p, a: agg(null, M, ST.proc, low(p.e)) })).filter(x => x.a.vf != null).sort((a, b) => b.a.vf - a.a.vf).slice(0, 5);
      out.push('<div class="jv-h">TOP 5 VOL/FTE · ' + periodLabel() + '</div>' + (L.map(x => person(x.p, nf(x.a.vf, 1))).join('') || '<div class="empty">No data</div>')); }
    if (/quality|error/.test(q)) { const L = leafs().map(p => ({ p, a: agg(null, M, ST.proc, low(p.e)) })).filter(x => x.a.q != null).sort((a, b) => a.a.q - b.a.q).slice(0, 8);
      out.push('<div class="jv-h">LOWEST QUALITY · ' + periodLabel() + '</div>' + (L.map(x => person(x.p, pct(x.a.q, 2))).join('') || '<div class="empty">No audit data</div>')); }
    if (/miss|no data|absent|empty/.test(q)) { const L = leafs().filter(p => p.st === 'Active' && !agg(null, M, '', low(p.e)).n).slice(0, 30);
      out.push('<div class="jv-h">ACTIVE BUT NO DAILY DATA · ' + periodLabel() + '</div>' + (L.map(p => person(p, 'no rows')).join('') || '<div class="empty">Everyone has data.</div>')); }
    if (/cba|bright|idea|\bbi\b/.test(q) && D.acc.bi) { const L = D.procs.map(p => ({ p, a: agg(set, M, p.id) })).filter(x => x.a.cba || x.a.bid || x.a.bia);
      out.push('<div class="jv-h">BRIGHT IDEAS · CBA · ' + periodLabel() + '</div>' + (L.map(x => '<div class="jv-i"><span><span class="pdot" style="background:' + esc(x.p.c) + '"></span>' + esc(x.p.n) + '</span><small>' + nf(x.a.bia) + ' active · ' + nf(x.a.bid) + ' done · ' + inr(x.a.cba) + (x.a.pend ? ' · ' + x.a.pend + ' pending' : '') + '</small></div>').join('') || '<div class="empty">No Bright Idea data</div>')); }
    if (/rating|star|rated/.test(q) && D.acc.rate) { const L = leafs().map(p => ({ p, a: agg(null, M, '', low(p.e)) })).filter(x => x.a.rate != null).sort((a, b) => a.a.rate - b.a.rate).slice(0, 8);
      out.push('<div class="jv-h">LOWEST RATINGS · ' + periodLabel() + '</div>' + (L.map(x => person(x.p, nf(x.a.rate, 1) + ' ★')).join('') || '<div class="empty">No ratings</div>')); }
    if (!out.length) out.push('<div class="empty">Nothing found for “' + esc(qs) + '”. Try a name, EMP ID, MSID, “below target”, “top 5”, “missing data”.</div>');
  }
  box.innerHTML = out.join(''); box.hidden = false;
}

/* ================= events ================= */
let clickT = null;
document.addEventListener('click', async (e) => {
  if (!e.target.closest('.jv')) $('#jvBox').hidden = true;
  const b = e.target.closest('button, tr[data-row], [data-tn]'); if (!b) return;
  if (b.dataset.pt) { ST.pt = b.dataset.pt; return render(); }
  if (b.dataset.vw) { ST.view = b.dataset.vw; return renderTeam(); }
  if (b.dataset.fc !== undefined) { ST.focus = b.dataset.fc || null; return render(); }
  if (b.dataset.tn) {
    const k = low(b.dataset.tn);
    if (e.target.closest('[data-tt]') && IX.kids[k]) { ST.open.has(k) ? ST.open.delete(k) : ST.open.add(k); return renderTree(); }
    ST.focus = b.dataset.tn; ST.open.add(k); return render();
  }
  if (b.dataset.jq) { $('#jq').value = b.dataset.jq; return jarvis(b.dataset.jq); }
  if (b.dataset.jp) { $('#jvBox').hidden = true; const p = IX.byE[low(b.dataset.jp)]; if (IX.kids[low(p.e)]) { ST.focus = p.e; openPath(p); render(); } else open360(p.e); return; }
  if (b.dataset.row) { const e2 = b.dataset.row; clearTimeout(clickT); clickT = setTimeout(() => { const p = IX.byE[low(e2)]; if (p && IX.kids[low(e2)] && low(e2) !== low(ST.focus || '')) { ST.focus = e2; openPath(p); render(); } else open360(e2); }, 240); return; }
  if (b.dataset.pf) { ST.proc = b.dataset.pf === ST.proc ? '' : b.dataset.pf; return render(); }
});
document.addEventListener('dblclick', (e) => { const r = e.target.closest('tr[data-row]'); if (!r) return; clearTimeout(clickT); open360(r.dataset.row); });
$('#tbl').addEventListener('click', (e) => { const th = e.target.closest('th[data-sk]'); if (!th) return; e.stopPropagation(); const k = th.dataset.sk; ST.sort = { k, d: ST.sort.k === k ? -ST.sort.d : (k === 'nm' || k === 'pr' || k === 'lv' ? 1 : -1) }; renderTeam(); });
$('#procT').addEventListener('click', (e) => { const r = e.target.closest('tr[data-pf]'); if (r) { ST.proc = r.dataset.pf === ST.proc ? '' : r.dataset.pf; render(); } });
function openPath(p) { let g = 0; while (p && g++ < 30) { ST.open.add(low(p.e)); p = IX.byE[low(p.to)]; } }
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.id === 'pM') { ST.m = +t.value; return render(); }
  if (t.id === 'pQ') { ST.q = +t.value; return render(); }
  if (t.id === 'pF') { ST.cf = +t.value; return render(); }
  if (t.id === 'pT') { ST.ct = +t.value; return render(); }
  if (t.id === 'pY') { ST.y = +t.value; try { await load(true); } catch (er) { toast(er.message, true); if (er.code === 401) signOut(); } return; }
  if (t.id === 'fProc') { ST.proc = t.value; return render(); }
});
$('#tq').addEventListener('input', (e) => { ST.tq = e.target.value; renderTree(); });
let jT = null; $('#jq').addEventListener('input', (e) => { clearTimeout(jT); jT = setTimeout(() => jarvis(e.target.value), 120); });
$('#jq').addEventListener('focus', (e) => jarvis(e.target.value));
$('#jq').addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('#jvBox').hidden = true; e.target.blur(); } if (e.key === 'Enter') { const f = $('#jvBox [data-jp]'); if (f) f.click(); } });
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !$('#app').hidden) { e.preventDefault(); $('#jq').focus(); } });
$('#bRef').onclick = async () => { try { await load(true); toast('Refreshed'); } catch (er) { toast(er.message, true); if (er.code === 401) signOut(); } };
$('#bOut').onclick = signOut;
$('#bPw').onclick = () => {
  const o = document.createElement('div'); o.className = 'ovl'; o.style.justifyContent = 'center'; o.style.alignItems = 'center';
  o.innerHTML = '<form class="card" style="width:min(380px,92vw);padding:20px;display:flex;flex-direction:column;gap:10px"><b style="font-size:17px">Change password</b><label class="small mut" for="pwO">Current password</label><input class="sel" id="pwO" type="password" autocomplete="current-password" required><label class="small mut" for="pwN">New password (6+ characters)</label><input class="sel" id="pwN" type="password" autocomplete="new-password" required minlength="6"><div class="lg-err" id="pwE" style="color:#dc2626"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn3 ghost" data-x>Cancel</button><button class="btn3 on" type="submit">Save</button></div></form>';
  document.body.appendChild(o); $('#pwO', o).focus();
  o.addEventListener('click', (ev) => { if (ev.target === o || ev.target.closest('[data-x]')) o.remove(); });
  $('form', o).onsubmit = async (ev) => { ev.preventDefault(); try { await api('pw', { t: ST.t, old: $('#pwO', o).value, nw: $('#pwN', o).value }); o.remove(); toast('Password changed'); } catch (er) { $('#pwE', o).textContent = er.message; } };
};
$('#bXl').onclick = async () => {
  try { await api('xl', { t: ST.t, what: $('#teamT').textContent }); } catch (er) { return toast(er.message, true); }
  const cols = COLS(); const rows = ST._rows || [];
  const val = (r, c) => { const a = r.a; return { nm: r.p.n, lv: r.p.r, pr: r.procs, n: r.leaf ? '' : r.n, prod: a.prod == null ? '' : a.prod.toFixed(1), q: a.q == null ? '' : a.q.toFixed(2), vf: a.vf == null ? '' : a.vf.toFixed(1), dy: r.dy == null ? '' : r.dy.toFixed(1), dq: r.dq == null ? '' : r.dq.toFixed(1), dm: r.dm == null ? '' : r.dm.toFixed(1), rate: a.rate == null ? '' : a.rate.toFixed(2), bi: (a.bia || 0) + ' / ' + (a.bid || 0), cba: a.cba || '' }[c]; };
  const csv = [['EMP ID'].concat(cols.map(c => c[1]))].concat(rows.map(r => [r.p.e].concat(cols.map(([c]) => val(r, c))))).map(r => r.map(x => { x = String(x == null ? '' : x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'OperationalHub_' + $('#teamT').textContent.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') + '.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
};
boot();
})();
