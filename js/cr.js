/* ===== OPTUM · Alpha NextGen Eclipse · CONTROL ROOM V7.7.7 =====
   Ek jagah se saare projects: live stream, users, headings, loudspeaker, backup, delete, logs, links.
   Server: /api/x (Neon). Tools: har tool ka /api/x CONTROL_KEY ke saath. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const ist = (t) => new Date((t == null ? Date.now() : new Date(t).getTime()) + 330 * 60000); /* use getUTC* = IST */
const dIST = (t) => ist(t).toISOString().slice(0, 10);
const tIST = (t) => { const d = ist(t); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()); };
const nice = (s) => { const [y, m, d] = s.split('-'); return d + '-' + MON[+m - 1] + '-' + y; };
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const fmt = (n) => Number(n || 0).toLocaleString('en-IN');
const ss = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
const tokGet = () => { try { return localStorage.getItem('cr_t') || sessionStorage.getItem('cr_t'); } catch (e) { return null; } };
const tokSet = (t, rem) => { try { localStorage.removeItem('cr_t'); sessionStorage.removeItem('cr_t'); if (t) (rem ? localStorage : sessionStorage).setItem('cr_t', t); } catch (e) {} };

const S = { t: tokGet(), tools: [], ev: [], last: 0, sel: ss('cr_sel') || 'ALL', opt: {}, st: {}, info: {}, lat: { HUB: [] }, tb: [], hours: [], days: [], db: {}, sig: {}, today: dIST(), paused: false, bk: {}, srv: {}, rt: [] };

/* ---------------- theme (dark / white) + design (classic / field) ---------------- */
S.lt = ss('cr_theme') === 'white'; S.design = ss('cr_design') || 'classic';
const DK = { '#3dff8a': '#13a557', '#ffd24a': '#c48a00', '#ff4d6a': '#d8283f', '#5aa8ff': '#1667d9', '#c05aff': '#8a35d6', '#7fe3ff': '#0b8fb3', '#ff9a2e': '#d0700a', '#8fa3cc': '#5d6f86', '#3dffb0': '#0e9a6a', '#d7e6ff': '#1c2a3d' };
const K = (c) => (S.lt && DK[String(c).toLowerCase()]) || c;
const PL = () => S.lt ? { bg2: '#f4f7fb', grid: '#d6dfeb', dim: '#5d6f86', hi: '#0d1b2e', dot: '#3a6fd8', gold: '#d98a12', ac: '#1677e0', rd: '#e0452b', am: '#d98a12', fd: '#f7f9fc' } : { bg2: '#08101f', grid: '#1a2747', dim: '#7086b6', hi: '#d7e6ff', dot: '#a9c8ff', gold: '#ffd27a', ac: '#4fb4ff', rd: '#ff6a4a', am: '#ffb347', fd: '#04060a' };
S.zoom = +(ss('cr_zoom') || 1) || 1;
const ZK = (el) => { const r = el.getBoundingClientRect(); return el.clientWidth ? r.width / el.clientWidth : 1; };
function applyTheme() { document.body.style.zoom = S.zoom; document.body.classList.toggle('lt', S.lt); $$('#bTheme').forEach(b => { b.textContent = S.lt ? '🌙 DARK' : '☀ WHITE'; }); }
function mount() { const t = document.getElementById(S.design === 'field' ? 'tplField' : 'tplClassic'); const app = $('#app'); app.innerHTML = ''; app.appendChild(t.content.cloneNode(true)); extras(); applyTheme(); }
const TRK = '/tracker/'; /* Tracker lives inside Control Room (same login) */
const LOTUS = '<svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => '<ellipse cx="20" cy="9" rx="5" ry="10" fill="' + (a % 90 ? '#e978e8' : '#3fc8ff') + '" opacity=".85" transform="rotate(' + a + ' 20 20)"/>').join('') + '<circle cx="20" cy="20" r="7" fill="#ffd27a"/></svg>';
function trkOpen() {
  let w = $('#trkWin');
  if (w) { w.classList.remove('min'); return; }
  w = document.createElement('div'); w.id = 'trkWin';
  w.innerHTML = '<button type="button" class="trkpill" title="Open Tracker">' + LOTUS + '<span>Tracker</span></button><div class="trkbox"><div class="trkb">' + LOTUS + '<input class="inpt" id="trkU" aria-label="Tracker link"><button type="button" data-w="save">Save link</button><a id="trkN" target="_blank" rel="noopener">↗</a><button type="button" data-w="min" title="Minimize">— Min</button><button type="button" data-w="side" title="Side me rakho">◧ Side</button><button type="button" data-w="max" title="Maximize">⛶ Max</button><button type="button" data-w="x" title="Close">✕</button></div><iframe id="trkF" allow="autoplay; clipboard-write; fullscreen" title="Tracker"></iframe></div>';
  document.body.appendChild(w); w.classList.add('max');
  const set = (u) => { $('#trkU').value = u; $('#trkF').src = u; $('#trkN').href = u; };
  set(ss('cr_trk2') || TRK);
  w.onclick = (e) => {
    if (e.target.closest('.trkpill')) return w.classList.remove('min');
    const a = e.target.closest('[data-w]'); if (!a) return; const k = a.dataset.w;
    if (k === 'min') w.classList.add('min'); else if (k === 'x') w.remove();
    else if (k === 'side') { w.classList.toggle('side'); w.classList.remove('max'); }
    else if (k === 'max') { w.classList.toggle('max'); w.classList.remove('side'); }
    else { let u = $('#trkU').value.trim() || TRK; if (u[0] !== '/' && !/^https:\/\//i.test(u)) u = 'https://' + u.replace(/^\w+:\/*/, ''); ss('cr_trk2', u); set(u); }
  };
}
/* project ki haalat: live / idle / no link / error */
function health(t) {
  if (!t.url) return ['off', 'No link'];
  const er = (S.st[t.id] && S.st[t.id].err) || (S.srv && S.srv[t.id] && S.srv[t.id].err);
  if (er) return ['bad', 'Server not reachable · ' + String(er).slice(0, 140)];
  const on = S.ev.some(e => e.tool === t.id && e.who !== 'control-room' && Date.now() - new Date(e.at).getTime() < 900000);
  return on ? ['on', 'Active now'] : ['zz', 'Sleeping'];
}
/* project city: 4 look, 100+ project bhi wrap ho jate hain */
const VIEWS = [['city', '🏙 City'], ['hive', '⬢ Hive'], ['garden', '🪷 Garden'], ['rack', '🖥 Servers']];
function paintCity() {
  const box = $('#city'); if (!box) return;
  const v = ss('cr_city') || 'city', today = {}, all = {};
  (S.tb || []).forEach(x => { today[x.tool] = (today[x.tool] || 0) + x.n; }); (S.rt || []).forEach(x => { all[x.tool] = x.n; });
  const mx = Math.max(1, ...S.tools.map(t => all[t.id] || today[t.id] || 0));
  const html = S.tools.map(t => { const h = health(t), n = today[t.id] || 0, ht = Math.round(34 + 116 * Math.sqrt((all[t.id] || n) / mx));
    return '<button type="button" class="bd ' + h[0] + (S.sel === t.id ? ' sel' : '') + '" data-pick="' + esc(t.id) + '" style="--c:' + esc(t.color) + ';--h:' + ht + 'px" title="' + esc(t.name + ' · ' + h[1] + ' · ' + n + ' events today') + '"><span class="art"><i></i><em>' + (h[0] === 'zz' ? 'z z' : '') + '</em></span><b><u class="dot ' + h[0] + '"></u>' + pad(t.no) + ' · ' + n + '</b><small>' + esc(t.name) + '</small></button>'; }).join('');
  const sig = v + html; if (box._sig === sig) return; box._sig = sig; box.className = 'city v-' + v; box.innerHTML = html;
  $$('#cityV button').forEach(b => b.classList.toggle('cur', b.dataset.v === v));
}
function cityPanel() {
  const p = document.createElement('div'); p.className = 'p cityp';
  p.innerHTML = '<h4>● PROJECT CITY · LIVE <small id="cityV">' + VIEWS.map(v => '<button type="button" data-v="' + v[0] + '">' + v[1] + '</button>').join('') + '</small></h4><div id="city"></div>';
  p.querySelector('#cityV').onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { ss('cr_city', b.dataset.v); paintCity(); } };
  const sky = $('#sky'); if (sky) sky.closest('.p').replaceWith(p); else { const ft = $('#app .ftr'); ft.parentNode.insertBefore(p, ft); }
}
/* naya event: upar se 3 second ka message */
function paintNote() {
  const last = S.ev.length ? S.ev[S.ev.length - 1].id : 0;
  if (S.noteId === undefined) { S.noteId = last; return; }
  const nw = S.ev.filter(e => e.id > S.noteId); S.noteId = Math.max(S.noteId, last); if (!nw.length) return;
  const e = nw[nw.length - 1], t = tOf(e.tool); let d = $('#topNote'); if (d) d.remove();
  d = document.createElement('div'); d.id = 'topNote'; d.setAttribute('role', 'status'); d.style.setProperty('--c', evCol(e.act));
  d.innerHTML = '<i></i><div><b>' + esc(e.act) + ' · ' + esc(e.who || '-') + '</b><span>' + esc(t.name) + (e.rows ? ' · ' + e.rows + ' rows' : '') + ' · ' + tIST(e.at) + (nw.length > 1 ? ' · +' + (nw.length - 1) + ' more' : '') + '</span></div>';
  document.body.appendChild(d); setTimeout(() => d.remove(), 3000);
}
function extras() {
  const logo = $('#app .ecl-logo'); const b = document.createElement('button'); b.className = 'trkbtn'; b.type = 'button'; b.title = 'Open Tracker'; b.innerHTML = LOTUS; b.onclick = trkOpen;
  const row = document.createElement('div'); row.className = 'logorow'; logo.parentNode.insertBefore(row, logo); row.append(logo, b);
  const x = document.createElement('div'); x.id = 'xTop'; const tick = $('#tick'); tick.parentNode.insertBefore(x, tick);
  x.onclick = (e) => { const b = e.target.closest('[data-go]'); if (!b) return; const g = b.dataset.go;
    if (g === 'bk') hdrBtn('server'); else if (g === 'ln') toolsModal(); else { const el = g === 'res' ? $('#res') : g === 'tape' ? $('#tape') : $('#lanes'); if (el) el.closest('.p,.f-box').scrollIntoView({ behavior: 'smooth' }); } };
  cityPanel();
}
/* 10 quick insights */
function paintTop() {
  const box = $('#xTop'); if (!box) return;
  const T = S.tools, srv = Object.values(S.srv || {}).filter(v => !v.err), N = (S.neon && S.neon.projects) || [];
  const al = evSel().filter(e => ALERT.test(e.act) && dIST(e.at) === S.today), sum = (a, k) => a.reduce((s, x) => s + (x[k] || 0), 0);
  const by = {}; (S.tb || []).forEach(x => { by[x.tool] = (by[x.tool] || 0) + x.n; }); const top = Object.keys(by).filter(k => k !== 'HUB').sort((a, b) => by[b] - by[a])[0];
  const hr = {}; (S.hours || []).forEach(x => { if (inSel(x.tool)) hr[x.h] = (hr[x.h] || 0) + x.n; }); const pk = Object.keys(hr).sort((a, b) => hr[b] - hr[a])[0];
  const big = N.slice().sort((a, b) => b.storage - a.storage)[0]; const last = evSel().slice(-1)[0];
  const lat = S.lat.HUB.slice(-1)[0];
  const C = [
    ['HUB DB USED', S.db && S.db.bytes ? (S.db.bytes / 10737418.24).toFixed(2) + '%' : '—'],
    ['TOOL DATA', srv.length ? kb(sum(srv, 'b')) + ' · ' + sum(srv, 'd') + ' dates' : '—'],
    ['NEON TOTAL', N.length ? kb(sum(N, 'storage')) : '—'],
    ['BIGGEST DB', big ? big.name + ' · ' + kb(big.storage) : '—'],
    ['BACKUP PENDING', srv.length ? sum(srv, 'pend') : '—'],
    ['LINK MISSING', T.filter(t => !t.url).length + ' of ' + T.length],
    ['ALERTS TODAY', al.length],
    ['TOP PROJECT', top ? tOf(top).name : '—'],
    ['PEAK HOUR', pk !== undefined ? pad(+pk) + ':00' : '—'],
    ['LAST ACTIVITY', last ? tIST(last.at) : '—'],
    ['SERVER SPEED', lat ? lat[1] + ' ms' : '—']
  ];
  const cu = (p) => p.cpu ? p.cpu / 3600 : p.active / 3600 * 0.25, hot = N.slice().sort((a, b) => cu(b) - cu(a))[0];
  const td = evSel().filter(e => dIST(e.at) === S.today), n = (v) => N.length ? v : '—';
  const linked = new Set(T.map(t => { const p = neonFor(t); return p && p.id; }));
  C.push(['NEON DATABASES', n(N.length)], ['NEON 20 GB USED', n((sum(N, 'storage') / 214748364.8).toFixed(2) + '%')],
    ['NEON COMPUTE', n(N.reduce((a, p) => a + cu(p), 0).toFixed(1) + ' CU-h')], ['MOST COMPUTE', hot ? hot.name + ' · ' + cu(hot).toFixed(1) : '—'],
    ['NEON TRANSFER', n(kb(sum(N, 'egress')))], ['AVG DB SIZE', n(kb(sum(N, 'storage') / (N.length || 1)))], ['UNLINKED DB', n(N.filter(p => !linked.has(p.id)).length)],
    ['ACTIVE PROJECTS', T.filter(t => health(t)[0] === 'on').length], ['USERS TODAY', new Set(td.filter(e => e.act === 'LOGIN').map(e => e.who)).size],
    ['ROWS TODAY', fmt(sumTb(/SAVE|DUMP/, 'r'))], ['EVENTS TODAY', fmt(sumTb(/./))]);
  const go = (k) => /NEON|DB|COMPUTE|DATA/.test(k) ? 'res' : /BACKUP/.test(k) ? 'bk' : /LINK/.test(k) ? 'ln' : /ALERT|USERS|LAST/.test(k) ? 'tape' : 'lanes';
  const h = C.map((c, i) => '<button type="button" data-go="' + go(c[0]) + '" style="--h:' + (i * 47 % 360) + '"><span>' + c[0] + '</span><b title="' + esc(String(c[1])) + '">' + esc(String(c[1])) + '</b></button>').join('');
  if (box._h !== h) { box._h = h; box.innerHTML = h; }
}

/* ---------------- small UI helpers ---------------- */
function toast(m, bad) { const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = m; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 4800); }
function modal(html, cls) { const o = document.createElement('div'); o.className = 'ovl'; o.innerHTML = '<div class="md ' + (cls || '') + '" role="dialog" aria-modal="true">' + html + '</div>'; document.body.appendChild(o); o.addEventListener('click', e => { if (e.target === o || e.target.closest('[data-x]')) o.remove(); }); return o; }
function ask(title, text, ok, red) { return new Promise(res => { const m = modal('<h3>' + esc(title) + '</h3><p class="note" style="font-size:13.5px">' + esc(text) + '</p><div class="bar"><button class="btn ' + (red ? 'r' : 'g') + '" id="qY">' + esc(ok || 'OK') + '</button><button class="btn gh" data-x>Cancel</button></div>', 'sm'); $('#qY', m).onclick = () => { m.remove(); res(true); }; m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) res(false); }); }); }
async function busy(btn, fn) { if (btn) btn.classList.add('busy'); try { return await fn(); } catch (e) { toast(e.message || 'Error', true); if (e.code === 401) kick(e.message); } finally { if (btn) btn.classList.remove('busy'); } }

/* ---------------- server ---------------- */
async function api(a, p) {
  const st = performance.now();
  const go = () => fetch('/api/x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a, p: Object.assign({}, p || {}, { t: S.t }) }), cache: 'no-store' });
  let r; try { r = await go(); } catch (e) { if (!/^(ping|login|state)$/.test(a)) throw e; await new Promise(z => setTimeout(z, 900)); try { r = await go(); } catch (x) { throw new Error('Network slow / blocked. Dobara try karo.'); } }
  const j = await r.json(); if (a === 'state') { S.lat.HUB.push([Date.now(), Math.round(performance.now() - st)]); if (S.lat.HUB.length > 90) S.lat.HUB.shift(); }
  if (!j.ok) { const e = new Error(j.err || 'Server error'); e.code = j.code; throw e; } return j.r;
}
async function call(id, a, p) { const x = await api('call', { id, a, p }); (S.lat[id] = S.lat[id] || []).push([Date.now(), x.ms]); if (S.lat[id].length > 90) S.lat[id].shift(); return x.r; }

/* ---------------- events ---------------- */
const ALERT = /WRONG|IN USE|BLOCK|DENIED/;
function evCol(a) { return K(evCol0(a)); }
function evCol0(a) {
  a = String(a || '');
  if (a === 'ID IN USE') return '#c05aff'; if (ALERT.test(a) || /DELETE/.test(a)) return '#ff4d6a';
  if (a === 'LOGIN') return '#3dff8a'; if (/SAVE|DUMP|DOWNLOAD|EDIT/.test(a)) return '#ffd24a';
  if (/BACKUP|EXTRACT|LEAVE|LINK|PASSWORD/.test(a)) return '#5aa8ff'; if (/ADMIN/.test(a)) return '#c05aff'; return '#7fe3ff';
}
const tOf = (id) => S.tools.find(t => t.id === id) || { id, name: id === 'HUB' ? 'CONTROL ROOM' : String(id), color: '#8fa3cc', ver: id === 'HUB' ? 'V7.7.7' : '', no: 0 };
const inSel = (tool) => S.sel === 'ALL' || tool === S.sel;
const live = () => S.tools.filter(t => t.hasKey && t.url);
const evSel = () => S.ev.filter(e => inSel(e.tool));
const tbSel = () => S.tb.filter(x => inSel(x.tool));
const sumTb = (re, k) => tbSel().filter(x => re.test(x.act)).reduce((a, x) => a + (x[k || 'n'] || 0), 0);

/* ---------------- login ---------------- */
const vidb = (mode, fn) => new Promise((res, rej) => { const o = indexedDB.open('ane_cr_vault', 1); o.onupgradeneeded = () => o.result.createObjectStore('k'); o.onerror = rej; o.onsuccess = () => { const r = fn(o.result.transaction('k', mode).objectStore('k')); r.onsuccess = () => res(r.result); r.onerror = rej; }; });
async function keepSave(u, p) {
  try { const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(p));
    await vidb('readwrite', s => s.put({ u, key, iv, data, till: Date.now() + 30 * 864e5 }, 'login')); } catch (e) {}
}
async function keepLoad() {
  try { const v = await vidb('readonly', s => s.get('login')); if (!v || v.till < Date.now()) return;
    $('#lMsid').value = v.u; $('#lPw').value = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: v.iv }, v.key, v.data)); } catch (e) {}
}
function kick(msg) { S.t = null; tokSet(null); ss('cr_cache', null); keepLoad(); clearTimeout(S._pt); $('#app').hidden = true; $('#login').hidden = false; if (msg) $('#lErr').textContent = msg; rain(); }
async function doLogin() {
  const msid = $('#lMsid').value.trim(), pw = $('#lPw').value; $('#lErr').textContent = '';
  if (!msid || !pw) { $('#lErr').textContent = 'Enter MSID and password.'; return; }
  const b = $('#lGo'); b.classList.add('busy');
  try { const r = await api('login', { msid, pw, rem: $('#lRem').checked }); S.t = r.t; tokSet(r.t, $('#lRem').checked); ss('cr_last', msid); if ($('#lRem').checked) await keepSave(msid, pw); else await vidb('readwrite', s => s.delete('login')).catch(() => {}); $('#lPw').value = ''; await enter(); }
  catch (e) { $('#lErr').textContent = e.message; } finally { b.classList.remove('busy'); }
}
async function enter() {
  let c = null; try { c = JSON.parse(ss('cr_cache')); } catch (e) {}
  if (c) { Object.assign(S, c); S.fresh = 0; } else await poll(true);
  mount(); $('#login').hidden = true; $('#app').hidden = false; S.rainOn = false;
  paintAll(); if (!S._once) { S._once = 1; if ($('#torus')) torus(); if ($('#fFld')) fieldAnim(); loopTicker(); clock(); setInterval(() => { if (!document.hidden && !S.asleep) statsTools(); }, 60000); setInterval(() => { if (!document.hidden && !S.asleep) loadRes(); }, 300000); }
  if (c) poll();
  loadRes();
  statsTools();
  autoBackup();
  /* beech ka design kabhi khaali dikhta tha: layout set hone ke baad dobara paint */
  [400, 1500, 4000].forEach(ms => setTimeout(() => { try { paintAll(); } catch (e) {} }, ms));
  if (!S._ro) { S._ro = 1; let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { try { paintAll(); } catch (e) {} }, 250); }); }
}

/* ---------------- polling (har 8 sec, tab chhupa ho to band) ---------------- */
async function poll(first) {
  clearTimeout(S._pt);
  if (!S.t) return;
  if (!first && Date.now() - lastUse > 600000) { S.asleep = 1; return; } /* 10 min idle: Neon sone do */
  if (document.hidden && !first) { S._pt = setTimeout(poll, 8000); return; }
  try {
    const needFull =
  first ||
  !S.lastFull ||
  Date.now() - S.lastFull >= 60000;

const r = await api('state', {
  since: S.last,
  full: needFull ? 1 : 0
});

if (needFull && r.today_by) {
  S.lastFull = Date.now();
}
    S.opt = r.opt || {}; S.today = r.today || dIST(); S.tools = orderTools(r.tools).map((t, i) => Object.assign(t, { no: i + 1 }));
    if (r.ev && r.ev.length) { S.ev = S.ev.concat(r.ev).slice(-500); S.last = S.ev[S.ev.length - 1].id; S.fresh = r.ev.length; } else S.fresh = 0;
    if (r.today_by) { S.tb = r.today_by; S.hours = r.hours; S.days = r.days; S.db = r.db; }
    if (S.sel !== 'ALL' && !S.tools.some(t => t.id === S.sel)) S.sel = 'ALL';
    ss('cr_cache', JSON.stringify({ tools: S.tools, opt: S.opt, tb: S.tb, hours: S.hours, days: S.days, db: S.db, today: S.today, ev: S.ev.slice(-500), last: S.last }));
    if (first || !S._le || Date.now() - S._le > 300000) { S._le = Date.now(); api('lastEv', {}).then(L => { S.le = {}; (L || []).forEach(e => (S.le[e.tool] = S.le[e.tool] || []).push(e)); S.sig = {}; paintLanes(); }).catch(() => {}); }
    if (!first) paintAll();
  } catch (e) { if (e.code === 401) return kick(e.message); if (first) throw e; }
  S._pt = setTimeout(poll, 8000);
}
let lastUse = Date.now();
['pointermove', 'keydown', 'pointerdown', 'wheel'].forEach(n => addEventListener(n, () => { lastUse = Date.now(); if (S.asleep) { S.asleep = 0; poll(); } }, { passive: true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.t) poll(); });
/* project order: HUB SETTINGS > PROJECT ORDER (manual = TOOLS & LINKS wala order) */
const verN = (v) => (String(v || '').match(/\d+/g) || []).map(Number);
const verCmp = (a, b) => { const x = verN(a), y = verN(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
function orderTools(T) {
  const o = S.opt.order || 'manual'; const A = T.slice();
  if (o === 'vdesc') A.sort((a, b) => verCmp(b.ver, a.ver)); else if (o === 'vasc') A.sort((a, b) => verCmp(a.ver, b.ver));
  else if (o === 'name') A.sort((a, b) => String(a.name).localeCompare(String(b.name)));
  else if (o === 'active') { const n = {}; (S.tb || []).forEach(x => { n[x.tool] = (n[x.tool] || 0) + x.n; }); A.sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0)); }
  return A;
}
/* saare tools ek saath (parallel) — pehle ek-ek karke hota tha isliye late khulta tha */
async function statsTools() {
  await Promise.all(live().map(async t => { try { S.st[t.id] = await call(t.id, 'stats', { d: S.today }); } catch (e) { S.st[t.id] = { err: e.message }; } }));
  if (!$('#app').hidden) paintAll();
}

/* ---------------- paint everything ---------------- */
const seen = (c) => { if (!c) return false; const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
function paintDots() {
  S.tools.forEach(t => { const no = $('#lanes [data-lane="' + CSS.escape(t.id) + '"] .no'); if (!no) return; const h = health(t); let d = no.querySelector('.dot'); if (!d) { d = document.createElement('u'); no.appendChild(d); } d.className = 'dot ' + h[0]; d.title = h[1]; });
}
function paintAll() { [paintTop, paintCity, paintDots, paintNote, paintRes, paintHdr, paintLanes, paintToday, paintBook, paintWire, paintShell, paintTape, paintFunnel, paintCandles, paintLat, paintSky, paintHeat, paintField].forEach(f => { try { f(); } catch (e) { /* is design me ye panel nahi */ } }); try { paintDots(); } catch (e) {} }

function fillOf(ST) { /* team fill from tools that report stats */
  ST = ST || S.st; let ex = 0, sv = 0, lv = 0, rows = 0; const miss = [];
  for (const id in ST) { if (!inSel(id)) continue; const s = ST[id]; if (!s || !s.sheets) continue; for (const k in s.sheets) { const x = s.sheets[k]; ex += x.expected; sv += x.saved; lv += x.leave; rows += x.rows; x.missing.forEach(n => miss.push([tOf(id).name, x.name, n])); } }
  const pct = ex ? Math.round((sv + lv) / ex * 1000) / 10 : 0;
  return { ex, sv, lv, rows, miss, pct };
}
function paintHdr() {
  const sel = $('#psel'); const opts = '<option value="ALL">PROJECT: ALL PROJECTS (' + S.tools.length + ') ▾</option>' + S.tools.map(t => '<option value="' + esc(t.id) + '"' + (t.id === S.sel ? ' selected' : '') + '>' + pad(t.no) + ' · ' + esc(t.name) + ' ' + esc(t.ver) + '</option>').join('');
  if (sel.dataset.sig !== opts) { sel.innerHTML = opts; sel.dataset.sig = opts; } sel.value = S.sel;
  const ev = evSel(); const hr = Date.now() - 3600000;
  const online = new Set(ev.filter(e => e.act === 'LOGIN' && new Date(e.at).getTime() > hr && e.tool !== 'HUB').map(e => e.tool + e.who)).size;
  const f = fillOf();
  $('#kOn').textContent = online; $('#kLog').textContent = fmt(sumTb(/^LOGIN$/)); $('#kRows').textContent = fmt(sumTb(/SAVE|DUMP/, 'r'));
  $('#kFill').textContent = f.ex ? f.pct + '%' : '—'; $('#kDb').textContent = S.db.bytes ? (S.db.bytes / 1048576).toFixed(1) + ' MB' : '—';
  $('#tagU').textContent = S.tools.length + ' PROJECTS · ' + live().length + ' CONNECTED · ' + fmt(S.db.events || 0) + ' EVENTS';
  const bkp = Object.values(S.bk).reduce((a, x) => a + (x || 0), 0); const bb = $('[data-cp="server"]'); if (bb) { bb.classList.toggle('pulse', bkp > 0); bb.textContent = '💾 BACKUP' + (bkp ? ' (' + bkp + ')' : ''); }
}
function clock() { const d = ist(); $('#clk').innerHTML = pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()) + ' IST<small><em>LIVE</em>' + DAY[d.getUTCDay()] + ' ' + pad(d.getUTCDate()) + ' ' + MON[d.getUTCMonth()].toUpperCase() + ' ' + d.getUTCFullYear() + '</small>'; setTimeout(clock, 1000 - (Date.now() % 1000)); }

/* ---------- ticker: left -> right ---------- */
function tickText() {
  const ev = evSel().slice(-40).reverse(); if (!ev.length) return '<b>CONTROL ROOM V7.7.7</b> · waiting for live events from your projects · ';
  return ev.map(e => '<b>' + esc(tOf(e.tool).name) + '</b> <span style="color:' + evCol(e.act) + '">' + esc(e.act) + '</span> ' + esc(e.who || '') + (e.rows ? ' · ' + e.rows + ' rows' : '') + ' · ' + tIST(e.at)).join('  ◆  ') + '  ◆  ';
}
function loopTicker() {
  const tr = $('#tkr'), box = $('#tick'); if (!tr) return; let x = -1, last = 0, w = 0;
  const step = (ts) => {
    const dt = last ? Math.min(60, ts - last) : 16; last = ts;
    if (!S.paused) {
      if (x === -1 || x > box.clientWidth) { tr.innerHTML = tickText(); w = tr.scrollWidth; x = -w + 140; }
      x += dt * 0.07; tr.style.transform = 'translateX(' + x + 'px)';
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- process stream lanes (har project ki apni line, numbered) ---------- */
const SPEED = { slow: 26, normal: 42, fast: 70 };
function paintLanes() {
  const box = $('#lanes'); const n = S.tools.length;
  $('#laneCnt').textContent = n + ' PROJECTS · SCROLL ↕ · CLICK NAME = CONTROLS';
  if (box.childElementCount !== n || box.dataset.ids !== S.tools.map(t => t.id + t.color + t.name + t.ver + t.url + t.hasKey).join()) {
    box.dataset.ids = S.tools.map(t => t.id + t.color + t.name + t.ver + t.url + t.hasKey).join(); S.sig = {};
    box.innerHTML = S.tools.map(t => '<div class="ln" data-lane="' + esc(t.id) + '" style="--c:' + esc(K(t.color)) + '"><div class="no" data-pick="' + esc(t.id) + '" title="Show only this project">' + pad(t.no) + '</div><div class="nm" data-cpo="' + esc(t.id) + '" title="Open controls">' + esc(t.name) + '<em>' + esc(t.ver) + '</em></div><div class="st"><div class="rw"></div></div><div class="ct"><span><b class="lc">0</b> today</span><a class="ib' + (t.url ? '' : ' off') + '" href="' + esc(t.url || '#') + '" target="_blank" rel="noopener" title="Open link">↗</a><button class="ib" data-lg="' + esc(t.id) + '" title="Download log (today / month / range)">⬇</button><button class="ib" data-cpo="' + esc(t.id) + '" title="Controls">⚙</button></div></div>').join('') || '<div class="empty">No projects yet. Click 🔗 TOOLS & LINKS → Add project.</div>';
  }
  const px = SPEED[S.opt.speed] || SPEED.normal;
  S.tools.forEach(t => {
    const ln = box.querySelector('[data-lane="' + CSS.escape(t.id) + '"]'); if (!ln) return;
    ln.classList.toggle('sel', S.sel === t.id);
    const tb = S.tb.filter(x => x.tool === t.id).reduce((a, x) => a + x.n, 0); ln.querySelector('.lc').textContent = tb;
    const ev = S.ev.filter(e => e.tool === t.id).slice(-16);
    const le = (S.le && S.le[t.id]) || [];
    const sig = ev.map(e => e.id).join() + '|' + (ev.length ? '' : le.map(e => e.id).join());
    if (S.sig[t.id] === sig) return; S.sig[t.id] = sig;
    const rw = ln.querySelector('.rw');
    let chips;
    if (!ev.length && le.length) { const ago = (at) => { const m = Math.max(0, (Date.now() - new Date(at)) / 60000); return m < 60 ? Math.round(m) + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.floor(m / 1440) + ' d ago'; };
      const one = '<span class="lastx">LAST ACTIVITY · ' + ago(le[le.length - 1].at) + '</span>' + le.slice().reverse().map(e => '<span class="ch past" title="' + esc(tIST(e.at) + ' · ' + (e.res || '')) + '">' + esc(e.act) + ' · ' + esc(e.who || '-') + ' · ' + esc(String(new Date(e.at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata' }))) + '</span>').join('');
      chips = one; let k = le.length + 1; while (k < 12) { chips += one; k += le.length + 1; } }
    else if (!ev.length) chips = new Array(6).fill('<span class="idle">' + (t.url ? (t.hasKey ? 'waiting for activity…' : 'link only · no live key') : 'no link yet') + '</span>').join('');
    else { let one = ev.map(e => '<span class="ch" style="--k:' + evCol(e.act) + '" title="' + esc(tIST(e.at) + ' · ' + (e.res || '')) + '">' + esc(e.act) + ' · ' + esc(e.who || '-') + (e.rows ? ' · ' + e.rows : '') + '</span>').join(''); chips = one; let k = ev.length; while (k < 12) { chips += one; k += ev.length; } }
    rw.innerHTML = chips + chips;
    requestAnimationFrame(() => { const w = rw.scrollWidth / 2; rw.style.setProperty('--sp', Math.max(12, w / px) + 's'); });
  });
}

/* ---------- today panel ---------- */
/* TODAY panel: koi bhi date ya date-to-date range (From → To) */
async function loadDay(f, t) {
  t = t || f; if (f > t) [f, t] = [t, f];
  if (!f || (f === S.today && t === S.today)) { S.vd = null; S.dv = null; return paintToday(); }
  S.vd = f; S.vt = t; $('#tdT').textContent = 'LOADING…';
  const one = f === t;
  const [ev, st] = await Promise.all([api('events', { from: f, to: t }).catch(() => []),
    one ? Promise.all(live().map(async x => { try { return [x.id, await call(x.id, 'stats', { d: f })]; } catch (e) { return [x.id, { err: e.message }]; } })).then(L => Object.fromEntries(L)) : Promise.resolve({})]);
  const tb = {}; ev.forEach(e => { const k = e.tool + '|' + e.act; const x = tb[k] = tb[k] || { tool: e.tool, act: e.act, n: 0, r: 0 }; x.n++; x.r += +e.rows || 0; });
  S.dv = { d: f, t, one, ev: ev.slice().reverse(), tb: Object.values(tb), st }; paintToday();
}
function dayBar() {
  const el = $('#tdD'); if (!el) return; const f = S.vd || S.today, t = S.vd ? (S.vt || S.vd) : S.today;
  if (!el._on) { el._on = 1; el.innerHTML = '<button class="dbn" data-dd="-1" title="One day back">‹</button><input type="date" class="dbi" id="tdI" title="From"><span class="mut">→</span><input type="date" class="dbi" id="tdJ" title="To"><button class="dbn" data-dd="1" title="One day ahead">›</button><button class="dbn dbt" data-dd="0">TODAY</button>';
    el.onclick = (e) => { const b = e.target.closest('[data-dd]'); if (!b) return; const k = +b.dataset.dd; if (!k) return busy(null, () => loadDay(S.today)); const a = addDays(S.vd || S.today, k), z = addDays(S.vd ? (S.vt || S.vd) : S.today, k); if (z > S.today) return; busy(null, () => loadDay(a, z)); };
    const go = () => { let a = $('#tdI').value, z = $('#tdJ').value || a; if (!a) return; if (z > S.today) z = S.today; if (a > z) a = z; busy(null, () => loadDay(a, z)); };
    $('#tdI').onchange = () => { if ($('#tdJ').value < $('#tdI').value) $('#tdJ').value = $('#tdI').value; go(); }; $('#tdJ').onchange = go; }
  $('#tdI').value = f; $('#tdJ').value = t; $('#tdI').max = S.today; $('#tdJ').max = S.today;
}
function paintToday() {
  const V = S.vd && S.dv && S.dv.d === S.vd ? S.dv : null; const RG = V && !V.one;
  const sumD = (re, k) => V ? V.tb.filter(x => inSel(x.tool) && re.test(x.act)).reduce((a, x) => a + (x[k || 'n'] || 0), 0) : sumTb(re, k);
  const rows = sumD(/SAVE|DUMP/, 'r'), saves = sumD(/SAVE|DUMP/), logins = sumD(/^LOGIN$/), al = sumD(ALERT);
  const dn = V ? (RG ? nice(V.d).toUpperCase() + ' → ' + nice(V.t).toUpperCase() : nice(V.d).toUpperCase()) : 'TODAY';
  $('#tdT').textContent = (S.sel === 'ALL' ? dn + ' · ALL PROJECTS' : dn + ' · ' + tOf(S.sel).name); dayBar();
  $('#big').textContent = '+' + fmt(rows);
  const h = RG ? 9 + 12 * (Math.round((new Date(V.t) - new Date(V.d)) / 864e5) + 1) : V ? 21 : ist().getUTCHours() + ist().getUTCMinutes() / 60; const start = 9;
  $('#bigS').textContent = '▲ ' + fmt(saves) + ' SAVES · AVG ' + (saves ? (rows / saves).toFixed(1) : '0') + ' ROWS · ' + fmt(Math.round(rows / Math.max(1, h - start))) + '/HR';
  const first = (V ? V.ev.filter(e => inSel(e.tool)) : evSel()).filter(e => /SAVE|DUMP/.test(e.act) && (RG || dIST(e.at) === (V ? V.d : S.today)))[0];
  $('#trio').innerHTML = '<div><span>LOGINS' + (V ? '' : ' TODAY') + '</span><b>' + fmt(logins) + '</b></div><div><span>ALERTS</span><b class="' + (al ? 'rd' : 'g') + '">' + fmt(al) + '</b></div><div><span>1ST SAVE</span><b>' + (first ? (RG ? nice(dIST(first.at)).slice(0, 6) + ' ' : '') + tIST(first.at).slice(0, 5) : '—') + '</b></div>';
  const STX = V ? V.st : S.st; const f = fillOf(STX);
  $('#risk').innerHTML = f.ex ? '<span class="mut">MISSING<br>RISK</span><b style="font-weight:400;font-size:18px">' + f.miss.length + ' / ' + f.ex + '</b><span class="bx">' + f.miss.length + ' NOT SAVED · ' + f.lv + ' LEAVE</span>' : '<span class="mut">Team fill shows when a connected tool reports (DBM etc.)</span>';
  let fb = ''; for (const id in STX) { if (!inSel(id)) continue; const s = STX[id]; if (!s || !s.sheets) { if (s && s.err) fb += '<div><span class="rd">' + esc(tOf(id).name) + '</span><span class="rd">offline</span></div>'; continue; } for (const k in s.sheets) { const x = s.sheets[k]; const p = x.expected ? Math.round((x.saved + x.leave) / x.expected * 100) : 0; fb += '<div><span>' + esc(tOf(id).name.split(' ')[0]) + ' · ' + esc(x.name) + '</span><span class="' + (p >= 100 ? 'g' : p >= 70 ? 'y' : 'rd') + '">' + (x.saved + x.leave) + '/' + x.expected + ' · ' + p + '%</span></div><u><s style="width:' + p + '%;background:' + (p >= 100 ? K('#3dff8a') : p >= 70 ? K('#ffd24a') : K('#ff4d6a')) + '"></s></u>'; } }
  if (RG) { const by = {}; V.tb.forEach(z => { if (!inSel(z.tool)) return; const o = by[z.tool] = by[z.tool] || { n: 0, r: 0 }; o.n += z.n; if (/SAVE|DUMP/.test(z.act)) o.r += z.r; }); const mxr = Math.max(1, ...Object.values(by).map(o => o.r || o.n));
    $('#risk').innerHTML = '<span class="mut">RANGE<br>TOTAL</span><b style="font-weight:400;font-size:18px">' + (Math.round((new Date(V.t) - new Date(V.d)) / 864e5) + 1) + ' days</b><span class="bx">' + fmt(V.ev.filter(e => inSel(e.tool)).length) + ' EVENTS</span>';
    fb = Object.keys(by).sort((a, b) => (by[b].r || by[b].n) - (by[a].r || by[a].n)).map(id => { const o = by[id], v = o.r || o.n, p = Math.round(v / mxr * 100); return '<div><span>' + esc(tOf(id).name) + '</span><span class="g">' + fmt(o.r) + ' rows · ' + fmt(o.n) + ' ev</span></div><u><s style="width:' + Math.max(2, p) + '%;background:' + K(tOf(id).color || '#3dff8a') + '"></s></u>'; }).join('') || '<div class="mut">No events in this range</div>'; }
  $('#fillb').innerHTML = fb; if (RG) $('#missl').innerHTML = '<span class="mut">Missing names show for a single day. Pick one date to see who did not save.</span>';
  $('#missl').innerHTML = f.miss.length ? '<b class="rd">MISSING:</b> ' + f.miss.map(m => esc(m[2]) + ' <span class="mut">(' + esc(m[1]) + ')</span>').join(' · ') : (f.ex ? '<span class="g">✓ Everyone saved</span>' : '');
  /* ladder: last 2 hours, per 5 min */
  const [x, W, H] = cv('ladder'); x.fillStyle = PL().bg2; x.fillRect(0, 0, W, H);
  const now = Date.now(), b = new Array(24).fill(0);
  const nd = RG ? Math.round((new Date(V.t) - new Date(V.d)) / 864e5) + 1 : 0;
  if (RG) V.ev.forEach(e => { if (!inSel(e.tool) || !/SAVE|DUMP/.test(e.act)) return; const k = Math.min(23, Math.floor(Math.round((new Date(dIST(e.at)) - new Date(V.d)) / 864e5) * 24 / nd)); if (k >= 0) b[k] += e.rows || 1; });
  else if (V) V.ev.forEach(e => { if (!inSel(e.tool) || !/SAVE|DUMP/.test(e.act)) return; const t = tIST(e.at).split(':').map(Number); const k = Math.floor(((t[0] - 8) * 60 + t[1]) / 35); if (k >= 0 && k < 24) b[k] += e.rows || 1; });
  else evSel().forEach(e => { const k = Math.floor((now - new Date(e.at).getTime()) / 300000); if (k >= 0 && k < 24 && /SAVE|DUMP/.test(e.act)) b[23 - k] += e.rows || 1; });
  const mx = Math.max(4, ...b); x.strokeStyle = PL().grid; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(0, H * i / 4); x.lineTo(W, H * i / 4); x.stroke(); }
  x.strokeStyle = K('#3dff8a'); x.lineWidth = 2; x.shadowColor = K('#3dff8a'); x.shadowBlur = 8; x.beginPath(); b.forEach((v, i) => { const X = i * (W - 10) / 23 + 5, Y = H - 10 - v / mx * (H - 26); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); x.shadowBlur = 0;
  x.fillStyle = PL().dim; x.font = '12.5px monospace'; x.fillText(RG ? nice(V.d).slice(0, 6) : V ? '08:00' : '-2h', 4, H - 2); x.fillText(RG ? nice(V.t).slice(0, 6) : V ? '22:00' : 'now', W - (V ? 50 : 28), H - 2); x.fillStyle = K('#ffd24a'); x.fillText('peak ' + mx + (RG ? ' rows' : V ? ' rows / 35 min' : ' rows / 5 min'), W - 170, 14);
}

/* ---------- project book ---------- */
function paintBook() {
  const L = S.tools.map(t => { const tb = S.tb.filter(x => x.tool === t.id); const g = tb.filter(x => /SAVE|DUMP|LOGIN|EXTRACT|DOWNLOAD/.test(x.act)).reduce((a, x) => a + x.n, 0), r = tb.filter(x => ALERT.test(x.act)).reduce((a, x) => a + x.n, 0); return { t, g, r }; });
  const mx = Math.max(1, ...L.map(x => x.g + x.r));
  $('#book').innerHTML = L.map(x => '<div class="br" style="' + (S.sel !== 'ALL' && S.sel !== x.t.id ? 'opacity:.35' : '') + '"><div class="bar2"><i style="width:' + (x.r / mx * 100) + '%;background:rgba(255,77,106,.6)"></i><i style="width:' + (x.g / mx * 100) + '%;background:rgba(61,255,138,.5)"></i></div><span><b style="color:' + esc(K(x.t.color)) + '">' + pad(x.t.no) + ' ' + esc(x.t.name.split(' ').slice(0, 2).join(' ')) + '</b> <span class="g">' + x.g + '</span>' + (x.r ? ' <span class="rd">' + x.r + '✗</span>' : '') + '</span></div>').join('') || '<div class="empty">No projects</div>';
}
/* ---------- wire inspector ---------- */
function paintWire() {
  const ev = evSel().slice(-17).reverse();
  $('#wire').innerHTML = ev.map((e, i) => '<div class="' + (i < 3 ? 'hl' : '') + '">' + tIST(e.at) + '  <span style="color:' + evCol(e.act) + '">' + esc(e.act.padEnd(14, ' ')).replace(/ /g, '&nbsp;') + '</span> ' + esc(tOf(e.tool).name.padEnd(22, ' ').slice(0, 22)).replace(/ /g, '&nbsp;') + ' ' + esc((e.who || '-').padEnd(12, ' ')).replace(/ /g, '&nbsp;') + ' ' + esc(e.res || '') + (e.pc ? ' · ' + esc(e.pc.slice(0, 10)) : '') + '</div>').join('') || '<div class="mut">No events yet. Open a connected tool and log in: it shows here live.</div>';
  const ev1 = evSel().filter(e => Date.now() - new Date(e.at).getTime() < 3600000);
  const lt = Object.values(S.lat).flat().filter(x => Date.now() - x[0] < 600000); const avg = lt.length ? Math.round(lt.reduce((a, x) => a + x[1], 0) / lt.length) : 0;
  $('#wside').innerHTML = '<div><span>EVENTS · 1H</span><b>' + ev1.length + '</b></div><div><span>ALERTS · 1H</span><b class="' + (ev1.some(e => ALERT.test(e.act)) ? 'rd' : '') + '">' + ev1.filter(e => ALERT.test(e.act)).length + '</b></div><div><span>AVG RESPONSE</span><b>' + avg + ' MS</b></div><div><span>LAST BACKUP</span><b>' + esc(ss('cr_lastbk') ? nice(ss('cr_lastbk')) : '—') + '</b></div>';
}

/* ---------- neural shell (torus + inputs + cards) ---------- */
function spark(c, vals, col) {
  const W = c.clientWidth || 200, H = 34, D = devicePixelRatio || 1; c.width = W * D; c.height = H * D; const x = c.getContext('2d'); x.scale(D, D);
  const mx = Math.max(1, ...vals); x.strokeStyle = col; x.lineWidth = 2; x.shadowColor = col; x.shadowBlur = 8; x.beginPath();
  vals.forEach((v, i) => { const X = i * (W * .85) / Math.max(1, vals.length - 1), Y = H - 5 - v / mx * (H - 12); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke();
  const l = vals.length - 1, X = W * .85, Y = H - 5 - vals[l] / mx * (H - 12); x.fillStyle = col; x.beginPath(); x.arc(X, Y, 3, 0, 7); x.fill();
}
function qSeries(re, k) { const out = new Array(96).fill(0); S.hours.filter(x => inSel(x.tool) && re.test(x.act)).forEach(x => { out[x.h * 4 + x.q] += x[k || 'n']; }); const h = ist(); const end = h.getUTCHours() * 4 + Math.floor(h.getUTCMinutes() / 15); return out.slice(Math.max(0, end - 31), end + 1); }
function paintShell() {
  const f = fillOf(); const cut = (S.opt.cut || '18:00').split(':').map(Number); const n = ist(); let left = (cut[0] * 60 + cut[1]) - (n.getUTCHours() * 60 + n.getUTCMinutes());
  const IN = [
    ['LOGINS', fmt(sumTb(/^LOGIN$/)), 'today · all logins', K('#ff9a2e'), qSeries(/^LOGIN$/)],
    ['ROWS SAVED', fmt(sumTb(/SAVE|DUMP/, 'r')), 'rows pushed to servers', K('#5aa8ff'), qSeries(/SAVE|DUMP/, 'r')],
    ['TIME LEFT', left > 0 ? Math.floor(left / 60) + 'h ' + pad(left % 60) + 'm' : 'CLOSED', 'daily cut-off ' + (S.opt.cut || '18:00'), '#d7e6ff', qSeries(/./)],
    ['TEAM FILL', f.ex ? f.pct + '%' : '—', f.ex ? (f.sv + f.lv) + ' of ' + f.ex + ' done' : 'needs a connected tool', K('#3dff8a'), qSeries(/SAVE/)],
    ['ALERTS', fmt(sumTb(ALERT)), 'wrong pw · wrong id · in use', K('#ff4d6a'), qSeries(ALERT)]
  ];
  const box = $('#inp'); if (!box.childElementCount) box.innerHTML = IN.map((x, i) => '<div class="it" style="--c:' + x[3] + '"><b>' + x[0] + '</b><em id="iv' + i + '"></em><span id="is' + i + '"></span><canvas class="spk" id="ic' + i + '" height="34"></canvas></div>').join('');
  IN.forEach((x, i) => { $('#iv' + i).textContent = x[1]; $('#is' + i).textContent = x[2]; spark($('#ic' + i), x[4].length > 1 ? x[4] : [0, 0], x[3]); });
  const ev = evSel().slice(-10).reverse();
  $('#cards').innerHTML = ev.map(e => { const c = evCol(e.act); return '<div class="fl" style="--c:' + c + '"><b>' + esc((e.who || '-').toUpperCase()) + '</b><i>' + (e.rows ? e.rows + ' rows' : esc(e.act)) + '</i><span>' + tIST(e.at) + ' · ' + esc(tOf(e.tool).name) + ' · ' + esc(e.res || '') + '</span></div>'; }).join('') || '<div class="mut">Waiting for live activity…</div>';
  const last = evSel().filter(e => /SAVE|DUMP/.test(e.act)).slice(-1)[0];
  S.tLabel = [f.ex ? 'TEAM FILL ' + f.pct + '% · ' + f.sv + ' SAVED · ' + f.miss.length + ' MISSING · ' + f.lv + ' LEAVE' : 'CONTROL ROOM V7.7.7 · ' + live().length + ' CONNECTED PROJECTS', last ? 'LAST SAVE · ' + (last.who || '').toUpperCase() + ' · ' + last.rows + ' ROWS · ' + tIST(last.at) + ' · ' + tOf(last.tool).name : 'LAST SAVE · —'];
  S.tColors = S.tools.map(t => t.color);
  const [x, W, H] = cv('hist'); const v = qSeries(/./); const mx = Math.max(1, ...v); v.forEach((n, i) => { x.fillStyle = i === v.length - 1 ? K('#3dff8a') : n / mx > .66 ? K('#ffd24a') : K('#5aa8ff'); const h = n / mx * H; x.fillRect(i * W / v.length, H - h, W / v.length - 2, h); });
}
function cv(id) { const c = document.getElementById(id); const D = devicePixelRatio || 1; const W = c.clientWidth || 300, H = c.clientHeight || +c.getAttribute('height') || 150; c.width = W * D; c.height = H * D; const x = c.getContext('2d'); x.scale(D, D); return [x, W, H]; }

function torus() {
  let c = $('#torus'); let x = c.getContext('2d'); let t = 0, W = 0, H = 0, D = 1;
  const U = 150, V = 40; let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const flares = []; for (let i = 0; i < 380; i++) flares.push([R() * Math.PI * 2, R() * Math.PI * 2, R(), R()]);
  const size = () => { D = devicePixelRatio || 1; W = c.clientWidth; H = c.clientHeight; c.width = W * D; c.height = H * D; x.setTransform(D, 0, 0, D, 0, 0); };
  size(); addEventListener('resize', size);
  function draw() {
    requestAnimationFrame(draw); if ((draw.n = !draw.n) || !seen(c) || S.paused || $('#app').hidden || document.hidden) return;
    /* login/design ke baad naya canvas ban jata hai: purana pakde rehne se beech khaali dikhta tha */
    if (!c.isConnected) { const nc = $('#torus'); if (!nc) return; c = nc; x = c.getContext('2d'); W = -1; }
    if (c.clientWidth !== W || c.clientHeight !== H) size();
    t += .0025; x.clearRect(0, 0, W, H);
    const off = W > 900 ? 250 : 0; const cx = off + (W - off) * .53, cy = H * .56, Rr = Math.min((W - off) * .29, H * .5), r = Rr * .42, tilt = .5;
    const pr = (X, Y, Z) => { const y2 = Y * Math.cos(tilt) - Z * Math.sin(tilt), z2 = Y * Math.sin(tilt) + Z * Math.cos(tilt), k = 700 / (700 + z2); return [cx + X * k, cy + y2 * k, z2]; };
    const pts = [];
    for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const u = i / U * Math.PI * 2 + t, v = j / V * Math.PI * 2; const p = pr((Rr + r * Math.cos(v)) * Math.cos(u), r * Math.sin(v), (Rr + r * Math.cos(v)) * Math.sin(u)); p.push(u, v, i); pts.push(p); }
    pts.sort((a, b) => b[2] - a[2]);
    const cols = S.tColors && S.tColors.length ? S.tColors : [K('#5aa8ff')];
    for (const p of pts) { const depth = (p[2] + Rr + r) / (2 * (Rr + r)); const a = .22 + .78 * (1 - depth); const gold = p[4] > 2.4 && p[4] < 3.9; x.globalAlpha = a; x.fillStyle = gold ? PL().gold : (p[5] % 25 === 0 ? K(cols[Math.floor(p[5] / 25) % cols.length]) : PL().dot); const s = 1.1 + (1 - depth) * 1.6; x.fillRect(p[0], p[1], s, s); }
    x.globalAlpha = 1;
    for (const f of flares) { const u = f[0] + t, v = f[1]; if (Math.abs(Math.cos(u)) < .72) continue; const L = 1.12 + f[2] * .32; const a = pr((Rr + r * Math.cos(v)) * Math.cos(u), r * Math.sin(v), (Rr + r * Math.cos(v)) * Math.sin(u)), b = pr((Rr + r * L * Math.cos(v)) * Math.cos(u), r * L * Math.sin(v), (Rr + r * L * Math.cos(v)) * Math.sin(u)); x.strokeStyle = f[3] > .85 ? 'rgba(255,90,110,.75)' : f[3] > .6 ? 'rgba(120,255,170,.6)' : 'rgba(255,210,90,.65)'; x.lineWidth = 1; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
    if (off) { const cr = c.getBoundingClientRect(); const zk = ZK(c); $$('#inp .it').forEach((el, i) => { const e = el.getBoundingClientRect(); const sx = (e.right - cr.left) / zk - 14, sy = (e.bottom - cr.top) / zk - 12; const col = getComputedStyle(el).getPropertyValue('--c').trim(); const ang = Math.PI * (.85 + i * .12) + t; const tx = cx + Math.cos(ang) * Rr * .95, ty = cy + Math.sin(ang) * Rr * .45;
      for (let k = 0; k < 3; k++) { const c1 = [sx + 120, sy - 40 + k * 30], c2 = [tx - 160, ty - 80 + k * 40], e2 = [tx + k * 16, ty + k * 10]; x.strokeStyle = col; x.globalAlpha = .55 - k * .15; x.lineWidth = 1.1; x.beginPath(); x.moveTo(sx, sy); x.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], e2[0], e2[1]); x.stroke();
        const m = ((t * 40 + k * .33 + i * .17) % 1); const B = (a0, a1, a2, a3) => Math.pow(1 - m, 3) * a0 + 3 * Math.pow(1 - m, 2) * m * a1 + 3 * (1 - m) * m * m * a2 + m * m * m * a3; x.globalAlpha = 1; x.fillStyle = PL().hi; x.beginPath(); x.arc(B(sx, c1[0], c2[0], e2[0]), B(sy, c1[1], c2[1], e2[1]), 2.6, 0, 7); x.fill(); }
      x.globalAlpha = 1; x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 12; x.beginPath(); x.arc(sx, sy, 5, 0, 7); x.fill(); x.shadowBlur = 0; }); }
    if (S.tLabel) { x.textAlign = 'center'; x.font = '14px monospace'; x.fillStyle = K('#ffd24a'); x.fillText(S.tLabel[0], cx, Math.max(16, cy - Rr * .98)); x.fillStyle = PL().hi; x.fillText(S.tLabel[1], cx, Math.max(34, cy - Rr * .86)); x.textAlign = 'left'; }
  }
  draw();
}

/* ---------- execution tape ---------- */
const TF = { p: '', e: '', q: '', n: 100 };
const TFE = { LOGIN: /^LOGIN$|PC LINKED|PASSWORD SET/, SAVE: /SAVE|DUMP|IMPORT|LEAVE/, ALERT: /WRONG|IN USE|BLOCKED|SKIPPED/, ADMIN: /ADMIN|SETTING/, DEL: /DELETE|BACKUP|RESTORE/ };
function tapeEv() {
  const q = TF.q.toLowerCase();
  return S.ev.filter(e => (TF.p ? e.tool === TF.p : inSel(e.tool)) && (!TF.e || TFE[TF.e].test(e.act || '')) && (!q || ((e.who || '') + ' ' + (e.res || '') + ' ' + (e.pc || '') + ' ' + (e.act || '')).toLowerCase().includes(q)));
}
function paintTapeFil() {
  const sel = $('#tfP'); if (!sel) return;
  const html = '<option value="">ALL PROJECTS (' + S.tools.length + ')</option>' + S.tools.map(t => '<option value="' + esc(t.id) + '">' + pad(t.no) + ' · ' + esc(t.name) + '</option>').join('');
  if (sel._h !== html) { sel.innerHTML = html; sel._h = html; } sel.value = TF.p;
  if (!sel._on) { sel._on = 1; sel.onchange = () => { TF.p = sel.value; paintTape(); }; $('#tfE').onchange = (e) => { TF.e = e.target.value; paintTape(); }; $('#tfN').onchange = (e) => { TF.n = +e.target.value; paintTape(); }; let qt = 0; $('#tfQ').oninput = (e) => { clearTimeout(qt); qt = setTimeout(() => { TF.q = e.target.value; paintTape(); }, 200); }; }
}
function paintTape() {
  paintTapeFil(); const all = tapeEv(); const ev = all.slice(-(TF.n || 80)).reverse();
  if ($('#tapeN')) $('#tapeN').textContent = '● LIVE · ' + ev.length + ' of ' + all.length + ' shown' + (TF.p || TF.e || TF.q ? ' · FILTER ON' : '');
  $('#tape').innerHTML = ev.map(e => { const c = evCol(e.act); return '<tr><td class="mut">' + tIST(e.at) + '</td><td style="color:' + esc(K(tOf(e.tool).color)) + '">' + esc(tOf(e.tool).name) + '</td><td style="color:' + c + '">' + esc(e.act) + '</td><td class="bl">' + esc(e.who || '-') + '</td><td>' + (e.rows || '-') + '</td><td class="mut">' + esc((e.pc || '').slice(0, 12)) + '</td><td style="max-width:320px;overflow:hidden;text-overflow:ellipsis" title="' + esc(e.res || '') + '">' + esc(e.res || '') + (e.pw ? ' <span class="rd">[' + esc(e.pw) + ']</span>' : '') + '</td></tr>'; }).join('') || '<tr><td colspan="7" class="empty">No events yet</td></tr>';
  const sv = evSel().filter(e => /SAVE|DUMP/.test(e.act)); const last = sv[sv.length - 1]; const h1 = sv.filter(e => Date.now() - new Date(e.at).getTime() < 3600000);
  const rows = sumTb(/SAVE|DUMP/, 'r'), n = sumTb(/SAVE|DUMP/);
  $('#tapeK').innerHTML = '<div style="--c:' + K(K('#3dff8a')) + '"><span>LAST SAVE</span><b>' + (last ? last.rows + ' · ' + esc((last.who || '').toUpperCase()) : '—') + '</b></div><div style="--c:' + K('#d7e6ff') + '"><span>AVG ROWS / SAVE</span><b>' + (n ? (rows / n).toFixed(1) : '0') + '</b></div><div style="--c:' + K(K('#5aa8ff')) + '"><span>SAVES · 1H</span><b>' + h1.length + '</b></div><div style="--c:' + K(K('#ffd24a')) + '"><span>ALERTS · TODAY</span><b>' + sumTb(ALERT) + '</b></div>';
}
/* ---------- PROJECT SKYLINE: isometric 3D blocks (live, animated) ---------- */
function skyData() {
  const by = {}; (S.tb || []).forEach(x => { const o = by[x.tool] = by[x.tool] || { n: 0, r: 0, w: 0 }; o.n += x.n; if (/SAVE|DUMP/.test(x.act)) o.r += x.r; if (ALERT.test(x.act)) o.w += x.n; });
  return S.tools.map(t => Object.assign({ t }, by[t.id] || { n: 0, r: 0, w: 0 }));
}
function paintSky() {
  const c = $('#sky'); if (!c) return; S._sky = skyData(); const tot = S._sky.reduce((a, x) => a + x.n, 0);
  if ($('#skyT')) $('#skyT').textContent = fmt(tot) + ' EVENTS TODAY · LIVE';
  /* pause button + mouse wheel se aage-peeche */
  const pb = $('#skyP'); if (pb && !pb._on) { pb._on = 1; pb.onclick = () => { S._skyPause = !S._skyPause; pb.textContent = S._skyPause ? '▶' : '⏸'; }; }
  if (!c._wh) { c._wh = 1; c.addEventListener('wheel', (e) => { e.preventDefault(); S._skyOff = ((S._skyOff || 0) + (e.deltaY || e.deltaX) * 0.0006 + 10) % 1; }, { passive: false }); }
  if (S._skyOn) return; S._skyOn = 1; S._skyH = {}; let last = 0, prevT = 0;
  const shade = (hex, f) => { const h = String(hex).replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(z => z + z).join('') : h, 16) || 0x5aa8ff; let r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; r = Math.min(255, Math.round(r * f)); g = Math.min(255, Math.round(g * f)); b = Math.min(255, Math.round(b * f)); return 'rgb(' + r + ',' + g + ',' + b + ')'; };
  const frame = (ts) => {
    requestAnimationFrame(frame); if (document.hidden || !seen($('#sky')) || ts - last < 45) return; last = ts;
    const [x, W, H] = cv('sky'); const L = S._sky || []; const n = L.length; if (!n) return; const T = ts / 1000;
    const sk = $('#sky'); if (sk && !sk._wh) { sk._wh = 1; sk.addEventListener('wheel', (e) => { e.preventDefault(); S._skyOff = ((S._skyOff || 0) + (e.deltaY || e.deltaX) * 0.0006 + 10) % 1; }, { passive: false }); }
    const dt = prevT ? Math.min(0.2, T - prevT) : 0; prevT = T; if (!S._skyPause) S._skyOff = ((S._skyOff || 0) + dt / 90) % 1; const OFF = S._skyOff || 0;
    x.fillStyle = PL().bg2; x.fillRect(0, 0, W, H);
    /* ground grid (isometric) */
    x.strokeStyle = PL().grid; x.lineWidth = 1; const cs = 0.5;
    for (let k = -20; k < 40; k++) { x.beginPath(); x.moveTo(k * 40, H); x.lineTo(k * 40 + H / cs, 0); x.stroke(); }
    const mx = Math.max(5, ...L.map(z => z.n)); const bw = Math.max(16, Math.min(40, W * 0.5 / n)); const maxH = H * 0.36;
    /* conveyor: buildings ek side se aate hain, doosri side nikal jaate hain (angle same) */
    const P = L.map((z, i) => { const f = ((i / n) + OFF) % 1; const fade = Math.min(1, f / 0.06, (1 - f) / 0.06); return { z, f, fade, bx: 40 + f * (W * 0.62), by: H * 0.78 - f * (H * 0.58) }; }).sort((a, b) => a.f - b.f);
    /* scanning light along the diagonal */
    const sf = (T * 0.18) % 1.3 - 0.15; const sx = 40 + sf * W * 0.62, sy = H * 0.78 - sf * H * 0.58; const gr = x.createRadialGradient(sx, sy, 0, sx, sy, 120); gr.addColorStop(0, 'rgba(90,168,255,.22)'); gr.addColorStop(1, 'rgba(90,168,255,0)'); x.fillStyle = gr; x.fillRect(sx - 120, sy - 120, 240, 240);
    /* label stripes (front, down-right) */
    x.save(); P.forEach(({ z, bx, by, fade }) => { const col = K(z.t.color || '#5aa8ff'); const sel = S.sel === 'ALL' || S.sel === z.t.id; x.globalAlpha = (sel ? 1 : .35) * Math.max(0, fade);
      x.save(); x.translate(bx + bw * 0.9, by + bw * 0.25); x.rotate(Math.atan(0.5)); const len = Math.min(460, W * 0.28); const g2 = x.createLinearGradient(0, 0, len, 0); g2.addColorStop(0, shade(col.startsWith('#') ? col : '#5aa8ff', .55)); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(0, -9, len, 18);
      x.fillStyle = PL().hi; x.font = '800 12px monospace'; x.fillText(pad(z.t.no) + ' ' + String(z.t.name).slice(0, 22), 8, 4); x.fillStyle = K('#ffd24a'); x.font = '700 11.5px monospace'; x.fillText(fmt(z.n) + ' ev' + (z.r ? ' · ' + fmt(z.r) + ' rows' : '') + (z.w ? ' · ⚠' + z.w : ''), Math.min(len - 150, 210), 4); x.restore(); }); x.restore();
    /* blocks back to front */
    for (let i = n - 1; i >= 0; i--) { const { z, bx, by, fade } = P[i]; const col = K(z.t.color || '#5aa8ff'); const base = col.startsWith('#') ? col : '#5aa8ff';
      const tgt = 6 + (z.n / mx) * maxH; const cur = S._skyH[z.t.id] == null ? 0 : S._skyH[z.t.id]; const h = cur + (tgt - cur) * 0.08; S._skyH[z.t.id] = h;
      const sel = S.sel === 'ALL' || S.sel === z.t.id; x.globalAlpha = (sel ? 1 : .35) * Math.max(0, fade); const w = bw, d = bw * 0.5;
      /* left face */ x.fillStyle = shade(base, .55); x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + w * .5, by + d * .5); x.lineTo(bx + w * .5, by + d * .5 - h); x.lineTo(bx, by - h); x.closePath(); x.fill();
      /* right face */ x.fillStyle = shade(base, .8); x.beginPath(); x.moveTo(bx + w * .5, by + d * .5); x.lineTo(bx + w, by); x.lineTo(bx + w, by - h); x.lineTo(bx + w * .5, by + d * .5 - h); x.closePath(); x.fill();
      /* window lines */ x.strokeStyle = 'rgba(255,255,255,.10)'; for (let yy = 8; yy < h - 4; yy += 8) { x.beginPath(); x.moveTo(bx + 2, by - yy); x.lineTo(bx + w * .5, by + d * .5 - yy); x.lineTo(bx + w - 2, by - yy); x.stroke(); }
      /* top face + pulse */ const pul = z.n ? 0.6 + 0.4 * Math.sin(T * 3 + i) : 0.4; x.fillStyle = shade(base, 1.15); x.shadowColor = base; x.shadowBlur = 14 * pul; x.beginPath(); x.moveTo(bx, by - h); x.lineTo(bx + w * .5, by - h - d * .5); x.lineTo(bx + w, by - h); x.lineTo(bx + w * .5, by - h + d * .5); x.closePath(); x.fill(); x.shadowBlur = 0;
      x.fillStyle = PL().hi; x.font = '800 12px monospace'; x.textAlign = 'center'; x.fillText(fmt(z.n), bx + w * .5, by - h - d * .5 - 5); x.textAlign = 'left'; }
    x.globalAlpha = 1;
  };
  requestAnimationFrame(frame);
}
/* ---------- HEAT GRID: project × last 14 days ---------- */
function paintHeat() {
  const box = $('#heat'); if (!box) return; const D = []; for (let i = 13; i >= 0; i--) D.push(addDays(S.today, -i));
  const m = {}; (S.days || []).forEach(x => { (m[x.tool] = m[x.tool] || {})[x.d] = x; });
  const col = (p) => p >= .8 ? '#1fbf6a' : p >= .6 ? '#7ad35a' : p >= .4 ? '#d7e24a' : p >= .25 ? '#ffc44a' : p >= .12 ? '#ff9a3c' : '#ff5a5a';
  const T = S.tools.filter(t => inSel(t.id));
  box.innerHTML = '<table><thead><tr><th class="n">PROJECT</th>' + D.map(d => '<th>' + d.slice(8) + '<br><small>' + ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][new Date(d + 'T00:00:00Z').getUTCDay()] + '</small></th>').join('') + '<th>14D</th></tr></thead><tbody>' +
    T.map(t => { const r = m[t.id] || {}; const useRows = D.some(d => r[d] && r[d].r); const v = D.map(d => r[d] ? (useRows ? r[d].r : r[d].n) : 0); const mx = Math.max(1, ...v); const sum = v.reduce((a, b) => a + b, 0);
      return '<tr><td class="n" style="color:' + esc(K(t.color)) + '">' + pad(t.no) + ' ' + esc(String(t.name).slice(0, 18)) + '</td>' + v.map((x, i) => '<td class="' + (x ? '' : 'z') + (D[i] === S.today ? ' today' : '') + '" style="background:' + (x ? col(x / mx) : '') + '" title="' + esc(t.name) + ' · ' + nice(D[i]) + ' · ' + x + (useRows ? ' rows' : ' events') + (r[D[i]] && r[D[i]].w ? ' · ' + r[D[i]].w + ' alerts' : '') + '">' + (x ? fmt(x) : '·') + '</td>').join('') + '<td class="n"><b>' + fmt(sum) + '</b> <span class="mut">' + (useRows ? 'rows' : 'ev') + '</span></td></tr>'; }).join('') + '</tbody></table>';
}
/* ---------- month funnel ---------- */
function paintFunnel() {
  const m = S.today.slice(0, 7); const [y, mo] = m.split('-').map(Number); const nd = new Date(Date.UTC(y, mo, 0)).getUTCDate(); const td = +S.today.slice(8);
  const v = new Array(nd).fill(0); S.days.filter(x => inSel(x.tool) && x.d.startsWith(m)).forEach(x => { v[+x.d.slice(8) - 1] += x.r; });
  const [x, W, H] = cv('fun'); x.strokeStyle = PL().grid; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, H * i / 6); x.lineTo(W, H * i / 6 + 18); x.stroke(); }
  const L = 50, Rx = W - 150; x.strokeStyle = 'rgba(150,170,220,.25)'; x.beginPath(); x.moveTo(L, H * .12); x.quadraticCurveTo(W * .5, H * .05, Rx, H * .45); x.moveTo(L, H * .88); x.quadraticCurveTo(W * .5, H * .98, Rx, H * .55); x.stroke();
  const mx = Math.max(10, ...v); const act = v.slice(0, td); const avg = act.length ? act.reduce((a, b) => a + b, 0) / act.length : 0; const pts = act.map((n, i) => [L + i * (Rx - L) / Math.max(1, nd - 1), H * .82 - n / mx * H * .64]);
  for (let i = 1; i < pts.length; i++) { x.strokeStyle = act[i] >= avg ? K('#3dffb0') : K('#ff4d6a'); x.lineWidth = 3; x.shadowColor = x.strokeStyle; x.shadowBlur = 10; x.beginPath(); x.moveTo(pts[i - 1][0], pts[i - 1][1]); x.lineTo(pts[i][0], pts[i][1]); x.stroke(); }
  x.shadowBlur = 0; x.fillStyle = PL().dim; x.font = '12.5px monospace'; [1, 8, 15, 22, nd].forEach(d => x.fillText(pad(d), L + (d - 1) * (Rx - L) / (nd - 1) - 6, H - 4));
  if (pts.length) { const [ex, ey] = pts[pts.length - 1]; x.strokeStyle = PL().hi; x.lineWidth = 1; x.beginPath(); x.ellipse(ex + 6, ey + 6, 16, 30, 0, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex, ey, 4, 0, 7); x.fill(); x.fillStyle = K('#ffd24a'); x.font = '12px monospace'; x.fillText('TODAY ' + fmt(act[act.length - 1]) + ' ROWS', Math.min(ex + 26, W - 140), ey - 6); x.fillText('AVG ' + fmt(Math.round(avg)) + ' / DAY', Math.min(ex + 26, W - 140), ey + 12); }
  const tot = v.reduce((a, b) => a + b, 0); const bkp = Object.values(S.bk).reduce((a, b) => a + (b || 0), 0);
  $('#funK').innerHTML = '<div style="--c:' + K(K('#3dff8a')) + '"><span>DAYS TO MONTH END</span><b>' + (nd - td) + '</b></div><div style="--c:' + K(K('#5aa8ff')) + '"><span>HUB STORAGE · 1 GB</span><b>' + (S.db.bytes ? (S.db.bytes / 1048576).toFixed(1) + ' MB' : '—') + '</b></div><div style="--c:' + (bkp ? K('#ff9a2e') : K('#3dff8a')) + '"><span>BACKUP PENDING</span><b>' + bkp + '</b></div><div style="--c:' + K(K('#3dff8a')) + '"><span>MONTH ROWS</span><b>' + fmt(tot) + '</b></div>';
  $('#funT').textContent = MON[mo - 1].toUpperCase() + ' ' + y;
}
/* ---------- candles + response time ---------- */
function paintCandles() {
  const v = qSeries(/SAVE|DUMP/, 'r'), n = qSeries(/./); const [x, W, H] = cv('cdl'); const k = v.length, w = W / Math.max(1, k);
  x.strokeStyle = PL().grid; x.setLineDash([3, 4]); for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(0, H * i / 4); x.lineTo(W, H * i / 4); x.stroke(); } x.setLineDash([]);
  const mx = Math.max(5, ...v, ...n); let prev = 0;
  v.forEach((val, i) => { const up = val >= prev; const y = (q) => H - 12 - q / mx * (H - 24); x.strokeStyle = x.fillStyle = up ? K('#3dff8a') : K('#ff4d6a'); x.beginPath(); x.moveTo(i * w + w / 2, y(Math.max(val, prev, n[i]))); x.lineTo(i * w + w / 2, y(0)); x.stroke(); x.fillRect(i * w + 2, y(Math.max(val, prev)), Math.max(2, w - 4), Math.max(2, Math.abs(y(val) - y(prev)))); prev = val; });
  x.fillStyle = PL().dim; x.font = '12.5px monospace'; x.fillText('15-min buckets · last 8 hours · rows', 4, 12);
  $('#cdlT').textContent = '▲ ' + fmt(v.reduce((a, b) => a + b, 0)) + ' ROWS';
}
function paintLat() {
  const [x, W, H] = cv('lat'); x.fillStyle = PL().bg2; x.fillRect(0, 0, W, H);
  const ser = Object.keys(S.lat).filter(k => S.lat[k].length).map(k => [k, S.lat[k]]); const all = ser.flatMap(s => s[1].map(p => p[1])); const mx = Math.max(200, ...all);
  const t0 = Date.now() - 3600000;
  for (let i = 1; i < 5; i++) { x.strokeStyle = 'rgba(61,255,138,.18)'; x.beginPath(); x.moveTo(i * W / 5, 6); x.lineTo(i * W / 5, H - 14); x.stroke(); }
  ser.forEach(([k, pts]) => { x.strokeStyle = k === 'HUB' ? '#e8d27a' : tOf(k).color; x.lineWidth = 1.5; x.beginPath(); pts.forEach((p, i) => { const X = Math.max(0, (p[0] - t0) / 3600000 * W), Y = H - 16 - p[1] / mx * (H - 30); i ? (x.lineTo(X, x._ly), x.lineTo(X, Y)) : x.moveTo(X, Y); x._ly = Y; }); x.stroke(); });
  x.fillStyle = PL().dim; x.font = '12.5px monospace'; ['-60m', '-45m', '-30m', '-15m', 'now'].forEach((t, i) => x.fillText(t, i * (W - 30) / 4, H - 2));
  const last = (k) => { const a = S.lat[k] || []; return a.length ? a[a.length - 1][1] : 0; };
  $('#lside').innerHTML = '<div><span>HUB (THIS SERVER)</span><b>' + last('HUB') + ' MS</b></div>' + live().slice(0, 4).map(t => '<div style="border-color:' + esc(t.color) + '"><span>' + esc(t.name.split(' ').slice(0, 2).join(' ')) + '</span><b>' + (last(t.id) || '—') + ' MS</b></div>').join('');
}


/* ================= FIELD DESIGN (poster style) ================= */
const A = (h, a) => { const n = parseInt(String(h).slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; };
function cvE(c) { const D = devicePixelRatio || 1, W = c.clientWidth || 100, H = c.clientHeight || 100; c.width = W * D; c.height = H * D; const x = c.getContext('2d'); x.scale(D, D); return [x, W, H]; }
let fsd = 7; const FR = () => (fsd = (fsd * 16807) % 2147483647) / 2147483647;
function fData() {
  const lg = sumTb(/^LOGIN$/), wp = sumTb(/WRONG PASSWORD/), wid = sumTb(/WRONG ID/), iu = sumTb(/ID IN USE/), sv = sumTb(/SAVE|DUMP/);
  const f = fillOf(); const lt = Object.values(S.lat).flat().filter(x => Date.now() - x[0] < 600000); const lat = lt.length ? lt.reduce((a, x) => a + x[1], 0) / lt.length : 0;
  const L = live(); const bkp = Object.values(S.bk).reduce((a, x) => a + (x || 0), 0); const okBk = L.filter(t => !S.bk[t.id]).length;
  return { lg, wp, wid, iu, sv, f, lat, bkp,
    forces: [['TEAM FILL', f.ex ? f.pct : 0, 0], ['SAVE FLOW', lg ? Math.min(100, Math.round(sv / lg * 100)) : 0, 0], ['LOGIN SUCCESS', lg + wp + wid + iu ? Math.round(lg / (lg + wp + wid + iu) * 100) : 100, 0], ['BACKUP SYNC', L.length ? Math.round(okBk / L.length * 100) : 100, 0],
      ['WRONG PW', lg + wp ? Math.round(wp / (lg + wp) * 100) : 0, 1], ['ID IN USE', lg + iu ? Math.round(iu / (lg + iu) * 100) : 0, 1], ['HUB STORAGE', Math.round((S.db.bytes || 0) / 10737418.24 * 10) / 10, 0], ['SERVER SPEED', lat ? Math.max(0, Math.round(100 - lat / 20)) : 100, 0]] };
}
function ring(c, v, col, r, w, txt) { const [x, W, H] = cvE(c); const P = PL(); x.lineWidth = w; x.strokeStyle = P.grid; x.beginPath(); x.arc(W / 2, H / 2, r, 0, 7); x.stroke(); x.strokeStyle = col; x.shadowColor = col; x.shadowBlur = S.lt ? 0 : 10; x.beginPath(); x.arc(W / 2, H / 2, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(.02, Math.min(1, v / 100))); x.stroke(); x.shadowBlur = 0; if (txt) { x.fillStyle = P.hi; x.font = '300 34px "Segoe UI",sans-serif'; x.textAlign = 'center'; x.fillText(txt, W / 2, H / 2 + 12); } else { x.strokeStyle = P.dim; x.lineWidth = 1; x.beginPath(); x.arc(W / 2, H / 2, r * .55, 0, 7); x.stroke(); x.fillStyle = col; x.beginPath(); x.arc(W / 2, H / 2, 3, 0, 7); x.fill(); } }
function paintField() {
  if (!$('#fFld')) return; const P = PL(); const d = fData();
  /* 8 forces */
  const fb = $('#fForces'); if (fb.childElementCount !== 8) fb.innerHTML = d.forces.map((f, i) => '<div><canvas id="fc' + i + '"></canvas><span>' + f[0] + '</span><b id="fv' + i + '"></b></div>').join('');
  d.forces.forEach((f, i) => { ring($('#fc' + i), f[1], f[2] ? P.rd : P.ac, 25, 5); $('#fv' + i).textContent = f[1] + '%'; $('#fv' + i).style.color = f[2] ? P.rd : P.ac; });
  /* legend */
  fsd = 7; (() => { const [x, W, H] = cvE($('#fLeg')); for (let i = 0; i < 3000; i++) { const a = FR() * 7, r = Math.pow(FR(), 1.8) * W * .45; const dd = 1 - r / (W * .45); x.fillStyle = dd > .85 ? P.am : dd > .7 ? P.rd : A(P.ac, dd); x.fillRect(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * .8, 1.3, 1.3); } x.strokeStyle = A(P.ac, .25); for (let k = 1; k < 6; k++) { x.beginPath(); x.ellipse(W / 2, H / 2, k * 15, k * 11, .3, 0, 7); x.stroke(); } })();
  (() => { const [x, W, H] = cvE($('#fBar')); const g = x.createLinearGradient(0, 10, 0, H - 10); g.addColorStop(0, P.ac); g.addColorStop(.5, P.am); g.addColorStop(.8, P.rd); g.addColorStop(1, S.lt ? '#fdd' : '#300'); x.fillStyle = g; x.fillRect(6, 10, 12, H - 20); x.fillStyle = P.dim; x.font = '10px monospace'; ['100%', '75%', '50%', '25%', '0%'].forEach((t, i) => x.fillText(t, 24, 14 + i * (H - 24) / 4)); })();
  /* numbered projects in the field */
  const pl = $('#fPlist'); const sig = S.tools.map(t => t.id + t.name + t.ver + t.color + t.url).join() + S.lt;
  if (pl.dataset.sig !== sig) { pl.dataset.sig = sig; pl.innerHTML = S.tools.map(t => '<div class="f-pr" data-fr="' + esc(t.id) + '" style="--c:' + esc(K(t.color)) + '"><span class="n" data-pick="' + esc(t.id) + '" title="Show only this project">' + pad(t.no) + '</span><span class="nm" data-cpo="' + esc(t.id) + '" title="Open controls">' + esc(t.name) + '<small class="fc"></small></span><a class="ib' + (t.url ? '' : ' off') + '" href="' + esc(t.url || '#') + '" target="_blank" rel="noopener" title="Open link">↗</a><button class="ib" data-lg="' + esc(t.id) + '" title="Download log">⬇</button><button class="ib" data-cpo="' + esc(t.id) + '" title="Controls">⚙</button></div>').join(''); }
  S.tools.forEach(t => { const r = pl.querySelector('[data-fr="' + CSS.escape(t.id) + '"]'); if (!r) return; r.classList.toggle('sel', S.sel === t.id); r.querySelector('.fc').textContent = (t.ver || '') + ' · ' + S.tb.filter(x => x.tool === t.id).reduce((a, x) => a + x.n, 0) + ' today' + (t.hasKey ? ' · ● live' : t.url ? ' · link only' : ' · no link'); });
  $('#fScr').textContent = '↕ SCROLL · ' + S.tools.length + ' PROJECTS · ' + live().length + ' CONNECTED';
  /* call-outs: latest alerts & admin actions */
  const al = evSel().filter(e => ALERT.test(e.act) || /DELETE|ADMIN|RESET|BACKUP|LEAVE/.test(e.act)).slice(-5).reverse();
  const slots = [[.47, .2], [.56, .29], [.63, .5], [.59, .67], [.47, .82]];
  const bk = ss('cr_lastbk'); const nmv = (n) => n.split(' ').slice(0, 2).join(' ');
  $('#fCalls').innerHTML = al.map((e, i) => '<div class="f-call" style="left:' + (slots[i][0] * 100 + 1.2) + '%;top:' + (slots[i][1] * 100 - 1.5) + '%"><b>' + esc(e.act) + '</b><br>' + esc(e.who || '-') + ' · ' + esc(nmv(tOf(e.tool).name)) + '<br><span style="color:var(--mu)">' + tIST(e.at) + '</span></div>').join('') +
    '<div class="f-call" style="right:22px;top:110px;text-align:right"><b>BACKUP</b> ' + (bk ? nice(bk) + ' ✓' : '—') + '<br>' + (d.bkp ? d.bkp + ' date(s) pending' : 'nothing pending') + '</div>' +
    '<div class="f-call" style="right:22px;bottom:22px;text-align:right"><b>NEON</b> · 1 GB EACH<br>HUB ' + ((S.db.bytes || 0) / 1048576).toFixed(1) + ' MB · ' + fmt(S.db.events || 0) + ' events</div>';
  S.fSlots = al.length ? slots.slice(0, al.length) : [];
  /* momentum / collapse */
  const hs = (h0, h1, re, k) => S.hours.filter(x => inSel(x.tool) && x.h >= h0 && x.h < h1 && re.test(x.act)).reduce((a, x) => a + x[k || 'n'], 0);
  const mom = [['09–12', 'first logins', hs(9, 12, /SAVE|DUMP|LOGIN/)], ['12–15', 'rows building', hs(12, 15, /SAVE|DUMP|LOGIN/)], ['15–19', 'peak saves', hs(15, 19, /SAVE|DUMP|LOGIN/)]];
  const col = [['WRONG PW', 'login pulse', d.wp + d.wid], ['ID IN USE', 'PC blocked', d.iu], ['MISSING', 'not saved', d.f.miss.length]];
  [['#fMom', mom, 0], ['#fCol', col, 1]].forEach(([id, arr, red]) => { const b = $(id); if (b.childElementCount !== 3) b.innerHTML = arr.map((m, i) => '<div><canvas></canvas><p></p></div>').join(''); [...b.children].forEach((el, i) => { const m = arr[i]; el.querySelector('p').innerHTML = m[0] + ' · <b>' + m[2] + '</b><small>' + m[1] + '</small>'; fsd = 11 + i; const [x, W, H] = cvE(el.querySelector('canvas')); const n = Math.min(500, 40 + m[2] * (red ? 30 : 6)); for (let k = 0; k < n; k++) { x.fillStyle = red ? A(P.rd, FR()) : A(P.ac, FR()); x.fillRect(FR() * W, FR() * H, 1.4, 1.4); } if (!red) { for (let k = 0; k < Math.min(14, 2 + m[2] / 8); k++) { x.strokeStyle = A(P.ac, .5); x.beginPath(); x.moveTo(FR() * W, H); x.bezierCurveTo(W * .3, H * .6, W * .7, H * .4, FR() * W, 0); x.stroke(); } } else if (m[2]) { const g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.min(40, 14 + m[2] * 4)); g.addColorStop(0, P.am); g.addColorStop(1, A(P.rd, 0)); x.fillStyle = g; x.beginPath(); x.arc(W / 2, H / 2, 40, 0, 7); x.fill(); } }); });
  [['#fUp', qSeries(/SAVE|DUMP/, 'r'), P.ac, 'ROWS SAVED · LAST 8 HOURS'], ['#fDn', qSeries(ALERT), P.rd, 'ALERTS · LAST 8 HOURS']].forEach(([id, v, c, lb]) => { const [x, W, H] = cvE($(id)); x.strokeStyle = P.grid; x.beginPath(); x.moveTo(0, H - 12); x.lineTo(W, H - 12); x.stroke(); x.fillStyle = P.dim; x.font = '10px monospace'; x.fillText(lb, 4, 10); const mx = Math.max(3, ...v); x.strokeStyle = c; x.lineWidth = 1.8; x.shadowColor = c; x.shadowBlur = S.lt ? 0 : 6; x.beginPath(); v.forEach((n, i) => { const X = i * W / Math.max(1, v.length - 1), Y = H - 14 - n / mx * (H - 30); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); x.shadowBlur = 0; });
  /* layers */
  (() => { const [x, W, H] = cvE($('#fDisc')); ['#e8c06a', '#d9d070', '#9fe07a', '#5fd0a0', '#4fb4ff', '#3a7fff'].forEach((c, i) => { const y = 28 + i * 37; x.fillStyle = c + '40'; x.strokeStyle = c; x.shadowColor = c; x.shadowBlur = S.lt ? 0 : 12; x.lineWidth = 1.5; x.beginPath(); x.ellipse(W / 2, y, 84, 13, 0, 0, 7); x.fill(); x.stroke(); x.shadowBlur = 0; }); })();
  const lv = d.f.lv; $('#fSteps').innerHTML = [['🔐', 'LOGIN', fmt(d.lg) + ' today'], ['💾', 'SAVE', fmt(sumTb(/SAVE|DUMP/, 'r')) + ' rows'], ['✏', 'LEAD CHECK', fmt(sumTb(/EDIT/)) + ' edits · ' + lv + ' leave'], ['📢', 'LOUDSPEAKER', S.annOn ? 'ON' : 'off'], ['💽', 'BACKUP', d.bkp ? d.bkp + ' pending' : 'all done'], ['🗄', 'SERVER CLEAN', 'old data auto-removed']].map(x => '<div><i>' + x[0] + '</i><span>' + x[1] + '<small>' + x[2] + '</small></span></div>').join('');
  $('#fBk').innerHTML = '<span style="color:' + (d.bkp ? P.rd : P.ac) + '">BACKUP PENDING: ' + d.bkp + ' · STATUS ' + (d.bkp ? 'TAKE BACKUP' : 'OK') + '</span>';
  /* alerts icons */
  const ints = [['WRONG PW', d.wp, 'today'], ['ID IN USE', d.iu, 'today'], ['MISSING', d.f.miss.length, 'not saved'], ['WRONG ID', d.wid, 'unknown']];
  const ib = $('#fInts'); if (ib.childElementCount !== 4) ib.innerHTML = ints.map(() => '<div><canvas></canvas><p></p></div>').join('');
  [...ib.children].forEach((el, i) => { const m = ints[i]; el.querySelector('p').innerHTML = m[0] + '<small>' + m[1] + ' ' + m[2] + '</small>'; fsd = 21 + i; const [x, W, H] = cvE(el.querySelector('canvas')); x.strokeStyle = P.grid; for (let r = 10; r < 36; r += 8) { x.beginPath(); x.arc(W / 2, H / 2, r, 0, 7); x.stroke(); } x.strokeStyle = m[1] ? P.rd : P.ac; x.lineWidth = 2; x.beginPath(); x.arc(W / 2, H / 2, 34, -1.5, -1.5 + Math.min(1, m[1] / 10) * 6.28 + .05); x.stroke(); for (let k = 0; k < 40; k++) { x.fillStyle = A(P.ac, FR()); x.fillRect(W / 2 + (FR() - .5) * 50, H / 2 + (FR() - .5) * 50, 1.4, 1.4); } });
  /* fill index */
  ring($('#fFi'), d.f.pct, P.ac, 60, 10, d.f.ex ? d.f.pct + '%' : '—');
  $('#fFiT').innerHTML = 'Team fill shows when a connected tool reports (DBM etc.).';
  if (d.f.ex) { const cut = (S.opt.cut || '18:00').split(':').map(Number); const n = ist(); const left = (cut[0] * 60 + cut[1]) - (n.getUTCHours() * 60 + n.getUTCMinutes()); $('#fFiT').innerHTML = (d.f.sv + d.f.lv) + ' of ' + d.f.ex + ' done today.<br><br>' + d.f.miss.length + ' missing · ' + d.f.lv + ' on leave.<br><br>Cut-off ' + (S.opt.cut || '18:00') + ' — ' + (left > 0 ? Math.floor(left / 60) + 'h ' + pad(left % 60) + 'm left' : 'closed') + '.'; }
  /* loudspeaker */
  const ann = Object.values(S.info).map(i => i && i.ann).find(a => a && a.on); S.annOn = !!ann;
  $('#fAnn').textContent = ann ? '“' + ann.text + '”' : 'Loudspeaker is OFF in all projects. Press EDIT / SHOW to send a message to everyone.';
  /* system status */
  (() => { const [x, W, H] = cvE($('#fEkg')); x.strokeStyle = P.ac; x.lineWidth = 1.5; x.beginPath(); for (let X = 0; X < W; X += 2) { const q = X % 60; const y = H / 2 + (q > 28 && q < 32 ? -16 : q > 32 && q < 35 ? 12 : 0); X ? x.lineTo(X, y) : x.moveTo(X, y); } x.stroke(); })();
  const noKey = S.tools.filter(t => !t.hasKey).length; const rec = d.bkp ? 'TAKE BACKUP' : (d.wp + d.iu + d.wid) > 5 ? 'CHECK ALERTS' : d.f.miss.length ? 'REMIND MISSING' : noKey ? 'LINK NEXT TOOL' : 'ALL GOOD';
  const hl = (S.lat.HUB || []).slice(-1)[0];
  $('#fSys').innerHTML = '<span>HUB</span><b>ONLINE · ' + (hl ? hl[1] : '—') + ' MS</b><span>CONNECTED</span><b>' + live().length + ' OF ' + S.tools.length + '</b><span>RECOMMENDATION</span><b>' + rec + '</b>';
  S.fBg = null;
}
/* animated field: streams from every numbered project into the core, alert pulses, server side */
function fieldAnim() {
  let c = $('#fFld'); let x = c.getContext('2d'); let W = 0, H = 0, D = 1, t = 0;
  const size = () => { D = devicePixelRatio || 1; W = c.clientWidth; H = c.clientHeight; c.width = W * D; c.height = H * D; x.setTransform(D, 0, 0, D, 0, 0); S.fBg = null; };
  size(); addEventListener('resize', size);
  const bg = () => { const P = PL(); const o = document.createElement('canvas'); o.width = W * D; o.height = H * D; const g = o.getContext('2d'); g.scale(D, D); fsd = 5;
    g.fillStyle = A(P.dim, .07); for (let i = 0; i < 14; i++) g.fillRect(400 + FR() * (W - 600), FR() * H, 40 + FR() * 80, 30 + FR() * 60);
    const cx = W * .52, cy = H * .52; const al = Math.min(1, .25 + (sumTb(ALERT) / 20));
    for (let i = 0; i < 5200; i++) { const a = FR() * 7, r = Math.pow(FR(), .7) * W * .4; const px = cx + Math.cos(a) * r * (Math.cos(a) > 0 ? 1.4 : .5), py = cy + Math.sin(a) * r * .8; if (px < cx - 40) continue; const dd = Math.hypot(px - cx, py - cy); const red = dd < W * .17; g.fillStyle = red ? A(P.rd, (.25 + FR() * .6) * al + .1) : A(P.ac, .25 + FR() * .6); g.fillRect(px, py, 1.5, 1.5); if (FR() < .12) { g.strokeStyle = g.fillStyle; g.lineWidth = .6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * 14, py + Math.sin(a) * 14); g.stroke(); } }
    g.strokeStyle = PL().grid; g.strokeRect(W - 170, 170, 120, 260); g.fillStyle = A(P.ac, .06); g.fillRect(W - 170, 170, 120, 260);
    return o; };
  const step = () => {
    requestAnimationFrame(step); if (S.paused || $('#app').hidden || document.hidden || !$('#fFld') || (step.n = !step.n) || !seen($('#fFld'))) return; if (!c.isConnected) { c = $('#fFld'); x = c.getContext('2d'); size(); }
    if (c.clientWidth !== W || c.clientHeight !== H) size(); if (!S.fBg) S.fBg = bg();
    t += 1; const P = PL(); x.clearRect(0, 0, W, H); x.drawImage(S.fBg, 0, 0, W, H);
    const cx = W * .52, cy = H * .52; const cr = c.getBoundingClientRect(); const zk = ZK(c);
    $$('#fPlist .f-pr').forEach((row, i) => { const rr = row.getBoundingClientRect(); const sy = (rr.top + rr.height / 2 - cr.top) / zk; if (sy < 50 || sy > H - 20) return; const sx = (rr.right - cr.left) / zk + 8; const col = getComputedStyle(row).getPropertyValue('--c').trim() || P.ac; const id = row.dataset.fr; const act = S.tb.filter(q => q.tool === id).reduce((a, q) => a + q.n, 0); const n = act ? 9 : 3;
      fsd = 100 + i; for (let k = 0; k < n; k++) { const c1y = sy + (FR() - .5) * 50, c2y = cy + (FR() - .5) * 120, ey = cy + (FR() - .5) * 10; x.strokeStyle = A(P.ac, act ? .12 + FR() * .3 : .06); x.lineWidth = .6 + FR(); x.beginPath(); x.moveTo(sx, sy); x.bezierCurveTo(sx + (cx - sx) * .4, c1y, cx - 150, c2y, cx, ey); x.stroke();
        if (act && k < 3) { const m = ((t / 160) + k / 3 + i * .07) % 1; const B = (a0, a1, a2, a3) => Math.pow(1 - m, 3) * a0 + 3 * Math.pow(1 - m, 2) * m * a1 + 3 * (1 - m) * m * m * a2 + m * m * m * a3; x.fillStyle = S.lt ? P.ac : '#e8f6ff'; x.beginPath(); x.arc(B(sx, sx + (cx - sx) * .4, cx - 150, cx), B(sy, c1y, c2y, ey), 2.4, 0, 7); x.fill(); } }
      const g = x.createRadialGradient(sx, sy, 0, sx, sy, 16); g.addColorStop(0, S.lt ? '#fff' : '#e8f6ff'); g.addColorStop(.35, act ? P.ac : P.dim); g.addColorStop(1, A(P.ac, 0)); x.fillStyle = g; x.beginPath(); x.arc(sx, sy, 16, 0, 7); x.fill(); });
    const pr = 60 + Math.sin(t / 20) * 6; const g = x.createRadialGradient(cx, cy, 0, cx, cy, pr); g.addColorStop(0, S.lt ? '#fff3dc' : '#fff'); g.addColorStop(.25, P.am); g.addColorStop(1, A(P.am, 0)); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, pr, 0, 7); x.fill();
    (S.fSlots || []).forEach(([a, b], i) => { const px = W * a - 14, py = H * b; const ph = ((t / 50) + i * .3) % 1; x.strokeStyle = P.am; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 10, 0, 7); x.stroke(); x.globalAlpha = 1 - ph; x.beginPath(); x.arc(px, py, 10 + ph * 18, 0, 7); x.stroke(); x.globalAlpha = 1; x.setLineDash([2, 3]); x.beginPath(); x.moveTo(px, py + 14); x.lineTo(px, py + 54); x.stroke(); x.setLineDash([]); });
  };
  requestAnimationFrame(step);
}

/* ================= CONTROL PANEL (har project ka) ================= */
const TABS = [['pkt', '🧠 PKT SERVER'], ['users', '👥 USERS'], ['soft', '🧩 SOFTWARE'], ['heads', '🧩 HEADINGS'], ['ann', '📢 LOUDSPEAKER'], ['data', '📋 DATA'], ['del', '🗑 DELETE'], ['server', '💾 BACKUP & SERVER'], ['rpx', '📦 RPX & ACCESS'], ['logs', '📜 LOGS'], ['rules', '📏 RULES & SETTINGS'], ['tool', '🎛 TOOL OPTIONS'], ['opts', '⚙ SETTINGS'], ['link', '🔗 LINK & KEY'], ['org', '🌐 ORG & SETTINGS'], ['ppqa', '🎯 PROVIDER PICK QA'], ['sc', '🎯 SCORE CARD']];
function pickTool(tab, cb) {
  const list = tab === 'link' ? S.tools : live();
  const allOk = tab === 'ann' || tab === 'server';
  const m = modal('<h3>Choose project · ' + esc((TABS.find(t => t[0] === tab) || [0, ''])[1]) + '<button class="btn gh x" data-x>✕</button></h3>' + (allOk ? '<div class="bar"><button class="btn o" data-pk="ALL">★ ALL CONNECTED PROJECTS (' + live().length + ')</button></div>' : '') + (list.length ? '<div class="tbox" style="max-height:60vh"><table><tbody>' + list.map(t => '<tr><td style="color:' + esc(t.color) + '"><b>' + pad(t.no) + '</b></td><td><b>' + esc(t.name) + '</b> <span class="mut">' + esc(t.ver) + '</span></td><td><button class="btn g" data-pk="' + esc(t.id) + '">Open ›</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">No connected project yet. Open 🔗 TOOLS & LINKS, add the link + control key.</div>'), 'sm');
  m.addEventListener('click', e => { const b = e.target.closest('[data-pk]'); if (!b) return; m.remove(); cb(b.dataset.pk); });
}
function hdrBtn(tab) {
  if (tab === 'org') { const oh = S.tools.find(t => /OPERATIONAL\s*HUB/i.test((t.log || '') + ' ' + t.name)); if (!oh) return toast('Add the project OPERATIONAL HUB first (🔗 TOOLS & LINKS).', true); return openCP(oh.id, 'org'); }
  if (tab === 'sc') { const sc = S.tools.find(t => /SCORE\s*CARD/i.test((t.log || '') + ' ' + t.name)); if (!sc) return toast('Add the project SCORE CARD REPORT first (🔗 TOOLS & LINKS).', true); return openCP(sc.id, 'sc'); }
  if (tab === 'ppqa') { const pp = S.tools.find(t => /PROVIDER\s*PICK/i.test((t.log || '') + ' ' + t.name)); if (!pp) return toast('Add the project PROVIDER PICK QA first (🔗 TOOLS & LINKS).', true); return openCP(pp.id, 'ppqa'); }
  const go = (id) => { if (id === 'ALL') { if (tab === 'ann') return annAll(); if (tab === 'server') return busy(null, () => backupAll(true)); } openCP(id, tab); };
  if (S.sel !== 'ALL') return go(S.sel); pickTool(tab, go);
}
async function openCP(id, tab) {
  const t = tOf(id); const asked = tab; tab = tab || 'users'; if (!t.hasKey && tab !== 'link') tab = 'link';
  if (t.hasKey && !S.info[id]) { try { S.info[id] = await call(id, 'info'); } catch (e) {} }
  if ((S.info[id] || {}).sc && tab !== 'link') tab = 'sc';
  if (!asked && (S.info[id] || {}).pkt) tab = 'pkt';
  if (!asked && (S.info[id] || {}).pp) tab = 'ppqa';
  if (!tabOn(id, tab)) tab = (TABS.find(x => tabOn(id, x[0])) || ['link'])[0];
  let m = $('#cpM'); if (m) m.closest('.ovl').remove();
  const o = modal('<div id="cpM"><h3><span style="color:' + esc(t.color) + '">' + pad(t.no) + '</span> ' + esc(t.name) + ' <span class="mut" style="font-size:12px">' + esc(t.ver) + '</span> ' + (t.hasKey ? '<span class="pc ok">● CONNECTED</span>' : '<span class="pc old">LINK ONLY</span>') + (t.url ? ' <a class="btn gh" href="' + esc(t.url) + '" target="_blank" rel="noopener" style="text-decoration:none;font-size:12px">↗ Open tool</a>' : '') + '<button class="btn gh x" data-x>✕ Close</button></h3><div class="tabs">' + TABS.filter(([k]) => tabOn(id, k)).map(([k, l]) => '<button class="cb' + (k === tab ? ' on' : '') + '" data-tb="' + k + '"' + (!t.hasKey && k !== 'link' ? ' disabled style="opacity:.35"' : '') + '>' + l + '</button>').join('') + '</div><div id="cpB"><div class="empty">Loading…</div></div></div>');
  S.cp = { id, tab, o };
  o.addEventListener('click', e => { const b = e.target.closest('[data-tb]'); if (b && !b.disabled) openCP(id, b.dataset.tb); });
  try {
    if (tab !== 'link' && !S.info[id]) S.info[id] = await call(id, 'info');
    await ({ pkt: cpPkt, users: cpUsers, soft: cpSoft, heads: cpHeads, ann: cpAnn, data: cpData, del: cpDel, server: cpServer, logs: cpLogs, rpx: cpRpx, rules: cpRules, tool: cpTool, opts: cpOpts, link: cpLink, org: cpOrg, ppqa: (x) => cpPP(x), sc: cpSC })[tab](id);
  } catch (e) { if (e.code === 401) return kick(e.message); $('#cpB').innerHTML = '<div class="card"><p class="rd">' + esc(e.message) + '</p><p class="note">Check: tool link is correct · tool has CONTROL_KEY in Vercel (same as here) · tool redeployed. Open 🔗 LINK & KEY tab.</p></div>'; }
}
const B = () => $('#cpB');
/* tool apni info me bata sakta hai: idLabel (EMP ID ki jagah), firstPw (reset ke baad pehla password), userNote, features (kaunse tabs) */
const IDL = (id) => ((S.info[id] || {}).idLabel || 'EMP ID');
const FPW = (id) => ((S.info[id] || {}).firstPw || '= their MSID');
const FEAT = { rpx: 'rpx', rules: 'rules', users: 'users', heads: 'headings', ann: 'loudspeaker', data: 'data', del: 'delete', logs: 'logs' };
const tabOn = (id, k) => { const f = (S.info[id] || {}).features; const inf = S.info[id] || {}; if (inf.sc) return k === 'sc' || k === 'link'; if (k === 'sc') return false; if (k === 'org') return !!inf.org; if (k === 'ppqa') return !!inf.pp; if (k === 'pkt') return !!inf.pkt; if (k === 'soft') return !!inf.soft; if (inf.hosted && ['heads', 'data', 'del', 'server', 'rpx', 'tool'].includes(k)) return false; if (k === 'tool') return !!(S.info[id] || {}).toolOpts; if (k === 'rules') return Array.isArray(f) && f.includes('rules'); if (k === 'server' && (S.info[id] || {}).noBackup) return false; return !Array.isArray(f) || !FEAT[k] || f.includes(FEAT[k]); };
const SN = (id, s) => ((S.info[id] || {}).sheets || {})[s] || String(s).toUpperCase();
const sheetsOf = (id) => Object.keys((S.info[id] || {}).sheets || {});

const KL = (id) => ((S.info[id] || {}).keyLabel || 'MSID'); /* hosted tools: user key label (e.g. EMP ID) */
const UF = (id) => ((S.info[id] || {}).ufields || []); /* hosted tools: extra user columns (machine, OPID …) */
const UFT = (id) => UF(id).filter(f => !f.hide); /* the ones shown as table columns */
/* ----- users ----- */
async function cpUsers(id) {
  const list = await call(id, 'users'); S._ul = list; const roles = (S.info[id] || {}).roles || ['Employee', 'Data Entry', 'SME', 'Manager', 'Admin']; const sh = sheetsOf(id);
  const draw = () => {
    const q = (S.uq || '').toLowerCase(); const rows = list.filter(u => !q || (u.name + ' ' + u.msid + ' ' + u.id + ' ' + u.role + ' ' + UF(id).map(f => u[f.k] || '').join(' ')).toLowerCase().includes(q));
    const tg = (on, attr, lbl) => '<button class="tg' + (on ? ' on' : '') + '" ' + attr + '>' + (lbl || (on ? 'ON' : 'OFF')) + '</button>';
    $('#uT').innerHTML = rows.map(u => '<tr><td><b>' + esc(u.name) + '</b></td><td>' + esc(u.msid) + '</td><td>' + esc(u.id) + '</td><td><select class="inpt" data-role="' + esc(u.msid) + '">' + roles.map(r => '<option' + (r === u.role ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></td>' + UFT(id).map(f => '<td>' + esc(u[f.k] || '') + '</td>').join('') + sh.map(s => '<td>' + tg(u.sheets.includes(s), 'data-sh="' + s + '" data-u="' + esc(u.msid) + '"') + '</td>').join('') + '<td>' + tg(u.active, 'data-act="' + esc(u.msid) + '"') + '</td><td>' + (u.role === 'Admin' ? '<span class="mut">any PC</span>' : u.pc ? '<span class="pc old">🔒 ' + (u.pcn ? esc(u.pcn) : 'Linked') + '</span> <button class="btn o" data-rpc="' + esc(u.msid) + '">Reset PC</button>' : '<span class="mut">Free</span>') + '</td><td>' + (u.role === 'Employee' ? '<span class="mut">MSID only</span>' : (u.pwSet ? '<span class="pc ok">Set</span> ' : '<span class="mut">= MSID</span> ') + '<button class="btn gh" data-rpw="' + esc(u.msid) + '">Reset</button>') + '</td><td><button class="btn gh" data-ued="' + esc(u.msid) + '">✏</button> <button class="btn r" data-urm="' + esc(u.msid) + '">🗑</button></td></tr>').join('');
    const inf = S.info[id] || {}; if (inf.noPc || inf.noPw) { const tb = $('#uT'); const pcI = 4 + UFT(id).length + sh.length + 1; const kill = [inf.noPw ? pcI + 1 : -1, inf.noPc ? pcI : -1].filter(i => i >= 0).sort((a, b) => b - a); [tb.closest('table').querySelector('thead tr')].concat([...tb.rows]).forEach(r => kill.forEach(i => { if (r && r.cells[i]) r.cells[i].remove(); })); }
  };
  B().innerHTML = '<div class="card"><h5>👥 USERS · ' + list.length + ' · ' + list.filter(u => u.pc).length + ' PC LINKED · ' + list.filter(u => !u.active).length + ' OFF</h5><div class="bar"><input class="inpt" id="uQ" placeholder="🔍 Search name / MSID / role" value="' + esc(S.uq || '') + '" style="flex:1 1 220px"><button class="btn g" id="uAdd">➕ Add user</button><button class="btn" id="uXl">⬇ Users Excel</button></div><div class="tbox" style="max-height:58vh"><table><thead><tr><th>NAME</th><th>' + esc(KL(id)) + '</th><th>' + esc(IDL(id)) + '</th><th>ROLE</th>' + UFT(id).map(f => '<th>' + esc(f.n) + '</th>').join('') + sh.map(s => '<th>' + esc(SN(id, s)) + '</th>').join('') + '<th>ACCESS</th><th>PC (ONE ID ONE PC)</th><th>PASSWORD</th><th></th></tr></thead><tbody id="uT"></tbody></table></div><p class="note">' + ((S.info[id] || {}).noPc ? '' : 'Reset PC = user can log in from a new PC. Reset password = first password ' + esc(FPW(id)) + '.') + ((S.info[id] || {}).userNote ? ' ' + esc(S.info[id].userNote) : '') + ' Access OFF = blocked at once.</p></div>';
  draw();
  const save = async (u, extra, isNew, old) => { await call(id, 'saveUser', { user: Object.assign({}, u, extra), isNew: !!isNew, old }); toast('Saved · ' + (extra.name || u.name)); await cpUsers(id); };
  $('#uQ').oninput = (e) => { S.uq = e.target.value; draw(); };
  $('#uAdd').onclick = () => userModal(id, null, save);
  $('#uXl').onclick = () => download(xlsx([{ name: 'Users', rows: [['Name', KL(id), IDL(id), 'Role'].concat(UF(id).map(f => f.n), sh.map(s => SN(id, s)), ['Access', 'PC', 'Password'])].concat(list.map(u => [u.name, u.msid, u.id, u.role].concat(UF(id).map(f => u[f.k] || ''), sh.map(s => u.sheets.includes(s) ? 'ON' : 'OFF'), [u.active ? 'ON' : 'OFF', u.pc ? 'Linked' : 'Free', u.pwSet ? 'Set' : '= MSID']))) }]), tOf(id).bk + '_Users_' + S.today + '.xlsx');
  B().onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return; const u = list.find(x => x.msid === (b.dataset.u || b.dataset.act || b.dataset.ued));
    if (b.dataset.sh) { const s = new Set(u.sheets); s.has(b.dataset.sh) ? s.delete(b.dataset.sh) : s.add(b.dataset.sh); return busy(b, () => save(u, { sheets: [...s] }, false, u.msid)); }
    if (b.dataset.act) return busy(b, () => save(u, { active: !u.active }, false, u.msid));
    if (b.dataset.ued) return userModal(id, u, save);
    if (b.dataset.rpc) { if (!(await ask('Reset PC?', b.dataset.rpc + ' will be freed and can log in from a new PC.', 'Reset PC'))) return; return busy(b, async () => { await call(id, 'resetPc', { msid: b.dataset.rpc }); toast('PC reset · ' + b.dataset.rpc); await cpUsers(id); }); }
    if (b.dataset.rpw) { if (!(await ask('Reset password?', b.dataset.rpw + ': after reset, first password ' + FPW(id) + '.', 'Reset'))) return; return busy(b, async () => { await call(id, 'resetPw', { msid: b.dataset.rpw }); toast('Password reset'); await cpUsers(id); }); }
    if (b.dataset.urm) { if (!(await ask('Remove user?', b.dataset.urm + ' will be removed. Saved data stays.', 'Remove', true))) return; return busy(b, async () => { await call(id, 'removeUser', { msid: b.dataset.urm }); toast('Removed'); await cpUsers(id); }); }
  };
  B().onchange = (e) => { const t = e.target; if (t.dataset.role) { const u = list.find(x => x.msid === t.dataset.role); busy(null, () => save(u, { role: t.value }, false, u.msid)); } };
}
function userModal(id, u, save) {
  const isNew = !u; const roles = (S.info[id] || {}).roles || ['Employee']; u = u || { name: '', msid: '', id: '', role: 'Employee', sheets: sheetsOf(id), active: true };
  const m = modal('<h3>' + (isNew ? '➕ Add user' : '✏ Edit · ' + esc(u.name)) + ' <span class="mut" style="font-size:12px">' + esc(tOf(id).name) + '</span></h3><div class="mg"><label>NAME<input class="inpt" id="eN" value="' + esc(u.name) + '"></label><label>' + esc(KL(id)) + '<input class="inpt" id="eM" value="' + esc(u.msid) + '"' + (isNew ? '' : ' disabled') + '></label><label>' + esc(IDL(id)) + '<input class="inpt" id="eI" value="' + esc(u.id) + '"></label><label>ROLE<select class="inpt" id="eR">' + roles.map(r => '<option' + (r === u.role ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>' + ((S.info[id] || {}).pcn ? '<label>PC NAME (System No)<input class="inpt" id="eP" placeholder="LHTU05CG... (blank = links on first login)" value="' + esc(u.pcn || '') + '"></label>' : '') + UF(id).map(f => '<label>' + esc(f.n) + '<input class="inpt" data-uf="' + f.k + '" value="' + esc(u[f.k] || '') + '"></label>').join('') + '</div><p class="note">' + ((S.info[id] || {}).noPw ? esc((S.info[id] || {}).userNote || '') : 'Employee: MSID only. Data Entry / SME / Manager / Admin: first password = MSID.') + '</p><div class="merr" id="eE"></div><div class="bar"><button class="btn g" id="eS">💾 Save</button><button class="btn gh" data-x>Cancel</button></div>', 'sm');
  $('#eS', m).onclick = async () => { try { await save(u, { name: $('#eN', m).value, msid: $('#eM', m).value, id: $('#eI', m).value, role: $('#eR', m).value, ...Object.fromEntries($$('[data-uf]', m).map(i => [i.dataset.uf, i.value])), ...($('#eP', m) ? { pcn: $('#eP', m).value } : {}) }, isNew, isNew ? null : u.msid); m.remove(); } catch (e) { $('#eE', m).textContent = e.message; } };
}
/* ----- headings ----- */
async function cpHeads(id) {
  const info = S.info[id] = await call(id, 'info'); const HD = JSON.parse(JSON.stringify(info.heads));
  /* tool info.headX bheje to: har heading Excel me jaye ya nahi + extra Excel columns (Saved by / Saved at / Last edit by) */
  const XL = info.headX ? JSON.parse(JSON.stringify(info.xlx || {})) : null;
  const draw = () => { B().innerHTML = '<div class="cols2 hcols">' + sheetsOf(id).filter(s => Array.isArray(HD[s]) && HD[s].length).map(s => '<div class="card"><h5>🧩 ' + esc(SN(id, s)) + ' HEADINGS · ' + esc((info.ver || {})[s] || '') + '</h5>' + HD[s].map((h, i) => '<div class="hrow"><b class="mut">' + (i + 1) + '</b><input class="inpt" data-hn="' + s + '|' + i + '" value="' + esc(h.n) + '"><select class="inpt" data-ha="' + s + '|' + i + '"><option value=""' + (!h.a ? ' selected' : '') + '>Normal</option><option value="date"' + (h.a === 'date' ? ' selected' : '') + '>⚡ Auto Date</option><option value="user"' + (h.a === 'user' ? ' selected' : '') + '>⚡ Auto User</option></select>' + (XL ? '<label class="xlck" title="Show this column in Excel download"><input type="checkbox" data-hxl="' + s + '|' + i + '"' + (h.x !== false ? ' checked' : '') + '>📥 Excel</label>' : '') + '<span><button class="btn gh" data-hm="' + s + '|' + i + '|-1">↑</button><button class="btn gh" data-hm="' + s + '|' + i + '|1">↓</button><button class="btn r" data-hx="' + s + '|' + i + '">✕</button></span></div>').join('') + (XL ? '<div class="xlx"><b>📥 EXCEL DOWNLOAD ALSO HAS:</b>' + [['msid', 'Saved by (MSID)'], ['at', 'Saved at'], ['ed', 'Last edit by']].map(([k, l]) => '<label><input type="checkbox" data-xle="' + s + '|' + k + '"' + ((XL[s] || {})[k] !== false ? ' checked' : '') + '> ' + l + '</label>').join('') + '</div>' : '') + '<div class="bar"><button class="btn gh" data-hadd="' + s + '">➕ Add column</button><button class="btn g" data-hsave="' + s + '">💾 Save ' + esc(SN(id, s)) + ' headings</button></div><p class="note">Same order as your Excel so paste lines up. Users see it on next login / Refresh.</p></div>').join('') + '</div>'; };
  draw();
  B().oninput = (e) => { const t = e.target; if (t.dataset.hn) { const [s, i] = t.dataset.hn.split('|'); HD[s][+i].n = t.value; } };
  B().onchange = (e) => { const t = e.target; if (t.dataset.ha) { const [s, i] = t.dataset.ha.split('|'); HD[s][+i].a = t.value; }
    if (t.dataset.hxl) { const [s, i] = t.dataset.hxl.split('|'); HD[s][+i].x = t.checked; }
    if (t.dataset.xle) { const [s, k] = t.dataset.xle.split('|'); XL[s] = XL[s] || { msid: true, at: true, ed: true }; XL[s][k] = t.checked; } };
  B().onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.hm) { const [s, i, d] = b.dataset.hm.split('|'); const a = HD[s], k = +i, j = k + +d; if (j < 0 || j >= a.length) return; [a[k], a[j]] = [a[j], a[k]]; return draw(); }
    if (b.dataset.hx) { const [s, i] = b.dataset.hx.split('|'); HD[s].splice(+i, 1); return draw(); }
    if (b.dataset.hadd) { HD[b.dataset.hadd].push({ n: 'New column', a: '' }); return draw(); }
    if (b.dataset.hsave) { const s = b.dataset.hsave; return busy(b, async () => { await call(id, 'setHeads', Object.assign({ s, heads: HD[s] }, XL ? { extra: XL[s] || { msid: true, at: true, ed: true } } : {})); toast(SN(id, s) + ' headings saved'); S.info[id] = null; await cpHeads(id); }); }
  };
}
/* ----- loudspeaker ----- */
async function cpAnn(id) {
  const info = S.info[id] = await call(id, 'info'); const a = info.ann || {};
  B().innerHTML = '<div class="card" style="max-width:820px"><h5>📢 LOUDSPEAKER · ' + (a.on ? '<span class="pc ok">SHOWING NOW</span>' : '<span class="mut">OFF</span>') + '</h5><p class="note">Scrolling message on top of every screen of this tool and on its login page.</p><textarea class="inpt" id="anT" rows="4" style="width:100%;resize:vertical">' + esc(a.text || '') + '</textarea><div class="bar"><button class="btn o" id="anOn">📢 Show in ' + esc(tOf(id).name) + '</button><button class="btn o" id="anAll">★ Show in ALL connected projects</button><button class="btn gh" id="anOff">⏹ Stop</button></div></div>';
  $('#anOn').onclick = (e) => { const t = $('#anT').value.trim(); if (!t) return toast('Please type a message', true); busy(e.target, async () => { await call(id, 'setAnn', { on: true, text: t }); toast('Loudspeaker ON'); cpAnn(id); }); };
  $('#anOff').onclick = (e) => busy(e.target, async () => { await call(id, 'setAnn', { on: false, text: $('#anT').value }); toast('Loudspeaker OFF'); cpAnn(id); });
  $('#anAll').onclick = (e) => { const t = $('#anT').value.trim(); if (!t) return toast('Please type a message', true); busy(e.target, () => annSend(t, true)); };
}
async function annSend(text, on) { let ok = 0; for (const t of live()) { try { await call(t.id, 'setAnn', { on, text }); ok++; } catch (e) { toast(t.name + ': ' + e.message, true); } } toast('Loudspeaker ' + (on ? 'ON' : 'OFF') + ' in ' + ok + ' project(s)'); }
function annAll() {
  const m = modal('<h3>📢 LOUDSPEAKER · ALL CONNECTED PROJECTS (' + live().length + ')<button class="btn gh x" data-x>✕</button></h3><textarea class="inpt" id="aaT" rows="4" style="width:100%" placeholder="Message for everyone"></textarea><div class="bar"><button class="btn o" id="aaOn">📢 Show everywhere</button><button class="btn gh" id="aaOff">⏹ Stop everywhere</button></div>', 'sm');
  $('#aaOn', m).onclick = (e) => { const t = $('#aaT', m).value.trim(); if (!t) return toast('Please type a message', true); busy(e.target, async () => { await annSend(t, true); m.remove(); }); };
  $('#aaOff', m).onclick = (e) => busy(e.target, async () => { await annSend('', false); m.remove(); });
}
/* ----- data view + excel ----- */
async function cpData(id) {
  const sh = sheetsOf(id); const st = S._dv || { s: sh[0], f: S.today, t: S.today };
  B().innerHTML = '<div class="card"><h5>📋 DATA · ANY DATE / RANGE · EXCEL</h5><div class="bar"><select class="inpt" id="dvS">' + sh.map(s => '<option value="' + s + '"' + (s === st.s ? ' selected' : '') + '>' + esc(SN(id, s)) + '</option>').join('') + '</select><label class="mut">From <input class="inpt" type="date" id="dvF" value="' + st.f + '"></label><label class="mut">To <input class="inpt" type="date" id="dvT" value="' + st.t + '"></label><button class="btn g" id="dvGo">Show</button><button class="btn" id="dvXl">⬇ Excel</button></div><div id="dvB" class="tbox" style="max-height:56vh"></div></div>';
  const load = async (xl) => {
    const s = $('#dvS').value, f = $('#dvF').value, t = $('#dvT').value; S._dv = { s, f, t };
    if (!f || !t || f > t) return toast('Choose valid dates', true); if ((new Date(t) - new Date(f)) / 864e5 > 92) return toast('Up to 3 months at a time', true);
    const r = await call(id, 'range', { s, from: f, to: t }); const nm = (m) => (r.expected.find(x => x.msid === m) || {}).name || m;
    if (xl) { let n = 0; r.days.forEach(d => { for (const k in d.ent) n += d.ent[k].rows.length; }); if (!n) return toast('No data in this range', true); download(xlsx(bookFor(SN(id, s), r)), tOf(id).bk.replace(/_Backup$/, '') + '_' + s.toUpperCase() + '_' + f + (t !== f ? '_to_' + t : '') + '.xlsx'); return toast('Excel downloaded'); }
    let h = '<table><thead><tr>' + r.heads.map(x => '<th>' + esc(x.n) + '</th>').join('') + '<th>SAVED BY</th><th>SAVED AT</th></tr></thead><tbody>'; let n = 0;
    r.days.forEach(d => Object.keys(d.ent).sort((a, b) => nm(a).localeCompare(nm(b))).forEach(m => { const e = d.ent[m]; e.rows.forEach(row => { n++; h += '<tr>' + r.heads.map(x => '<td>' + esc(row[x.id] || '') + '</td>').join('') + '<td class="bl">' + esc(m) + '</td><td class="mut">' + esc(new Date(e.last || e.at).toLocaleString()) + '</td></tr>'; }); }));
    const st2 = []; r.days.forEach(d => r.expected.forEach(u => { if (!d.ent[u.msid] && !d.leave[u.msid]) st2.push(nice(d.d) + ' · ' + u.name); }));
    $('#dvB').innerHTML = '<p class="note"><b class="g">' + n + ' rows</b> · ' + r.days.length + ' day(s) with data' + (st2.length && r.days.length ? ' · <span class="rd">missing: ' + esc(st2.slice(0, 40).join(' | ')) + (st2.length > 40 ? ' …' : '') + '</span>' : '') + '</p>' + h + '</tbody></table>';
  };
  $('#dvGo').onclick = (e) => busy(e.target, () => load(false)); $('#dvXl').onclick = (e) => busy(e.target, () => load(true));
  busy(null, () => load(false));
}
/* ----- delete one person's data ----- */
async function cpDel(id) {
  const sh = sheetsOf(id);
  B().innerHTML = '<div class="card" style="max-width:720px"><h5>🗑 DELETE ONE EMPLOYEE\'S DATA (ONE DATE)</h5><div class="mg"><label>SHEET<select class="inpt" id="dlS">' + sh.map(s => '<option value="' + s + '">' + esc(SN(id, s)) + '</option>').join('') + '</select></label><label>DATE<input class="inpt" type="date" id="dlD" value="' + S.today + '"></label><label style="grid-column:1/-1">EMPLOYEE<select class="inpt" id="dlU"><option value="">Loading…</option></select></label></div><div class="merr" id="dlE"></div><div class="bar"><button class="btn r" id="dlGo">🗑 Delete</button></div><p class="note">Removes all rows saved by this person on this date (permanent).</p></div>';
  let names = {};
  const load = async () => { const s = $('#dlS').value, d = $('#dlD').value; if (!d) return; try { const r = await call(id, 'day', { s, d }); names = {}; (r.expected || []).forEach(u => { names[u.msid] = u.name; }); const ks = Object.keys(r.ent).filter(k => r.ent[k].rows.length); $('#dlU').innerHTML = ks.length ? ks.map(k => '<option value="' + esc(k) + '">' + esc(names[k] || k) + ' (' + esc(k) + ') · ' + r.ent[k].rows.length + ' row(s)</option>').join('') : '<option value="">No saved data on this date</option>'; } catch (e) { $('#dlE').textContent = e.message; } };
  $('#dlS').onchange = load; $('#dlD').onchange = load; load();
  $('#dlGo').onclick = async (e) => { const s = $('#dlS').value, d = $('#dlD').value, who = $('#dlU').value; if (!who) { $('#dlE').textContent = 'Choose an employee who has data on this date.'; return; } if (!(await ask('Delete this data?', (names[who] || who) + ' · ' + SN(id, s) + ' · ' + nice(d) + ' — all rows removed permanently.', 'Delete', true))) return; busy(e.target, async () => { await call(id, 'edit', { s, d, msid: who, rows: [] }); toast('Deleted · ' + (names[who] || who) + ' · ' + nice(d)); load(); }); };
}
/* ----- backup & server ----- */
async function cpServer(id) {
  const sv = await call(id, 'server'); const h = await idbGet('root'); const rows = []; const sh = sheetsOf(id);
  let bytes = sv.cfgBytes || 0; for (const s of sh) for (const d in (sv.idx[s] || {})) { const ix = sv.idx[s][d]; bytes += ix.bytes || 0; const bk = sv.bk[s + ':' + d]; rows.push({ s, d, ix, bk, rs: (sv.rs || {})[s + ':' + d], st: !bk ? 'no' : bk < ix.at ? 'old' : 'ok' }); }
  rows.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : a.s < b.s ? -1 : 1);
  const mb = bytes / 1048576, pend = rows.filter(r => r.st !== 'ok').length, ready = rows.filter(r => r.st === 'ok').length, nrs = rows.filter(r => r.rs).length; S.bk[id] = pend; paintHdr();
  B().innerHTML = '<div class="cols2"><div class="card"><h5>🗄 SERVER STORAGE · ' + esc(tOf(id).name) + '</h5><div class="meter"><i style="width:' + Math.max(1, Math.min(100, mb / 10.24)).toFixed(1) + '%"></i></div><p style="margin:8px 0 0"><b>' + mb.toFixed(2) + ' MB</b> data · of 1 GB Neon</p><p class="note">' + rows.length + ' date-sheet(s) · ' + ready + ' backup done · ' + pend + ' pending · server keeps <b>till 31-Dec-2050</b> (change in ⚙ SETTINGS tab)</p></div>' +
    '<div class="card"><h5>💾 BACKUP FOLDER (YOUR PC / ONEDRIVE)</h5><p>' + (h ? '<span class="pc ok">✓ ' + esc(h.name) + '</span>' : '<span class="pc miss">Not connected</span>') + '</p><p class="note">Files: ' + esc(h ? h.name : 'folder') + ' › ' + esc(tOf(id).bk) + ' › ' + sh.map(s => s.toUpperCase() + '_Sheet').join(' / ') + ' › month › date.xlsx<br>Logs: ' + esc(h ? h.name : 'folder') + ' › ' + esc(tOf(id).bk) + ' › LOGS › month › ' + esc(tOf(id).name.replace(/[^A-Za-z0-9]+/g, '_')) + '_Log_date.xlsx</p><div class="bar"><button class="btn gh" id="bkCon">📁 ' + (h ? 'Change folder' : 'Connect folder') + '</button><button class="btn o' + (pend ? ' pulse' : '') + '" id="bkRun">💾 Backup now (' + pend + ')</button><button class="btn o" id="bkAll">★ Backup ALL projects</button></div></div></div>' +
    '<div class="card" style="margin-top:12px"><h5>📤 RESTORE A BACKUP (TO SHOW OLD DATA)</h5><p class="note">Choose backup Excel files from OneDrive. Data comes back to the server for viewing. Then "Delete restored" removes it from the server only, OneDrive files stay safe.</p><div class="bar"><label class="btn" style="cursor:pointer">📤 Choose Excel files<input type="file" id="rsFile" accept=".xlsx" multiple hidden></label><button class="btn r" id="rsDel"' + (nrs ? '' : ' disabled') + '>🗑 Delete restored (' + nrs + ')</button><span class="mut" id="rsMsg"></span></div></div>' +
    (() => { const M = {}; rows.forEach(r => { const k = r.d.slice(0, 7); const x = M[k] = M[k] || { n: 0, ok: 0, rows: 0, kb: 0 }; x.n++; if (r.st === 'ok') x.ok++; x.rows += r.ix.rows || 0; x.kb += (r.ix.bytes || 0) / 1024; }); const ks = Object.keys(M).sort().reverse(); return '<div class="card" style="margin-top:12px"><h5>🗓 DELETE WHOLE MONTHS · ONLY BACKED-UP DATES</h5>' + (ks.length ? '<div class="bar" style="flex-wrap:wrap" id="mdL">' + ks.map(k => { const x = M[k]; return '<label class="btn gh" style="cursor:pointer"><input type="checkbox" data-mon="' + k + '"' + (x.ok ? '' : ' disabled') + '> <b>' + MON[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4) + '</b> <span class="mut">· ' + x.n + ' date(s) · ' + x.rows + ' rows · ' + (x.kb / 1024).toFixed(1) + ' MB · </span>' + (x.ok === x.n ? '<span class="g">✓ all backed up</span>' : '<span class="rd">' + (x.n - x.ok) + ' not backed up</span>') + '</label>'; }).join('') + '</div><div class="bar"><button class="btn gh" id="mdAll">Select all</button><button class="btn r" id="mdGo">🗑 Delete selected months</button><span class="note">Dates not backed up are skipped (take backup first). Backup files on your PC stay.</span></div>' : '<div class="empty">No data on the server yet.</div>') + '</div>'; })() +
    '<div class="card" style="margin-top:12px"><h5>📅 DATA ON SERVER · DELETE ONLY AFTER BACKUP</h5><div class="bar"><button class="btn r" id="bkDelAll"' + (ready ? '' : ' disabled') + '>🗑 Delete all backed-up (' + ready + ')</button><span class="note">Server only. Backup files stay on your PC.</span></div>' +
    (rows.length ? '<div class="tbox" style="max-height:40vh"><table><thead><tr><th>DATE</th><th>SHEET</th><th>USERS</th><th>ROWS</th><th>SIZE</th><th>BACKUP</th><th></th></tr></thead><tbody>' + rows.map(r => '<tr><td><b>' + nice(r.d) + '</b></td><td>' + esc(SN(id, r.s)) + '</td><td>' + r.ix.users + '</td><td>' + r.ix.rows + '</td><td>' + (r.ix.bytes / 1024).toFixed(1) + ' KB</td><td>' + (r.rs ? '<span class="pc old">📤 Restored</span>' : r.st === 'ok' ? '<span class="pc ok">✓ ' + new Date(r.bk).toLocaleString() + '</span>' : r.st === 'old' ? '<span class="pc old">⚠ Changed after backup</span>' : '<span class="pc miss">✗ Pending</span>') + '</td><td><button class="btn r" data-sdel="' + r.s + '|' + r.d + '"' + (r.st === 'ok' ? '' : ' disabled') + '>🗑</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">No data on the server yet.</div>') + '</div>';
  $('#bkCon').onclick = async () => { if (await bkConnect()) cpServer(id); };
  $('#bkRun').onclick = (e) => busy(e.target, async () => { const root = await bkRoot(true); if (!root) return; const r = await backupTool(id, root); toast(tOf(id).name + ': ' + r.n + ' data file(s) · ' + (r.lg || 0) + ' log file(s) backed up' + (r.del ? ' · ' + r.del + ' old date(s) removed from server' : '')); cpServer(id); });
  $('#bkAll').onclick = (e) => busy(e.target, async () => { await backupAll(true); cpServer(id); });
  $('#rsFile').onchange = (e) => { const fs = [...e.target.files]; e.target.value = ''; busy(null, async () => { await restoreFiles(id, fs); cpServer(id); }); };
  $('#rsDel').onclick = async (e) => { const list = Object.keys(sv.rs || {}).map(k => k.split(':')); if (!list.length) return; if (!(await ask('Remove restored data?', list.length + ' date(s) removed from the server only. OneDrive files stay safe.', 'Delete', true))) return; busy(e.target, async () => { for (const [s, d] of list) await call(id, 'delDate', { s, d }); toast('Restored data removed'); cpServer(id); }); };
  $('#bkDelAll').onclick = async (e) => { const list = rows.filter(r => r.st === 'ok'); if (!(await ask('Delete ' + list.length + ' backed-up date(s)?', 'Only already backed-up dates are removed from the server.', 'Delete all', true))) return; busy(e.target, async () => { for (const r of list) await call(id, 'delDate', { s: r.s, d: r.d }); toast(list.length + ' date(s) removed'); cpServer(id); }); };
  const mdAll = $('#mdAll'); if (mdAll) mdAll.onclick = () => { $$('#mdL input[data-mon]:not(:disabled)').forEach(x => { x.checked = true; }); };
  const mdGo = $('#mdGo'); if (mdGo) mdGo.onclick = async (e) => {
    const ms = $$('#mdL input[data-mon]:checked').map(x => x.dataset.mon); if (!ms.length) return toast('Tick at least one month', true);
    const list = rows.filter(r => ms.includes(r.d.slice(0, 7)) && r.st === 'ok'); const skip = rows.filter(r => ms.includes(r.d.slice(0, 7)) && r.st !== 'ok').length;
    if (!list.length) return toast('Nothing backed up in these months. Take backup first.', true);
    if (!(await ask('Delete ' + ms.length + ' month(s) from server?', ms.map(k => MON[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4)).join(', ') + ' · ' + list.length + ' backed-up date(s) removed from the server' + (skip ? ' · ' + skip + ' not-backed-up date(s) kept' : '') + '. Backup files on your PC stay safe.', 'Delete months', true))) return;
    busy(e.target, async () => { let n = 0; for (const r of list) { try { await call(id, 'delDate', { s: r.s, d: r.d }); n++; } catch (er) { toast(nice(r.d) + ': ' + er.message, true); } } toast(n + ' date(s) removed · ' + ms.length + ' month(s)' + (skip ? ' · ' + skip + ' kept (no backup)' : '')); cpServer(id); });
  };
  B().onclick = async (e) => { const b = e.target.closest('[data-sdel]'); if (!b) return; const [s, d] = b.dataset.sdel.split('|'); if (!(await ask('Delete from server?', SN(id, s) + ' · ' + nice(d) + ' removed from the server. Backup file stays.', 'Delete', true))) return; busy(b, async () => { await call(id, 'delDate', { s, d }); toast('Deleted from server'); cpServer(id); }); };
}

/* ----- RPX & ACCESS (REPRICING): drag & drop .rpx, access + logs on this server, backup then delete ----- */
async function cpRpx(id) {
  const t = tOf(id), I = await call(id, 'rpxInfo'), h = await idbGet('root'), K = 'cr_lbk_' + id, last = ss(K), KD = 'cr_dbk_' + id, lastD = ss(KD);
  const dirOf = async (root) => root.name === t.bk ? root : await root.getDirectoryHandle(t.bk || 'Backup', { create: true });
  B().innerHTML = '<div class="cols2"><div class="card"><h5>🔐 ACCESS + LOGS ON THIS SERVER · ' + esc(t.name) + '</h5>' +
    '<p style="margin:6px 0">👥 <b>' + I.users + '</b> users · 🚨 <b>' + I.alerts + '</b> alerts · 🔒 <b>' + I.locked + '</b> locked</p>' +
    '<p style="margin:6px 0">📅 <b>' + I.dataDays + '</b> saved date(s) of data' + (I.dataFrom ? ' · ' + nice(I.dataFrom) + ' → ' + nice(I.dataTo) : '') + '</p><p style="margin:6px 0">📜 <b>' + I.events + '</b> log lines · ' + I.days + ' day(s)' + (I.first ? ' · ' + nice(dIST(I.first)) + ' → ' + nice(dIST(I.last)) : '') + '</p>' +
    '<p class="note">Users, security and logs of this tool are stored here (not in the OneDrive folder). Logs are kept <b>15 years</b> (' + I.keepDays + ' days). Data, settings and sessions are on this server too, so users need no folder connect.</p>' +
    '<div class="bar"><button class="btn" data-dl="users">⬇ Users.rpx</button><button class="btn" data-dl="sec">⬇ Security.rpx</button></div></div>' +
    '<div class="card"><h5>📥 DRAG & DROP .RPX FILES</h5><div id="rxDrop" style="border:2px dashed var(--line,#456);border-radius:12px;padding:26px;text-align:center;cursor:pointer">Drop <b>Repricing_Users / Repricing_Security / Log_….rpx</b> here<br><span class="mut">or click to choose (many files allowed)</span></div><input type="file" id="rxFile" accept=".rpx" multiple hidden>' +
    '<label class="mut" style="display:block;margin-top:8px"><input type="checkbox" id="rxOv"> Users file: overwrite users that already exist (default = add missing only)</label><div id="rxOut" class="tbox" style="max-height:30vh;margin-top:8px"></div></div></div>' +
    '<div class="card" style="margin-top:12px"><h5>💾 DATA + ACCESS · BACKUP THEN DELETE FROM SERVER</h5><p class="mut">Last data backup: ' + (lastD ? nice(lastD) : 'never') + '</p><div class="bar"><button class="btn o" id="rxBkAll">💾 Backup data + users + settings (.rpx)</button><button class="btn r" id="rxDelD"' + (lastD ? '' : ' disabled') + '>🗑 Delete backed-up data from server' + (lastD ? ' (up to ' + nice(addDays(lastD, -1)) + ')' : '') + '</button></div><p class="note">Writes <b>' + esc(t.bk) + ' › RPX</b> (Data folder + Users / Security / Settings). Delete removes only data dates before the last backup day, from the server only.</p></div>' +
    '<div class="card" style="margin-top:12px"><h5>📜 LOGS · BACKUP THEN DELETE FROM SERVER</h5><p>' + (h ? '<span class="pc ok">✓ ' + esc(h.name) + '</span>' : '<span class="pc miss">Backup folder not connected</span>') + ' <span class="mut">· last log backup: ' + (last ? nice(last) : 'never') + '</span></p>' +
    '<div class="bar"><button class="btn gh" id="rxCon">📁 ' + (h ? 'Change folder' : 'Connect folder') + '</button><button class="btn o" id="rxBk">💾 Backup logs now</button><button class="btn r" id="rxDel"' + (last && last > '2000' ? '' : ' disabled') + '>🗑 Delete backed-up logs from server' + (last ? ' (up to ' + nice(addDays(last, -1)) + ')' : '') + '</button></div><p class="note">Backup writes one Excel per day in <b>' + esc(t.bk) + ' › LOGS</b>. Delete removes only logs up to the day before the last backup, and only from the server.</p></div>';
  const out = $('#rxOut');
  const take = async (files) => { out.innerHTML = ''; for (const f of files) { let r; try { r = await call(id, 'rpxDrop', { text: await f.text(), overwrite: $('#rxOv').checked }); } catch (e) { r = { kind: 'bad', msg: e.message }; } out.insertAdjacentHTML('beforeend', '<div style="padding:3px 0"><b>' + esc(f.name) + '</b> → <span class="' + (r.kind === 'bad' ? 'rd' : r.kind === 'skip' ? 'mut' : 'g') + '">' + esc(r.kind.toUpperCase() + ' · ' + r.msg) + '</span></div>'); } toast('Files processed'); };
  const dz = $('#rxDrop'); dz.onclick = () => $('#rxFile').click(); $('#rxFile').onchange = (e) => { const fs = [...e.target.files]; e.target.value = ''; busy(null, async () => { await take(fs); cpRpx(id); }); };
  dz.ondragover = (e) => { e.preventDefault(); dz.style.background = 'rgba(90,168,255,.15)'; }; dz.ondragleave = () => { dz.style.background = ''; };
  dz.ondrop = (e) => { e.preventDefault(); dz.style.background = ''; const fs = [...e.dataTransfer.files].filter(f => /\.rpx$/i.test(f.name)); if (!fs.length) return toast('Drop .rpx files', true); busy(null, async () => { await take(fs); const keep = out.innerHTML; await cpRpx(id); $('#rxOut').innerHTML = keep; }); };
  B().onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dl) return busy(b, async () => { const r = await call(id, 'rpxGet', { w: b.dataset.dl }); if (!r.text) return toast('Nothing on server yet', true); download(new Blob([r.text], { type: 'text/plain' }), r.name); });
    if (b.id === 'rxCon') { if (await bkConnect()) cpRpx(id); return; }
    if (b.id === 'rxBk') return busy(b, async () => { const root = await bkRoot(true); if (!root) return; const n = await logBackup(t, await dirOf(root)); toast(t.name + ': ' + n + ' log day file(s) backed up'); cpRpx(id); });
    if (b.id === 'rxBkAll') return busy(b, async () => { const root = await bkRoot(true); if (!root) return; const d = await dirOf(root), rd = await d.getDirectoryHandle('RPX', { create: true }), dd = await rd.getDirectoryHandle('Data', { create: true }); const r = await call(id, 'exportAll', {}); let n = 0;
      for (const f of r.files) { const dh = f.path.startsWith('Data/') ? dd : rd; const fh = await dh.getFileHandle(f.path.split('/').pop(), { create: true }); const w = await fh.createWritable(); await w.write(f.text); await w.close(); n++; }
      ss(KD, S.today); toast(t.name + ': ' + n + ' .rpx file(s) backed up'); cpRpx(id); });
    if (b.id === 'rxDelD') { const upto = addDays(ss(KD), -1); if (!(await ask('Delete backed-up data?', t.name + ' data dates up to ' + nice(upto) + ' are removed from the server. Backup .rpx files stay in your folder. Users and settings are not touched.', 'Delete', true))) return; return busy(b, async () => { const r = await call(id, 'delData', { upto }); toast(r.n + ' data day(s) deleted from server'); cpRpx(id); }); }
    if (b.id === 'rxDel') { const upto = addDays(ss(K), -1); if (!(await ask('Delete backed-up logs?', t.name + ' logs up to ' + nice(upto) + ' are removed from the server. Backup Excel files stay in your folder.', 'Delete', true))) return; return busy(b, async () => { const r = await call(id, 'delLogs', { upto }); toast(r.n + ' log line(s) deleted from server'); cpRpx(id); }); }
  };
}
/* ----- logs ----- */
async function cpLogs(id) {
  const list = await call(id, 'logs'); const info = S.info[id] || {};
  B().innerHTML = '<div class="cols2"><div class="card"><h5>📜 TOOL LOGIN LOG · ' + list.length + ' · LAST ' + (info.logDays || 30) + ' DAYS</h5><div class="bar"><input class="inpt" id="lgQ" placeholder="🔍 Search" style="flex:1"><button class="btn" id="lgXl">⬇ Excel</button></div><div class="tbox" style="max-height:52vh"><table><thead><tr><th>TIME</th><th>USER</th><th>ACTION</th><th>DETAIL</th></tr></thead><tbody id="lgT"></tbody></table></div></div>' +
    '<div class="card"><h5>⚡ LIVE EVENTS IN CONTROL ROOM (SAVE / EDIT / DELETE / BACKUP…)</h5><div class="bar"><label class="mut">From <input class="inpt" type="date" id="evF" value="' + addDays(S.today, -6) + '"></label><label class="mut">To <input class="inpt" type="date" id="evT" value="' + S.today + '"></label><button class="btn g" id="evGo">Show</button><button class="btn" id="evXl">⬇ Excel</button></div><div class="tbox" style="max-height:48vh"><table><thead><tr><th>TIME</th><th>EVENT</th><th>USER</th><th>ROWS</th><th>DETAIL</th></tr></thead><tbody id="evB"></tbody></table></div></div></div>';
  const draw = () => { const q = ($('#lgQ').value || '').toLowerCase(); $('#lgT').innerHTML = list.filter(x => !q || (x.u + ' ' + x.a + ' ' + x.d).toLowerCase().includes(q)).map(x => '<tr><td>' + esc(new Date(x.at).toLocaleString()) + '</td><td>' + esc(x.u) + '</td><td style="color:' + evCol(x.a) + '">' + esc(x.a) + '</td><td style="white-space:normal">' + esc(x.d) + '</td></tr>').join(''); };
  draw(); $('#lgQ').oninput = draw;
  $('#lgXl').onclick = () => download(xlsx([{ name: 'Login log', rows: [['Time', 'User', 'Action', 'Detail']].concat(list.map(x => [new Date(x.at).toLocaleString(), x.u, x.a, x.d])) }]), tOf(id).bk.replace(/_Backup$/, '') + '_LoginLog_' + S.today + '.xlsx');
  let evs = [];
  const evl = async () => { evs = await api('events', { from: $('#evF').value, to: $('#evT').value, tool: id }); $('#evB').innerHTML = evs.map(e => '<tr><td>' + dIST(e.at) + ' ' + tIST(e.at) + '</td><td style="color:' + evCol(e.act) + '">' + esc(e.act) + '</td><td>' + esc(e.who) + '</td><td>' + (e.rows || '') + '</td><td style="white-space:normal">' + esc(e.res) + '</td></tr>').join('') || '<tr><td colspan="5" class="empty">No events</td></tr>'; };
  $('#evGo').onclick = (e) => busy(e.target, evl); $('#evXl').onclick = (e) => busy(e.target, async () => { await evl(); download(xlsx([{ name: 'Events', rows: [['Date', 'Time', 'Event', 'User', 'Rows', 'Detail', 'PC']].concat(evs.map(e => [dIST(e.at), tIST(e.at), e.act, e.who, e.rows || '', e.res, e.pc])) }]), tOf(id).bk.replace(/_Backup$/, '') + '_Events_' + S.today + '.xlsx'); });
  busy(null, evl);
}
/* ----- TOOL OPTIONS (tool info.toolOpts bheje tabhi dikhta hai): shift, lock, remember, links, table colours ----- */
async function cpTool(id) {
  const D = await call(id, 'toolGet'); const V = D.vals || {}, F = D.fields || [];
  const fld = (f) => { const v = V[f.k]; if (f.t === 'bool') return '<label>' + esc(f.n) + '<select class="inpt" data-tk="' + esc(f.k) + '" data-tt="bool"><option value="1"' + (v ? ' selected' : '') + '>' + esc(f.on || 'ON') + '</option><option value="0"' + (v ? '' : ' selected') + '>' + esc(f.off || 'OFF') + '</option></select></label>';
    return '<label>' + esc(f.n) + '<input class="inpt" data-tk="' + esc(f.k) + '" data-tt="' + esc(f.t) + '" type="' + (f.t === 'number' ? 'number' : 'text') + '"' + (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') + (f.t === 'number' ? ' step="any"' : '') + ' value="' + esc(v == null ? '' : v) + '">' + (f.note ? '<small class="mut" style="font-size:11px;letter-spacing:0">' + esc(f.note) + '</small>' : '') + '</label>'; };
  const grp = []; F.forEach(f => { if (f.g) grp.push({ g: f.g, f: [] }); else { if (!grp.length) grp.push({ g: '⚙ GENERAL', f: [] }); grp[grp.length - 1].f.push(f); } });
  const chip = (bg, fg, t) => '<span style="display:inline-block;padding:2px 10px;border-radius:6px;background:' + bg + ';color:' + fg + ';font-weight:800;font-size:12px;margin:2px 6px 2px 0">' + t + '</span>';
  const leg = (V.uLo != null) ? '<div class="note" style="margin:4px 0 10px">Preview: Utilization ' + chip('#fee2e2', '#7f1d1d', '&lt; ' + esc(V.uLo) + '% red') + chip('#dcfce7', '#14532d', esc(V.uLo) + '–' + esc(V.uHi) + '% green') + chip('#ffedd5', '#7c2d12', '&gt; ' + esc(V.uHi) + '% orange') + ' · Efficiency ' + chip('#dcfce7', '#14532d', '≥ ' + esc(V.effG) + '%') + chip('#fef9c3', '#713f12', '≥ ' + esc(V.effA) + '%') + chip('#fee2e2', '#7f1d1d', 'below') + ' · Production ' + chip('#fee2e2', '#7f1d1d', '&lt; ' + esc(V.gLo) + '%') + chip('#dcfce7', '#14532d', 'on target') + chip('#fde68a', '#713f12', '&gt; ' + esc(V.gHi) + '% ★') + ' · RTO ' + chip('#dcfce7', '#14532d', '≥ ' + esc(V.rtoT) + ' days') + '</div>' : '';
  B().innerHTML = '<div class="card" style="max-width:1100px"><h5>🎛 TOOL OPTIONS · ' + esc(tOf(id).name) + '</h5>' + grp.map((x, i) => (i ? '<h5 style="margin-top:16px">' + esc(x.g) + '</h5>' + (/COLOUR/i.test(x.g) ? leg : '') : '') + '<div class="mg">' + x.f.map(fld).join('') + '</div>').join('') + '<div class="merr" id="tkE"></div><div class="bar"><button class="btn g" id="tkS">💾 Save options</button></div><p class="note">Users get the new values within 30 seconds (or on Refresh). Only you (Admin) can change these here.</p></div>';
  $('#tkS').onclick = (e) => busy(e.target, async () => { const vals = {}; $$('[data-tk]').forEach(x => { const t = x.dataset.tt; vals[x.dataset.tk] = t === 'bool' ? x.value === '1' : t === 'number' ? (x.value === '' ? null : +x.value) : x.value; });
    try { await call(id, 'toolSet', { vals }); toast('Options saved · ' + tOf(id).name); S.info[id] = null; await cpTool(id); } catch (er) { $('#tkE').textContent = er.message; } });
}
/* ----- tool settings ----- */
async function cpOpts(id) {
  const info = S.info[id] = await call(id, 'info'); if (info.sw) return cpOptsSw(id, info); const kd = [30, 60, 90, 180, 365, 730], ld = [7, 15, 30, 60, 90, 180, 365];
  B().innerHTML = '<div class="card" style="max-width:760px"><h5>⚙ ' + esc(tOf(id).name) + ' · SETTINGS</h5><div class="mg"><label>DATA KEPT ON SERVER (DAYS)<select class="inpt" id="oK">' + kd.map(d => '<option' + (d === info.keepDays ? ' selected' : '') + '>' + d + '</option>').join('') + (kd.includes(info.keepDays) ? '' : '<option selected>' + info.keepDays + '</option>') + '</select></label><label>LOGIN LOG KEPT (DAYS)<select class="inpt" id="oL">' + ld.map(d => '<option' + (d === info.logDays ? ' selected' : '') + '>' + d + '</option>').join('') + (ld.includes(info.logDays) ? '' : '<option selected>' + info.logDays + '</option>') + '</select></label></div><p class="note">Data older than "server days" is removed from the server automatically <b>only after it is backed up</b> to your folder. Restored (old) data is never auto-removed.</p><div class="bar"><button class="btn g" id="oS">💾 Save</button></div><p class="note">Users: ' + info.users + ' · Sheets: ' + Object.values(info.sheets).map(esc).join(', ') + ' · Versions: ' + Object.values(info.ver).map(esc).join(', ') + '</p></div>';
  /* tool ke apne rules (jaise Blended DRG: Excel copy ghante, portal till, downloads ON/OFF) — tool info.rules bheje tabhi dikhega */
  const R = info.rules;
  if (R) { const bar = $('#oS').closest('.bar'); bar.insertAdjacentHTML('beforebegin', '<h5 style="margin-top:14px">📥 DOWNLOAD RULES</h5><div class="mg"><label>EXCEL COPY WORKS FOR (HOURS)<input class="inpt" type="number" min="1" max="720" id="oH" value="' + (+R.hours || 24) + '"></label><label>PORTAL OPEN TILL<input class="inpt" type="date" id="oT" value="' + esc(R.till || '') + '"></label><label>DOWNLOADS<select class="inpt" id="oD"><option value="1"' + (R.dl ? ' selected' : '') + '>ON · users can download</option><option value="0"' + (R.dl ? '' : ' selected') + '>OFF · paused</option></select></label></div><p class="note">After "portal till" users cannot log in (Admin still can). Downloads OFF stops new Excel copies for users at once.</p>'); }
  $('#oS').onclick = (e) => busy(e.target, async () => {
    const p = { keepDays: +$('#oK').value, logDays: +$('#oL').value };
    if (R) { const h = Math.round(+$('#oH').value); if (!(h >= 1 && h <= 720)) return toast('Hours: 1 to 720', true); p.hours = h; if ($('#oT').value) p.till = $('#oT').value; p.dl = $('#oD').value === '1'; }
    await call(id, 'setOpts', p); toast('Settings saved'); S.info[id] = null; if (R) cpOpts(id);
  });
}

/* ----- RULES & SETTINGS (tool info.features me 'rules' ho tabhi dikhta hai) ----- */
const RULE_OPS = [['in', 'is one of'], ['nin', 'is NOT one of'], ['has', 'contains'], ['starts', 'starts with'], ['ends', 'ends with'], ['len', 'has exactly N digits'], ['lenne', 'does NOT have N digits'], ['lengt', 'has more than N digits'], ['lenlt', 'has fewer than N digits'], ['bothblank', 'BOTH columns blank (2nd column needed)'], ['pair', 'PAIR S & T'], ['neither', 'NEITHER column has'], ['blank', 'is blank'], ['nblank', 'is not blank']];
async function cpRules(id) {
  const D = await call(id, 'cfgGet'); const R = D.rules || [], ST = D.set || {}; const dis = new Set(ST.disabled || []);
  const opn = (o) => (RULE_OPS.find(x => x[0] === o) || [0, o])[1];
  const tg = (on, attr) => '<button class="tg' + (on ? ' on' : '') + '" ' + attr + '>' + (on ? 'ON' : 'OFF') + '</button>';
  const saveRules = async (msg) => { await call(id, 'cfgSet', { rules: R }); toast(msg || 'Rules saved · users get them within 30 seconds'); await cpRules(id); };
  B().innerHTML = '<div class="card"><h5>⚙ TOOL SETTINGS · ' + esc(tOf(id).name) + '</h5><div class="mg"><label>TOOL VALID TILL<input class="inpt" type="date" id="sX" value="' + esc(ST.expiry || '') + '"></label><label>TOOL ACCESS<select class="inpt" id="sL"><option value="0"' + (ST.lock ? '' : ' selected') + '>OPEN · everybody can use</option><option value="1"' + (ST.lock ? ' selected' : '') + '>LOCKED · only Admin</option></select></label><label>PC LOCK (one ID = one PC)<select class="inpt" id="sP"><option value="1"' + (ST.pcLock === false ? '' : ' selected') + '>ON · ID works only on its linked PC</option><option value="0"' + (ST.pcLock === false ? ' selected' : '') + '>OFF · ID works on any PC</option></select></label><label>AUTO AUDIT AFTER TRANSFER<select class="inpt" id="sA"><option value="1"' + (ST.autoAudit === false ? '' : ' selected') + '>ON</option><option value="0"' + (ST.autoAudit === false ? ' selected' : '') + '>OFF</option></select></label><label>COMP IND P · PER DIEM SCOPE<select class="inpt" id="sPS"><option value="P"' + (ST.pScope === 'ALL' ? '' : ' selected') + '>P · only the P rows of that SVC CAT (strict)</option><option value="ALL"' + (ST.pScope === 'ALL' ? ' selected' : '') + '>ALL · any P row of Orate (simple)</option></select></label></div><h5 style="margin-top:12px">🔘 BUTTONS FOR USERS</h5><div class="bar">' + (D.keys || []).map(k => '<span style="display:inline-flex;gap:6px;align-items:center;margin-right:12px"><b>' + esc(k) + '</b> ' + tg(!dis.has(k), 'data-k="' + esc(k) + '"') + '</span>').join('') + '</div><div class="bar"><button class="btn g" id="sS">💾 Save settings</button><button class="btn r" id="sFree">🔓 Free ALL PCs (everyone links again on next login)</button></div><p class="note">Loudspeaker is in the 📢 tab. Admin is never locked out.</p></div>' +
    '<div class="card"><h5>📏 AUDIT RULES · ' + R.filter(r => r.on).length + ' ON of ' + R.length + '</h5><div class="bar"><button class="btn g" id="rAdd">➕ Add rule</button></div><div class="tbox" style="max-height:52vh"><table><thead><tr><th>ON</th><th>CHECK (scope)</th><th>COLUMN</th><th>RULE</th><th>MODE</th><th>NOTE</th><th></th></tr></thead><tbody id="rT">' +
    R.map((r, i) => '<tr><td>' + tg(r.on !== false, 'data-rt="' + i + '"') + '</td><td>' + esc(String(r.scope || '*').replace(/\s+/g, ' ')) + '</td><td><b>' + esc(r.col || 'any') + (r.col2 ? ' & ' + esc(r.col2) : '') + '</b></td><td>' + esc(opn(r.op)) + (/^(blank|nblank)$/.test(r.op) ? '' : ': <b>' + esc(r.val || '-') + '</b>') + '</td><td>' + (r.mode === 'cell' ? 'cell only' : 'whole row') + '</td><td class="mut">' + esc(r.note || '') + '</td><td><button class="btn gh" data-re="' + i + '">✏</button> <button class="btn r" data-rd="' + i + '">🗑</button></td></tr>').join('') + '</tbody></table></div><p class="note">Rule "scope": <b>*</b> = all checks · <b>GRP::name</b> = all checks of one group · or the full "group | check" text. Easiest: ✏ edit an existing rule and change only the value.</p></div>';
  $('#sS').onclick = (e) => busy(e.target, async () => {
    const d = [...document.querySelectorAll('[data-k]')].filter(b => !b.classList.contains('on')).map(b => b.dataset.k);
    await call(id, 'cfgSet', { set: { expiry: $('#sX').value, lock: $('#sL').value === '1', pcLock: $('#sP').value === '1', autoAudit: $('#sA').value === '1', pScope: $('#sPS').value, disabled: d } }); toast('Settings saved · users get them within 30 seconds'); await cpRules(id);
  });
  $('#sFree').onclick = (e) => busy(e.target, async () => { if (!(await ask('Free ALL PCs?', 'Every user links to the PC they use on their next login.', 'Free all', true))) return; const r = await call(id, 'resetAllPc'); toast('PCs freed for ' + r.n + ' users'); });
  B().onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) return b.classList.toggle('on'), b.textContent = b.classList.contains('on') ? 'ON' : 'OFF';
    if (b.dataset.rt) { const r = R[+b.dataset.rt]; r.on = r.on === false; return busy(b, () => saveRules('Rule ' + (r.on ? 'ON' : 'OFF'))); }
    if (b.dataset.rd) { if (!(await ask('Delete rule?', String(R[+b.dataset.rd].note || R[+b.dataset.rd].col), 'Delete', true))) return; R.splice(+b.dataset.rd, 1); return busy(b, () => saveRules('Rule deleted')); }
    if (b.dataset.re || b.id === 'rAdd') {
      const isNew = b.id === 'rAdd'; const r = isNew ? { id: 'r' + Date.now().toString(36), on: true, scope: '*', col: '', col2: '', op: 'in', val: '', mode: 'row', note: '' } : R[+b.dataset.re];
      const m = modal('<h3>' + (isNew ? '➕ Add rule' : '✏ Edit rule') + '</h3><div class="mg"><label>SCOPE (which check)<input class="inpt" id="fS" value="' + esc(r.scope) + '"></label><label>COLUMN<input class="inpt" id="fC" value="' + esc(r.col) + '" placeholder="e.g. SVC CAT (S)"></label><label>2nd COLUMN (pair / both blank / neither)<input class="inpt" id="fC2" value="' + esc(r.col2 || '') + '"></label><label>RULE<select class="inpt" id="fO">' + RULE_OPS.map(o => '<option value="' + o[0] + '"' + (o[0] === r.op ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label><label>VALUE(S), comma separated<input class="inpt" id="fV" value="' + esc(r.val || '') + '"></label><label>MODE<select class="inpt" id="fM"><option value="row"' + (r.mode === 'cell' ? '' : ' selected') + '>whole row skipped</option><option value="cell"' + (r.mode === 'cell' ? ' selected' : '') + '>only that cell skipped</option></select></label></div><label style="display:block;margin-top:8px">NOTE<input class="inpt" id="fN" value="' + esc(r.note || '') + '"></label><div class="merr" id="fE"></div><div class="bar"><button class="btn g" id="fSv">💾 Save rule</button><button class="btn gh" data-x>Cancel</button></div>', 'sm');
      $('#fSv', m).onclick = async () => {
        const o = { id: r.id, on: r.on !== false, scope: $('#fS', m).value.trim() || '*', col: $('#fC', m).value.trim(), col2: $('#fC2', m).value.trim(), op: $('#fO', m).value, val: $('#fV', m).value.trim(), mode: $('#fM', m).value, note: $('#fN', m).value.trim() };
        if (!/^(blank|nblank)$/.test(o.op) && !o.val) return ($('#fE', m).textContent = 'Type the value(s).');
        if (/^(bothblank|pair|neither)$/.test(o.op) && (!o.col || !o.col2)) return ($('#fE', m).textContent = 'This rule needs two columns.');
        if (isNew) R.push(o); else R[+b.dataset.re] = o; m.remove(); busy(null, () => saveRules('Rule saved · tally uses it within 30 seconds'));
      };
    }
  };
}
/* ----- HOSTED project: software list (name · icon · category · status) ----- */
async function cpSoft(id) {
  const info = S.info[id] = await call(id, 'info'); const D = JSON.parse(JSON.stringify(info.soft || { cats: [], tools: [] }));
  const COLS = ['ocean', 'green', 'sky', 'rose', 'gold', 'violet', 'red', 'teal'];
  const ST = [['ready', '✅ Ready'], ['soon', '⏳ Coming soon'], ['hidden', '🚫 Hidden']];
  const draw = () => {
    B().innerHTML = '<div class="card"><h5>🧩 CATEGORIES · ' + D.cats.length + '</h5><div class="tbox"><table><thead><tr><th>#</th><th>NAME</th><th>ICON</th><th>COLOUR</th><th>SOFTWARE</th><th></th></tr></thead><tbody>' + D.cats.map((c, i) => '<tr><td>' + pad(i + 1) + '</td><td><input class="inpt" data-c="' + i + '|name" value="' + esc(c.name) + '"></td><td><input class="inpt" data-c="' + i + '|ico" value="' + esc(c.ico) + '" style="width:64px;text-align:center"></td><td><select class="inpt" data-c="' + i + '|col">' + COLS.map(k => '<option' + (k === c.col ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></td><td>' + D.tools.filter(x => x.cat === c.id).length + '</td><td><button class="btn gh" data-cm="' + i + '|-1">↑</button><button class="btn gh" data-cm="' + i + '|1">↓</button><button class="btn r" data-cx="' + i + '">🗑</button></td></tr>').join('') + '</tbody></table></div><div class="bar"><button class="btn" id="sfAc">➕ Add category</button></div></div>' +
      '<div class="card" style="margin-top:12px"><h5>🛠 SOFTWARE · ' + D.tools.length + ' · ' + D.tools.filter(x => x.status === 'ready').length + ' READY</h5><div class="tbox" style="max-height:46vh"><table><thead><tr><th>#</th><th>NAME</th><th>ICON</th><th>CATEGORY</th><th>STATUS</th><th></th></tr></thead><tbody>' + D.tools.map((x, i) => '<tr><td>' + pad(i + 1) + '</td><td><input class="inpt" data-t="' + i + '|name" value="' + esc(x.name) + '"></td><td><input class="inpt" data-t="' + i + '|ico" value="' + esc(x.ico) + '" style="width:64px;text-align:center"></td><td><select class="inpt" data-t="' + i + '|cat">' + D.cats.map(c => '<option value="' + esc(c.id) + '"' + (c.id === x.cat ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select></td><td><select class="inpt" data-t="' + i + '|status">' + ST.map(o => '<option value="' + o[0] + '"' + (o[0] === x.status ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></td><td><button class="btn gh" data-tm="' + i + '|-1">↑</button><button class="btn gh" data-tm="' + i + '|1">↓</button><button class="btn r" data-tx="' + i + '">🗑</button></td></tr>').join('') + '</tbody></table></div><div class="bar"><button class="btn" id="sfAt">➕ Add software</button><button class="btn g" id="sfS">💾 Save software list</button></div><p class="note">Shown on the tool\'s login board and inside. 🚫 Hidden = nobody sees it. Live after 💾 Save (users see it on next page open).</p></div>';
  };
  draw();
  const ed = (e) => { const t = e.target; if (t.dataset.c) { const [i, k] = t.dataset.c.split('|'); D.cats[+i][k] = t.value; } if (t.dataset.t) { const [i, k] = t.dataset.t.split('|'); D.tools[+i][k] = t.value; } };
  B().oninput = ed; B().onchange = ed;
  B().onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; const mv = (a, i, d) => { const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; draw(); };
    if (b.dataset.cm) { const [i, d] = b.dataset.cm.split('|'); return mv(D.cats, +i, +d); }
    if (b.dataset.tm) { const [i, d] = b.dataset.tm.split('|'); return mv(D.tools, +i, +d); }
    if (b.dataset.cx) { const c = D.cats[+b.dataset.cx]; if (D.tools.some(x => x.cat === c.id)) return toast('Move or delete its software first', true); D.cats.splice(+b.dataset.cx, 1); return draw(); }
    if (b.dataset.tx) { D.tools.splice(+b.dataset.tx, 1); return draw(); }
    if (b.id === 'sfAc') { D.cats.push({ id: 'c' + Date.now().toString(36), name: 'NEW CATEGORY', ico: '✨', col: 'violet' }); return draw(); }
    if (b.id === 'sfAt') { if (!D.cats.length) return toast('Add a category first', true); D.tools.push({ id: 't' + Date.now().toString(36), cat: D.cats[D.cats.length - 1].id, name: 'New tool', ico: '', status: 'soon' }); return draw(); }
    if (b.id === 'sfS') return busy(b, async () => { await call(id, 'setSoft', { cats: D.cats, tools: D.tools }); toast('Software list saved'); S.info[id] = null; await cpSoft(id); });
  };
}
/* ----- HOSTED project: settings switches (tool sends info.sw) ----- */
function cpOptsSw(id, info) {
  const V = {}; info.sw.forEach(d => { V[d.k] = d.v; });
  const row = (d) => '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:9px 0;border-bottom:1px dashed rgba(127,127,127,.25)"><div style="flex:1;min-width:220px"><b>' + esc(d.n) + '</b>' + (d.note ? '<div class="note" style="margin:2px 0 0">' + esc(d.note) + '</div>' : '') + '</div>' +
    (d.type === 'on' ? '<button class="tg' + (V[d.k] ? ' on' : '') + '" data-sw="' + d.k + '">' + (V[d.k] ? 'ON' : 'OFF') + '</button>'
      : d.type === 'num' ? '<input class="inpt" type="number" data-sv="' + d.k + '" min="' + d.min + '" max="' + d.max + '" value="' + esc(V[d.k]) + '" style="width:110px">'
        : d.type === 'date' ? '<input class="inpt" type="date" data-sv="' + d.k + '" value="' + esc(V[d.k]) + '">'
          : '<input class="inpt" data-sv="' + d.k + '" value="' + esc(V[d.k]) + '" style="width:min(440px,100%)">') + '</div>';
  B().innerHTML = '<div class="card" style="max-width:880px"><h5>⚙ ' + esc(tOf(id).name) + ' · SETTINGS</h5>' + info.sw.map(row).join('') + '<div class="bar"><button class="btn g" id="oS">💾 Save settings</button></div><p class="note">Hosted in Control Room · ' + info.users + ' users · logs kept ' + (info.logDays || 30) + ' days (⚙ HUB SETTINGS). Users get new settings on next login / page open; logged-in pages check every 5 minutes.</p></div>';
  B().onclick = (e) => { const b = e.target.closest('[data-sw]'); if (!b) return; V[b.dataset.sw] = !V[b.dataset.sw]; b.classList.toggle('on', V[b.dataset.sw]); b.textContent = V[b.dataset.sw] ? 'ON' : 'OFF'; };
  B().oninput = (e) => { const t = e.target; if (t.dataset.sv) V[t.dataset.sv] = t.value; };
  $('#oS').onclick = (e) => busy(e.target, async () => { await call(id, 'setOpts', { sw: V }); toast('Settings saved'); S.info[id] = null; const inf = S.info[id] = await call(id, 'info'); cpOptsSw(id, inf); });
}
/* ----- link & key (add / edit project) ----- */
async function cpLink(id) { linkForm(id === '__new__' ? null : tOf(id), B()); }
/* ================= 🌐 ORG & SETTINGS (OPERATIONAL HUB) =================
   Only for projects whose info has org:1. Everything the Hub shows is set here:
   levels, access, processes + targets, people + "reports to", and data import (paste from Excel). */
const OGT = [['people', '👥 PEOPLE & TREE'], ['import', '📥 IMPORT DATA'], ['procs', '🧭 PROCESSES & TARGETS'], ['access', '🔐 LEVELS & ACCESS'], ['months', '🗓 DATA MONTHS']];
const OG = { sub: 'people', q: '', kind: 'day', mode: 'upd', paste: '', chk: null };
async function cpOrg(id) {
  const D = S._og = await call(id, 'orgGet');
  const tabs = '<div class="bar">' + OGT.map(([k, l]) => '<button class="cb' + (OG.sub === k ? ' on' : '') + '" data-ogs="' + k + '"' + (OG.sub === k ? ' style="border-color:var(--g);color:#03140a;background:var(--g)"' : '') + '>' + l + '</button>').join('') + '<span class="mut" style="margin-left:auto">Site: <b>' + esc(D.site) + '</b> · ' + D.people.length + ' people · ' + D.procs.length + ' processes</span></div>';
  B().innerHTML = tabs + '<div id="ogB"></div>';
  B().onclick = (e) => { const b = e.target.closest('[data-ogs]'); if (b) { OG.sub = b.dataset.ogs; OG.chk = null; cpOrg(id); } };
  B().onchange = null;
  await ({ people: ogPeople, import: ogImport, procs: ogProcs, access: ogAccess, months: ogMonths })[OG.sub](id, D);
}
const ogB = () => $('#ogB');
const pName = (D, e) => { const k = String(e || '').toLowerCase(); const u = D.people.find(x => String(x.e).toLowerCase() === k); return u ? u.n : (e ? e + ' (not in list)' : '—'); };
const prTxt = (D, pr) => (pr || []).map(z => { const p = D.procs.find(x => x.id === z.p); return (p ? p.n : z.p) + ((pr.length > 1) ? ' ' + z.s + '%' : ''); }).join(' + ') || '—';
function ogTree(D) {
  const km = {}; D.people.forEach(u => { const k = String(u.to || '').toLowerCase(); (km[k] = km[k] || []).push(u); });
  const ids = new Set(D.people.map(u => String(u.e).toLowerCase()));
  const roots = D.people.filter(u => !u.to || !ids.has(String(u.to).toLowerCase()));
  const out = []; const seen = new Set();
  const walk = (u, d) => { const k = String(u.e).toLowerCase(); if (seen.has(k) || d > 12) return; seen.add(k); out.push([u, d]); (km[k] || []).sort((a, b) => D.roles.indexOf(a.r) - D.roles.indexOf(b.r) || a.n.localeCompare(b.n)).forEach(x => walk(x, d + 1)); };
  roots.sort((a, b) => D.roles.indexOf(a.r) - D.roles.indexOf(b.r)).forEach(u => walk(u, 0));
  return out;
}
async function ogPeople(id, D) {
  const tree = ogTree(D); const kids = {}; D.people.forEach(u => { const k = String(u.to || '').toLowerCase(); kids[k] = (kids[k] || 0) + 1; });
  const draw = () => {
    const q = OG.q.toLowerCase();
    $('#ogT').innerHTML = tree.filter(([u]) => !q || (u.e + ' ' + u.n + ' ' + u.m + ' ' + u.r + ' ' + prTxt(D, u.pr) + ' ' + pName(D, u.to)).toLowerCase().includes(q)).map(([u, d]) =>
      '<tr><td style="padding-left:' + (8 + (q ? 0 : d * 18)) + 'px;white-space:nowrap">' + (d && !q ? '<span class="mut">└ </span>' : '') + '<b>' + esc(u.n) + '</b>' + (kids[String(u.e).toLowerCase()] ? ' <span class="mut">(' + kids[String(u.e).toLowerCase()] + ')</span>' : '') + '</td><td>' + esc(u.e) + '</td><td>' + esc(u.m || '') + '</td><td>' + esc(u.r) + '</td><td>' + esc(prTxt(D, u.pr)) + '</td><td>' + esc(pName(D, u.to)) + '</td><td>' + esc(u.sh || '') + '</td><td><span class="pc ' + (u.st === 'Active' ? 'ok' : u.st === 'Exit' ? 'miss' : 'old') + '">' + esc(u.st) + '</span></td><td>' + (u.pwSet ? '<span class="pc ok">SET</span>' : '<span class="mut">first login</span>') + '</td><td style="white-space:nowrap"><button class="btn gh" data-ope="' + esc(u.e) + '">✏</button> <button class="btn r" data-opd="' + esc(u.e) + '">✕</button></td></tr>').join('') || '<tr><td colspan="10" class="empty">No people yet. Use 📥 IMPORT DATA → People, or ➕ Add person.</td></tr>';
  };
  ogB().innerHTML = '<div class="card"><h5>👥 PEOPLE &amp; REPORTS-TO TREE</h5><div class="bar"><input class="inpt" id="ogQ" placeholder="🔍 Search name / EMP ID / MSID / process" value="' + esc(OG.q) + '" style="flex:1 1 260px"><button class="btn g" id="ogAdd">➕ Add person</button><button class="btn" id="ogXl">⬇ People Excel</button></div>' +
    '<div class="tbox" style="max-height:60vh"><table><thead><tr><th>NAME (TREE)</th><th>EMP ID</th><th>MSID</th><th>LEVEL</th><th>PROCESS</th><th>REPORTS TO</th><th>SHIFT</th><th>STATUS</th><th>PASSWORD</th><th></th></tr></thead><tbody id="ogT"></tbody></table></div>' +
    '<p class="note">Everyone sees only themself and the people under them (any depth). Someone in 2 processes gets a split %, so Vol/FTE is never counted twice. A new level above the Head? Add it in 🔐 LEVELS &amp; ACCESS, then set the Head to report to that person.</p></div>';
  draw(); $('#ogQ').oninput = (e) => { OG.q = e.target.value; draw(); };
  $('#ogAdd').onclick = () => ogPerson(id, D, null);
  $('#ogXl').onclick = () => download(xlsx([{ name: 'People', rows: ogPeopleRows(D) }]), tOf(id).bk + '_People_' + S.today + '.xlsx');
  ogB().onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ope) return ogPerson(id, D, D.people.find(u => u.e === b.dataset.ope));
    if (b.dataset.opd) { const u = D.people.find(x => x.e === b.dataset.opd); if (!(await ask('Remove ' + u.n + '?', 'They will not be able to log in to the Hub. Their saved data stays.', 'Remove', true))) return; busy(b, async () => { await call(id, 'personDel', { e: u.e }); toast('Removed · ' + u.n); cpOrg(id); }); }
  };
}
function ogPeopleRows(D) {
  return [['EMP ID', 'Name', 'MSID', 'Role', 'Reports To', 'Process', 'Split %', 'Site', 'Shift', 'Status']].concat(ogTree(D).map(([u]) => [u.e, u.n, u.m || '', u.r, u.to || '', (u.pr || []).map(z => (D.procs.find(p => p.id === z.p) || {}).n || z.p).join('; '), u.pr && u.pr.length > 1 ? u.pr.map(z => z.s).join('; ') : '', u.site || D.site, u.sh || 'Day', u.st]));
}
function ogPerson(id, D, u) {
  const isNew = !u; u = u || { e: '', n: '', m: '', r: D.roles[D.roles.length - 1], to: '', pr: [], site: D.site, sh: 'Day', st: 'Active' };
  const pr = (u.pr || []).concat([{}, {}, {}]).slice(0, 3);
  const opts = (sel) => '<option value="">— none (top) —</option>' + D.people.filter(x => x.e !== u.e).sort((a, b) => D.roles.indexOf(a.r) - D.roles.indexOf(b.r) || a.n.localeCompare(b.n)).map(x => '<option value="' + esc(x.e) + '"' + (String(x.e).toLowerCase() === String(sel || '').toLowerCase() ? ' selected' : '') + '>' + esc(x.n + ' · ' + x.r + ' · ' + x.e) + '</option>').join('');
  const m = modal('<h3>' + (isNew ? '➕ Add person' : '✏ ' + esc(u.n)) + '<button class="btn gh x" data-x>✕</button></h3><div class="mg"><label>EMP ID<input class="inpt" id="pE" value="' + esc(u.e) + '"></label><label>NAME<input class="inpt" id="pN" value="' + esc(u.n) + '"></label><label>MSID<input class="inpt" id="pM" value="' + esc(u.m || '') + '"></label><label>LEVEL<select class="inpt" id="pR">' + D.roles.map(r => '<option' + (r === u.r ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></label><label>REPORTS TO<select class="inpt" id="pT">' + opts(u.to) + '</select></label><label>SITE<input class="inpt" id="pS" value="' + esc(u.site || D.site) + '"></label><label>SHIFT<input class="inpt" id="pH" value="' + esc(u.sh || 'Day') + '"></label><label>STATUS<select class="inpt" id="pX">' + ['Active', 'Leave', 'Exit'].map(s => '<option' + (s === u.st ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label></div>' +
    '<h5 style="margin:10px 0 4px">PROCESS (up to 3 · split % only when more than one)</h5><div class="mg">' + pr.map((z, i) => '<label>PROCESS ' + (i + 1) + '<select class="inpt" data-pp="' + i + '"><option value="">—</option>' + D.procs.map(p => '<option value="' + esc(p.id) + '"' + (p.id === z.p ? ' selected' : '') + '>' + esc(p.n) + '</option>').join('') + '</select></label><label>SPLIT %<input class="inpt" type="number" min="0" max="100" data-ps="' + i + '" value="' + esc(z.s == null ? '' : z.s) + '"></label>').join('') + '</div><div class="merr" id="pErr"></div><div class="bar"><button class="btn g" id="pSv">💾 Save</button><button class="btn gh" data-x>Cancel</button></div>');
  $('#pSv', m).onclick = (e) => busy(e.target, async () => {
    const prs = [0, 1, 2].map(i => ({ p: $('[data-pp="' + i + '"]', m).value, s: $('[data-ps="' + i + '"]', m).value })).filter(z => z.p);
    try { await call(id, 'personSave', { person: { e: $('#pE', m).value, n: $('#pN', m).value, m: $('#pM', m).value, r: $('#pR', m).value, to: $('#pT', m).value, site: $('#pS', m).value, sh: $('#pH', m).value, st: $('#pX', m).value, pr: prs }, old: isNew ? null : u.e }); m.remove(); toast('Saved · ' + $('#pN', m).value); cpOrg(id); }
    catch (er) { $('#pErr', m).textContent = er.message; }
  });
}
const OGK = {
  people: { n: 'People (who reports to whom)', file: 'People', head: ['EMP ID', 'Name', 'MSID', 'Role', 'Reports To', 'Process', 'Split %', 'Site', 'Shift', 'Status'], modes: [['upd', 'Update matching EMP IDs, add new ones'], ['new', 'Add new people only'], ['rep', 'Replace the whole people list']],
    note: 'Role = one of your levels. Reports To = the EMP ID of their boss. Two processes: "Provider Pick; PCRL" and Split "60; 40".' },
  day: { n: 'Daily Productivity', file: 'Daily_Productivity', head: ['Date', 'EMP ID', 'Process', 'Volume', 'FTE'], modes: [['upd', 'Update matching rows, add new ones'], ['new', 'Add new rows only (skip existing)'], ['rep', 'Replace whole dates in this paste']],
    note: 'One row per person per day. Date like 05/11/2026 (day/month/year) or 2026-11-05. FTE = 1 for a full day (or a column named "Hours", 8 hours = 1 FTE). Process can stay empty when the person has only one. MSID also works in place of EMP ID.' },
  mon: { n: 'Monthly Quality · Rating · Bright Idea · CBA', file: 'Monthly_Quality_Rating_BI', head: ['Month', 'EMP ID', 'Process', 'Audited', 'Errors', 'Rating', 'BI Active', 'BI Completed', 'CBA Value', 'CBA Status'], modes: [['upd', 'Update matching rows (blank cells keep old values)'], ['new', 'Add new rows only'], ['rep', 'Replace whole months in this paste']],
    note: 'Month like Nov-2026 or 2026-11. Rating 0 to 5. CBA Value in ₹. Quality and Rating can come in different pastes — blank cells never wipe saved values.' }
};
function ogTemplate(id, D, kind) {
  const k = OGK[kind]; let rows = [k.head];
  if (kind === 'people') rows = D.people.length ? ogPeopleRows(D) : rows.concat([['', 'Praveen Chandra', '', 'Head', '', '', '', D.site, 'Day', 'Active'], ['', 'Long', '', 'Manager', '(EMP ID of Praveen)', 'Vaccn', '', D.site, 'Day', 'Active'], ['', 'Nuthan', '', 'Manager', '(EMP ID of Praveen)', 'Provider Pick; PCRL', '60; 40', D.site, 'Day', 'Active'], ['', 'Yogi', '', 'Manager', '(EMP ID of Praveen)', 'Provider Pick; UAT', '50; 50', D.site, 'Day', 'Active']]);
  const help = [['Column', 'What to fill']].concat(k.head.map(h => [h, ''])).concat([[], ['Note', k.note], ['Processes', D.procs.map(p => p.n).join(', ')], ['Levels', D.roles.join(' > ')]]);
  download(xlsx([{ name: k.file, rows }, { name: 'How to fill', rows: help }]), 'OperationalHub_' + k.file + '_Template.xlsx');
}
function ogParse(txt) { /* Excel copy = tab separated; CSV also works */
  txt = String(txt || '').replace(/\r/g, ''); const lines = txt.split('\n').filter(l => l.trim() !== '');
  if (!lines.length) return []; const tab = lines[0].includes('\t');
  if (tab) return lines.map(l => l.split('\t'));
  return lines.map(l => { const out = []; let cur = '', qq = false; for (let i = 0; i < l.length; i++) { const c = l[i]; if (qq) { if (c === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') qq = false; else cur += c; } else if (c === '"') qq = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; });
}
async function ogImport(id, D) {
  const k = OGK[OG.kind]; const rows = ogParse(OG.paste); const c = OG.chk;
  ogB().innerHTML = '<div class="cols2"><div class="card"><h5>📥 IMPORT · STEP 1 · WHAT ARE YOU LOADING?</h5><div class="bar">' + Object.keys(OGK).map(x => '<button class="cb" data-ogk="' + x + '"' + (x === OG.kind ? ' style="border-color:var(--g);color:#03140a;background:var(--g)"' : '') + '>' + esc(OGK[x].n) + '</button>').join('') + '</div>' +
    '<div class="bar"><button class="btn o" id="ogTpl">⬇ Download ' + esc(k.n) + ' template</button></div><p class="note">' + esc(k.note) + '</p>' +
    '<h5 style="margin-top:12px">STEP 2 · PASTE FROM EXCEL (heading row + data)</h5><textarea class="inpt" id="ogP" rows="10" style="width:100%;resize:vertical;font-size:12.5px" placeholder="Select the cells in Excel (with the heading row) → Ctrl+C → click here → Ctrl+V">' + esc(OG.paste) + '</textarea><div class="bar"><label class="btn gh" style="cursor:pointer">📄 Or choose a CSV file<input type="file" id="ogF" accept=".csv,.txt,.tsv" hidden></label><span class="mut" id="ogCnt">' + (rows.length ? (rows.length - 1) + ' data rows · ' + rows[0].length + ' columns' : 'nothing pasted yet') + '</span></div>' +
    '<h5 style="margin-top:12px">STEP 3 · HOW TO LOAD</h5>' + k.modes.map(([v, l]) => '<label style="display:flex;gap:8px;align-items:center;margin:6px 0;cursor:pointer"><input type="radio" name="ogM" value="' + v + '"' + (OG.mode === v ? ' checked' : '') + '> ' + esc(l) + '</label>').join('') +
    '<div class="bar"><button class="btn" id="ogChk"' + (rows.length < 2 ? ' disabled' : '') + '>🔍 Check first</button><button class="btn g" id="ogGo"' + (c && c.okFor === OG.kind + OG.mode + OG.paste.length ? '' : ' disabled') + '>✅ Import now</button><button class="btn gh" id="ogClr">Clear</button></div></div>' +
    '<div class="card" id="ogPrev"><h5>PREVIEW &amp; CHECK</h5>' + (c ? '<div class="bar"><span class="pc ok">+' + c.add + ' new</span><span class="pc old">' + c.upd + ' update</span>' + (c.skip ? '<span class="pc">' + c.skip + ' skipped</span>' : '') + (c.removed ? '<span class="pc miss">' + c.removed + ' removed</span>' : '') + '<span class="pc ' + (c.err.length ? 'miss' : 'ok') + '">' + c.err.length + ' error rows (not loaded)</span>' + (c.months && c.months.length ? '<span class="mut">Months: ' + esc(c.months.join(', ')) + '</span>' : '') + '</div>' +
      (c.err.length ? '<div class="tbox" style="max-height:160px"><table><thead><tr><th>ROW</th><th>PROBLEM</th></tr></thead><tbody>' + c.err.map(x => '<tr><td>' + x.row + '</td><td class="rd" style="white-space:normal">' + esc(x.m) + '</td></tr>').join('') + '</tbody></table></div>' : '') +
      (c.warn && c.warn.length ? '<p class="note y">' + c.warn.map(esc).join('<br>') + '</p>' : '') : '<p class="note">Press 🔍 Check first. Nothing is saved until you press ✅ Import now.</p>') +
    (rows.length ? '<div class="tbox" style="max-height:38vh;margin-top:8px"><table><thead><tr>' + rows[0].map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.slice(1, 60).map(r => '<tr>' + rows[0].map((_, i) => '<td>' + esc(r[i] == null ? '' : r[i]) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' + (rows.length > 61 ? '<p class="note">Showing first 60 rows.</p>' : '') : '') + '</div></div>';
  const keep = () => { if (OG.paste !== $('#ogP').value) { OG.paste = $('#ogP').value; OG.chk = null; } };
  let pT = null; $('#ogP').oninput = () => { keep(); $('#ogGo').disabled = true; clearTimeout(pT); pT = setTimeout(() => { const r = ogParse(OG.paste); $('#ogChk').disabled = r.length < 2; $('#ogCnt').textContent = r.length ? (r.length - 1) + ' data rows · ' + r[0].length + ' columns' : 'nothing pasted yet'; }, 250); };
  $('#ogF').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; OG.paste = await f.text(); OG.chk = null; ogImport(id, D); };
  $$('[name="ogM"]').forEach(r => r.onchange = () => { OG.mode = r.value; OG.chk = null; ogImport(id, D); });
  $('#ogTpl').onclick = () => ogTemplate(id, D, OG.kind);
  $('#ogClr').onclick = () => { OG.paste = ''; OG.chk = null; ogImport(id, D); };
  ogB().onclick = (e) => { const b = e.target.closest('[data-ogk]'); if (b) { OG.kind = b.dataset.ogk; OG.mode = 'upd'; OG.chk = null; ogImport(id, D); } };
  $('#ogChk').onclick = (e) => busy(e.target, async () => { keep(); const r = ogParse(OG.paste); const res = await call(id, 'import', { kind: OG.kind, mode: OG.mode, rows: r, dry: true }); res.okFor = OG.kind + OG.mode + OG.paste.length; OG.chk = res; ogImport(id, D); });
  $('#ogGo').onclick = async (e) => {
    if (OG.mode === 'rep' && !(await ask('Replace?', OG.kind === 'people' ? 'People not in this paste will be removed from the Hub.' : 'Saved rows for the same ' + (OG.kind === 'day' ? 'dates' : 'months') + ' will be replaced by this paste.', 'Replace', true))) return;
    busy(e.target, async () => { const res = await call(id, 'import', { kind: OG.kind, mode: OG.mode, rows: ogParse(OG.paste) }); toast('Imported · +' + res.add + ' new · ' + res.upd + ' updated' + (res.err.length ? ' · ' + res.err.length + ' error rows skipped' : '')); OG.paste = ''; OG.chk = null; cpOrg(id); });
  };
}
async function ogProcs(id, D) {
  let P = D.procs.map(p => Object.assign({}, p));
  const draw = () => { ogB().innerHTML = '<div class="card" style="max-width:1000px"><h5>🧭 PROCESSES &amp; TARGETS · ' + esc(D.site) + '</h5><div class="tbox" style="max-height:60vh"><table><thead><tr><th>#</th><th>PROCESS</th><th>COLOUR</th><th>DAILY VOLUME PER FTE TARGET</th><th>QUALITY TARGET %</th><th>SHOW IN HUB</th><th></th></tr></thead><tbody>' +
    P.map((p, i) => '<tr><td class="mut">' + (i + 1) + '</td><td><input class="inpt" data-pn="' + i + '" value="' + esc(p.n) + '"></td><td><input type="color" data-pc="' + i + '" value="' + esc(p.c || '#2563eb') + '" style="width:44px;height:30px;border:0;background:none"></td><td><input class="inpt" type="number" min="0" step="any" data-pv="' + i + '" value="' + esc(p.vt || '') + '" placeholder="e.g. 300"></td><td><input class="inpt" type="number" min="0" max="100" step="any" data-pq="' + i + '" value="' + esc(p.qt == null ? 98 : p.qt) + '"></td><td><button class="tg' + (p.on !== false ? ' on' : '') + '" data-pon="' + i + '">' + (p.on !== false ? 'ON' : 'OFF') + '</button></td><td><button class="btn r" data-px="' + i + '">✕</button></td></tr>').join('') +
    '</tbody></table></div><div class="bar"><button class="btn gh" id="prAdd">➕ Add process</button><button class="btn g" id="prSv">💾 Save processes</button></div><p class="note">Productivity % in the Hub = (Volume ÷ FTE per day) ÷ this target. Empty target = productivity not shown for that process. Many more processes can be added any time.</p></div>'; };
  const read = () => P.forEach((p, i) => { p.n = $('[data-pn="' + i + '"]').value; p.c = $('[data-pc="' + i + '"]').value; p.vt = $('[data-pv="' + i + '"]').value; p.qt = $('[data-pq="' + i + '"]').value; });
  draw();
  ogB().onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'prAdd') { read(); P.push({ n: '', c: '#2563eb', vt: '', qt: 98, on: true }); return draw(); }
    if (b.dataset.pon) { read(); const p = P[+b.dataset.pon]; p.on = p.on === false; return draw(); }
    if (b.dataset.px) { read(); const p = P[+b.dataset.px]; const used = D.people.filter(u => (u.pr || []).some(z => z.p === p.id)).length; if (used && !(await ask('Remove ' + p.n + '?', used + ' people are mapped to it. Their saved data stays, but the Hub will not show this process.', 'Remove', true))) return; P.splice(+b.dataset.px, 1); return draw(); }
    if (b.id === 'prSv') { read(); busy(b, async () => { await call(id, 'orgSet', { procs: P }); toast('Processes saved'); cpOrg(id); }); }
  };
}
async function ogAccess(id, D) {
  let R = D.roles.slice(); const A = JSON.parse(JSON.stringify(D.acc || {}));
  const K = [['rate', 'Ratings'], ['bi', 'Bright Ideas & CBA'], ['e360', 'Employee 360'], ['xl', 'Excel export']];
  const draw = () => { ogB().innerHTML = '<div class="cols2"><div class="card"><h5>🪜 LEVELS (TOP → BOTTOM)</h5>' + R.map((r, i) => '<div class="bar"><b class="mut" style="width:22px">' + (i + 1) + '</b><input class="inpt" data-rl="' + i + '" value="' + esc(r) + '" style="flex:1"><button class="btn gh" data-rm="' + i + '|-1">↑</button><button class="btn gh" data-rm="' + i + '|1">↓</button><button class="btn r" data-rx="' + i + '">✕</button></div>').join('') +
    '<div class="bar"><button class="btn gh" id="rlTop">➕ Add level on top</button><button class="btn gh" id="rlAdd">➕ Add level at bottom</button></div><label class="mut" style="display:flex;gap:8px;align-items:center">SITE <input class="inpt" id="rlSite" value="' + esc(D.site) + '"></label><p class="note">Levels are only names. Who sees what comes from "reports to": everyone sees themself and everyone under them.</p></div>' +
    '<div class="card"><h5>🔐 WHAT EACH LEVEL CAN SEE IN THE HUB</h5><div class="tbox"><table><thead><tr><th>LEVEL</th>' + K.map(k => '<th>' + esc(k[1]) + '</th>').join('') + '</tr></thead><tbody>' + R.map(r => '<tr><td><b>' + esc(r) + '</b></td>' + K.map(([k]) => { const on = !!((A[r] || {})[k]); return '<td><button class="tg' + (on ? ' on' : '') + '" data-ak="' + esc(r) + '|' + k + '">' + (on ? 'ON' : 'OFF') + '</button></td>'; }).join('') + '</tr>').join('') +
    '</tbody></table></div><p class="note">Productivity, Quality and Vol/FTE are always shown (for their own tree). The Hub is view-only for every level — nothing can be edited there.</p></div></div><div class="bar"><button class="btn g" id="rlSv">💾 Save levels &amp; access</button></div>'; };
  const read = () => { R = R.map((r, i) => { const v = $('[data-rl="' + i + '"]').value.trim(); if (v !== r) { A[v] = A[r] || {}; } return v; }); };
  draw();
  ogB().onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ak) { const [r, k] = b.dataset.ak.split('|'); A[r] = A[r] || {}; A[r][k] = A[r][k] ? 0 : 1; read(); return draw(); }
    if (b.id === 'rlTop') { read(); R.unshift('New level'); return draw(); }
    if (b.id === 'rlAdd') { read(); R.push('New level'); return draw(); }
    if (b.dataset.rx) { read(); R.splice(+b.dataset.rx, 1); return draw(); }
    if (b.dataset.rm) { read(); const [i, d] = b.dataset.rm.split('|').map(Number); const j = i + d; if (j < 0 || j >= R.length) return; [R[i], R[j]] = [R[j], R[i]]; return draw(); }
    if (b.id === 'rlSv') { read(); busy(b, async () => { await call(id, 'orgSet', { roles: R, acc: A, site: $('#rlSite').value }); toast('Levels & access saved'); cpOrg(id); }); }
  };
}
async function ogMonths(id, D) {
  const row = (x, k) => '<tr><td><b>' + esc(x.m) + '</b></td><td>' + x.n + '</td><td>' + x.u + '</td><td>' + (x.a ? esc(x.a) + ' → ' + esc(x.b) : '') + '</td><td style="white-space:nowrap"><button class="btn" data-mx="' + esc(x.m) + '">⬇ Excel</button> <button class="btn r" data-md="' + k + '|' + esc(x.m) + '">🗑 Delete</button></td></tr>';
  ogB().innerHTML = '<div class="cols2"><div class="card"><h5>🗓 DAILY PRODUCTIVITY ON SERVER</h5><div class="tbox" style="max-height:60vh"><table><thead><tr><th>MONTH</th><th>ROWS</th><th>PEOPLE</th><th>DATES</th><th></th></tr></thead><tbody>' + (D.days.map(x => row(x, 'day')).join('') || '<tr><td colspan="5" class="empty">No daily data yet</td></tr>') + '</tbody></table></div></div>' +
    '<div class="card"><h5>🗓 MONTHLY QUALITY · RATING · BI · CBA</h5><div class="tbox" style="max-height:60vh"><table><thead><tr><th>MONTH</th><th>ROWS</th><th>PEOPLE</th><th></th><th></th></tr></thead><tbody>' + (D.mons.map(x => row(x, 'mon')).join('') || '<tr><td colspan="5" class="empty">No monthly data yet</td></tr>') + '</tbody></table></div></div></div><p class="note">⬇ Excel gives both daily and monthly rows of that month. Delete removes that month from the server only.</p>';
  ogB().onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mx) return busy(b, async () => { const r = await call(id, 'dataXl', { m: b.dataset.mx }); const nm = (pid) => (D.procs.find(p => p.id === pid) || {}).n || pid; const pn = (e2) => pName(D, e2);
      download(xlsx([{ name: 'Daily ' + b.dataset.mx, rows: [['Date', 'EMP ID', 'Name', 'Process', 'Volume', 'FTE']].concat(r.days.map(x => [x.d, x.e, pn(x.e), nm(x.p), x.vol, x.fte])) }, { name: 'Monthly ' + b.dataset.mx, rows: [['Month', 'EMP ID', 'Name', 'Process', 'Audited', 'Errors', 'Rating', 'BI Active', 'BI Completed', 'CBA Value', 'CBA Status']].concat(r.mons.map(x => [x.m, x.e, pn(x.e), nm(x.p), x.aud, x.err, x.rate, x.bia, x.bid, x.cba, x.cbs])) }]), 'OperationalHub_' + b.dataset.mx + '.xlsx'); });
    if (b.dataset.md) { const [k, m] = b.dataset.md.split('|'); if (!(await ask('Delete ' + m + '?', (k === 'day' ? 'Daily productivity' : 'Monthly quality / rating / BI') + ' rows of ' + m + ' will be removed from the server. Take the Excel first if you need it.', 'Delete', true))) return; busy(b, async () => { await call(id, 'dataDel', { kind: k, m }); toast('Deleted · ' + m); cpOrg(id); }); }
  };
}

function linkForm(t, box) {
  const isNew = !t || !t.id || !S.tools.some(x => x.id === t.id); t = t || { name: '', ver: '', url: '', color: K('#5aa8ff'), log: '', bk: '', gh: '', note: '' };
  box.innerHTML = '<div class="card" style="max-width:900px"><h5>🔗 ' + (isNew ? 'ADD NEW PROJECT' : 'LINK & CONTROL KEY · ' + esc(t.name)) + '</h5><div class="mg"><label>PROJECT NAME<input class="inpt" id="kN" value="' + esc(t.name) + '"></label><label>VERSION<input class="inpt" id="kV" value="' + esc(t.ver) + '" placeholder="V35.0.7"></label><label>COLOUR<input class="inpt" type="color" id="kC" value="' + esc(t.color) + '" style="height:36px;padding:2px"></label><label style="grid-column:1/-1">TOOL LINK (VERCEL)<input class="inpt" id="kU" value="' + esc(t.url) + '" placeholder="https://your-tool.vercel.app"></label><label style="grid-column:1/-1;display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="kH"' + (t.hosted ? ' checked' : '') + '> <b>HOSTED IN CONTROL ROOM</b> <span class="mut">— tool has no server / no database; its users, settings and logs live here (no control key needed)</span></label><label>CONTROL KEY<input class="inpt" type="password" id="kK" placeholder="' + (t.hasKey ? '•••••••• saved (leave empty to keep)' : 'same as tool CONTROL_KEY') + '"></label><label>LOG NAME (tool sends as)<input class="inpt" id="kL" value="' + esc(t.log || '') + '" placeholder="DBM TRACKER"></label><label>BACKUP FOLDER NAME<input class="inpt" id="kB" value="' + esc(t.bk || '') + '" placeholder="DBM_Tracker_Backup"></label><label style="grid-column:1/-1">GITHUB LINK (optional)<input class="inpt" id="kG" value="' + esc(t.gh || '') + '"></label><label style="grid-column:1/-1">NOTE<input class="inpt" id="kO" value="' + esc(t.note || '') + '"></label></div><div class="merr" id="kE"></div><div class="bar"><button class="btn g" id="kS">💾 Save</button>' + (isNew ? '' : '<button class="btn" id="kT">⚡ Test connection</button>' + (t.url ? '<a class="btn gh" style="text-decoration:none" href="' + esc(t.url) + '" target="_blank" rel="noopener">↗ Open tool</a>' : '') + (t.gh ? '<a class="btn gh" style="text-decoration:none" href="' + esc(t.gh) + '" target="_blank" rel="noopener">↗ GitHub</a>' : '') + '<button class="btn r" id="kD">🗑 Remove from Control Room</button>') + '</div><p class="note"><b>Control key</b> = a long password you make (min 12 letters). Put the SAME key in the tool\'s Vercel → Settings → Environment Variables → <b>CONTROL_KEY</b> → Redeploy. Without key: lane + ↗ link only (no controls).</p></div>';
  $('#kS', box).onclick = (e) => busy(e.target, async () => { const k = $('#kK', box).value.trim(); if (k && k.length < 12) { $('#kE', box).textContent = 'Control key: min 12 characters.'; return; } const r = await api('saveTool', { tool: { id: isNew ? null : t.id, name: $('#kN', box).value, ver: $('#kV', box).value, url: $('#kU', box).value, color: $('#kC', box).value, key: k || '__keep__', hosted: $('#kH', box).checked, log: $('#kL', box).value, bk: $('#kB', box).value, gh: $('#kG', box).value, note: $('#kO', box).value } }); toast('Saved'); S.info[r.id] = null; await poll(); statsTools(); const ov = box.closest('.ovl'); if (ov) ov.remove(); if (isNew) toolsModal(); else openCP(r.id, 'link'); });
  const kt = $('#kT', box); if (kt) kt.onclick = (e) => busy(e.target, async () => { const r = await call(t.id, 'info'); toast('✓ Connected · ' + r.title + ' · ' + r.users + ' users'); });
  const kd = $('#kD', box); if (kd) kd.onclick = async () => { if (!(await ask('Remove project?', t.name + ' will be removed from Control Room (the tool itself and its data stay).', 'Remove', true))) return; await api('delTool', { id: t.id }); toast('Removed'); box.closest('.ovl').remove(); await poll(); };
}
/* ----- tools & links list ----- */
function toolsModal() {
  const m = modal('<h3>🔗 TOOLS & LINKS · ' + S.tools.length + ' PROJECTS<button class="btn g" id="tmAdd">➕ Add project</button><button class="btn gh x" data-x>✕</button></h3><div class="tbox" style="max-height:70vh"><table><thead><tr><th>#</th><th>PROJECT</th><th>VERSION</th><th>LINK</th><th>STATUS</th><th>MOVE</th><th></th></tr></thead><tbody>' + S.tools.map(t => '<tr><td><input class="inpt" data-mv="' + esc(t.id) + '" value="' + t.no + '" style="width:54px;color:' + esc(t.color) + ';font-weight:800"></td><td><b style="color:' + esc(t.color) + '">●</b> <b>' + esc(t.name) + '</b></td><td>' + esc(t.ver) + '</td><td>' + (t.url ? '<a href="' + esc(t.url) + '" target="_blank" rel="noopener">' + esc(t.url.replace(/^https?:\/\//, '')) + ' ↗</a>' : '<span class="mut">— add link —</span>') + '</td><td>' + (t.hasKey && t.url ? '<span class="pc ok">CONNECTED</span>' : t.url ? '<span class="pc old">LINK ONLY</span>' : '<span class="pc miss">NO LINK</span>') + '</td><td><button class="btn gh" data-up="' + esc(t.id) + '">↑</button><button class="btn gh" data-dn="' + esc(t.id) + '">↓</button></td><td><button class="btn" data-ed="' + esc(t.id) + '">⚙ Open</button></td></tr>').join('') + '</tbody></table></div><p class="note">Number = position in the stream (1, 2, 3 …). Type a number and press Enter to move. Projects scroll up / down with the mouse wheel.</p>');
  $('#tmAdd', m).onclick = () => { m.remove(); const o = modal('<h3>➕ ADD PROJECT<button class="btn gh x" data-x>✕</button></h3><div id="nB"></div>'); linkForm(null, $('#nB', o)); };
  const mv = async (id, to) => { await api('moveTool', { id, to }); await poll(); m.remove(); toolsModal(); };
  m.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const T = (id) => tOf(id).no; if (b.dataset.up) busy(b, () => mv(b.dataset.up, Math.max(1, T(b.dataset.up) - 1))); if (b.dataset.dn) busy(b, () => mv(b.dataset.dn, Math.min(S.tools.length, T(b.dataset.dn) + 1))); if (b.dataset.ed) { m.remove(); openCP(b.dataset.ed, tOf(b.dataset.ed).hasKey ? 'users' : 'link'); } });
  m.addEventListener('keydown', e => { const i = e.target.closest('[data-mv]'); if (i && e.key === 'Enter') { const to = Math.max(1, Math.min(S.tools.length, parseInt(i.value, 10) || 1)); busy(null, () => mv(i.dataset.mv, to)); } });
}
/* ----- lane ⬇ : log download (daily / monthly / range) ----- */
function logDl(id) {
  const t = tOf(id); const m1 = S.today.slice(0, 8) + '01';
  const m = modal('<h3><span style="color:' + esc(t.color) + '">' + pad(t.no) + '</span> ' + esc(t.name) + ' · ⬇ LOG EXCEL<button class="btn gh x" data-x>✕</button></h3><div class="bar"><button class="btn g" data-r="d">📅 Today</button><button class="btn g" data-r="y">Yesterday</button><button class="btn g" data-r="m">🗓 This month</button><button class="btn" data-r="pm">Last month</button></div><div class="bar"><label class="mut">From <input class="inpt" type="date" id="lF" value="' + m1 + '"></label><label class="mut">To <input class="inpt" type="date" id="lT" value="' + S.today + '"></label><button class="btn o" data-r="c">⬇ Range</button></div><p class="note">All live events of this project: login, save, edit, delete, wrong password, backup… (kept ' + (S.opt.evDays || 30) + ' days, change in ⚙ HUB SETTINGS).</p>', 'sm');
  m.addEventListener('click', e => {
    const b = e.target.closest('[data-r]'); if (!b) return; let f = S.today, to = S.today; const r = b.dataset.r;
    if (r === 'y') f = to = addDays(S.today, -1); if (r === 'm') f = m1; if (r === 'pm') { to = addDays(m1, -1); f = to.slice(0, 8) + '01'; } if (r === 'c') { f = $('#lF', m).value; to = $('#lT', m).value; }
    busy(b, async () => { const ev = await api('events', { from: f, to, tool: id }); if (!ev.length) return toast('No events in this range', true); download(xlsx([{ name: 'Log', rows: [['Date', 'Time', 'Event', 'User', 'Rows', 'Detail', 'PC']].concat(ev.map(e => [dIST(e.at), tIST(e.at), e.act, e.who, e.rows || '', e.res, e.pc])) }]), t.name.replace(/[^A-Za-z0-9]+/g, '_') + '_Log_' + f + (to !== f ? '_to_' + to : '') + '.xlsx'); toast(ev.length + ' events downloaded'); });
  });
}
/* ----- resources: storage / compute per project ----- */
async function loadRes() {
  try { S.rt = await api('resTools'); } catch (e) { S.rt = S.rt || []; }
  await Promise.all(live().map(async t => { try { const v = await call(t.id, 'server'); let b = v.cfgBytes || 0, d = 0, pend = 0; for (const s in (v.idx || {})) for (const k in v.idx[s]) { const x = v.idx[s][k]; if (!x) continue; b += x.bytes || 0; d++; const bk = (v.bk || {})[s + ':' + k]; if (!bk || bk < x.at) pend++; } S.srv[t.id] = { b, d, pend, keep: v.keepDays }; } catch (e) { S.srv[t.id] = { err: e.message }; } }));
  if (S.opt.hasNeon) { try { S.neon = await api('neon'); } catch (e) { S.neon = { err: e.message }; } } else S.neon = null;
  paintRes(); paintTop();
}
const kb = (b) => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : b >= 1024 ? (b / 1024).toFixed(1) + ' KB' : (b || 0) + ' B';
function neonFor(t) { /* TOOLS ke saath Neon project: pehle aapka chuna hua, warna naam se andaza */
  const N = S.neon; if (!N || N.err) return null; const map = S.opt.nmap || {}; const m = map[t.id]; if (m) return N.projects.find(x => x.id === m) || null;
  if (!t.url && !t.hasKey) return null; /* link hi nahi to andaza nahi */
  const w = String(t.name + ' ' + (t.url || '')).toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter(x => x.length > 2 && !['tool', 'tools', 'audit', 'report', 'sheet', 'https', 'vercel', 'app'].includes(x));
  const taken = new Set(Object.values(map)); let best = null, sc = 0; N.projects.forEach(x => { if (taken.has(x.id)) return; const n = x.name.toLowerCase(); const c = w.filter(y => n.includes(y)).length; if (c > sc) { sc = c; best = x; } }); return sc ? best : null;
}
function paintRes() {
  const box = $('#res'); if (!box) return; const GB = 1073741824; S.rt = S.rt || []; S.srv = S.srv || {};
  const fp = $('#rfP'); if (fp) { const html = '<option value="">ALL PROJECTS (' + S.tools.length + ')</option>' + S.tools.map(t => '<option value="' + esc(t.id) + '">' + pad(t.no) + ' · ' + esc(t.name) + '</option>').join(''); if (fp._h !== html) { fp.innerHTML = html; fp._h = html; } fp.value = S.rf || (S.sel !== 'ALL' ? S.sel : ''); if (!fp._on) { fp._on = 1; fp.onchange = () => { S.rf = fp.value; paintRes(); }; $('#rfS').onchange = (e) => { S.rs = e.target.value; paintRes(); }; $('#rfR').onclick = (e) => busy(e.target, loadRes); } $('#rfS').value = S.rs || 'b'; }
  const hub = S.db.bytes || 0, N = S.neon, rt = {}; S.rt.forEach(x => { rt[x.tool] = x; });
  const neonUsed = N && !N.err ? N.projects.reduce((a, x) => a + x.storage, 0) : 0;
  let h = '<div class="rsum"><div><span>PROJECTS</span><b>' + S.tools.length + '</b></div><div><span>CONNECTED</span><b class="g">' + live().length + '</b></div><div><span>EVENTS TODAY</span><b>' + fmt(S.rt.reduce((a, x) => a + x.today, 0)) + '</b></div><div><span>HUB DB</span><b>' + kb(hub) + ' / 1 GB</b></div><div><span>EVENTS STORED</span><b>' + fmt(S.db.events || 0) + '</b></div><div><span>TOOL SERVERS (DATA)</span><b>' + kb(Object.values(S.srv).reduce((a, x) => a + (x && x.b || 0), 0)) + '</b></div>' +
    (N && !N.err ? '<div><span>NEON · ALL PROJECTS</span><b>' + kb(neonUsed) + ' / 20 GB · ' + N.projects.length + '/100</b></div>' : '') + '</div>';
  if (!N) h += '<p class="note">Neon storage + compute per project: add your <b>Neon API key</b> in ⚙ HUB SETTINGS. Hub + tool-server numbers below work without it.</p>';
  else if (N.err) h += '<p class="rd">' + esc(N.err) + '</p><p class="note">The Neon API key is wrong or expired. Make a new one: Neon console → your name (top right) → <b>Account settings → API keys → Create</b>, copy it, paste in ⚙ HUB SETTINGS → NEON API KEY, leave Org ID empty, Save.</p>';
  const col = (p) => p > 85 ? K('#ff4d6a') : p > 60 ? K('#ffd24a') : K('#3dff8a'); const bar = (p) => '<u><s style="width:' + Math.max(1, Math.min(100, p)) + '%;background:' + col(p) + '"></s></u>';
  const last = (k) => { const a = S.lat[k] || []; return a.length ? a[a.length - 1][1] : null; };
  let L = S.tools.filter(t => !S.rf || t.id === S.rf).map(t => { const x = rt[t.id] || { n: 0, b: 0, today: 0, rows: 0 }, v = S.srv[t.id], np = neonFor(t); return { t, x, v, np, sb: np ? np.storage : (v && v.b) || 0 }; });
  const so = S.rs || 'b'; L.sort((a, b) => so === 'n' ? b.x.n - a.x.n : so === 'no' ? a.t.no - b.t.no : so === 'last' ? String(b.x.last || '').localeCompare(String(a.x.last || '')) : (b.sb + b.x.b) - (a.sb + a.x.b));
  const nOpts = (t, np) => N && !N.err ? '<select class="inpt rnp" data-np="' + esc(t.id) + '" title="Which Neon project belongs to this tool"><option value="">Neon project: ' + (np && !(S.opt.nmap || {})[t.id] ? 'auto · ' + esc(np.name) : 'choose') + '</option>' + N.projects.map(x => '<option value="' + esc(x.id) + '"' + ((S.opt.nmap || {})[t.id] === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>' : '';
  h += '<div class="res">' + L.map(({ t, x, v, np }) => {
    const st = t.hasKey ? '<span class="pc ok">CONNECTED</span>' : t.url ? '<span class="pc old">LINK ONLY</span>' : '<span class="pc miss">NO LINK</span>'; const ms = last(t.id);
    let r = '<div class="rc"><b style="color:' + esc(K(t.color)) + '">' + pad(t.no) + ' · ' + esc(t.name) + ' <small class="mut">' + esc(t.ver || '') + '</small></b><div class="rl"><span>STATUS</span><span>' + st + (ms != null ? ' · ' + ms + ' ms' : '') + '</span></div>' +
      '<div class="rl"><span>HUB EVENTS</span><span>' + fmt(x.n) + ' · ' + kb(x.b) + '</span></div><div class="rl"><span>EVENTS TODAY</span><span>' + fmt(x.today) + '</span></div><div class="rl"><span>ROWS SAVED · ALL</span><span>' + fmt(x.rows) + '</span></div><div class="rl"><span>LAST ACTIVITY</span><span>' + (x.last ? nice(dIST(x.last)) + ' ' + tIST(x.last).slice(0, 5) : '—') + '</span></div>';
    if (v && !v.err) r += '<div class="rl"><span>TOOL DATA</span><span>' + kb(v.b) + ' · ' + v.d + ' dates</span></div><div class="rl"><span>BACKUP PENDING</span><span>' + (v.pend ? '<b class="y">' + v.pend + '</b>' : '0') + ' · keep till 2050</span></div>';
    else if (t.hasKey) r += '<div class="rl"><span>TOOL DATA</span><span class="mut">not reported</span></div>';
    if (np) { const sp = np.storage / GB * 100, cu = np.cpu ? np.cpu / 3600 : np.active / 3600 * 0.25; r += '<div class="rl"><span>NEON STORAGE · ' + esc(np.name) + '</span><span>' + kb(np.storage) + ' · ' + sp.toFixed(1) + '%</span></div>' + bar(sp) + '<div class="rl"><span>COMPUTE (≈CU-H) · ACTIVE</span><span>' + cu.toFixed(1) + ' / 100 · ' + (np.active / 3600).toFixed(1) + ' h</span></div>' + bar(cu) + '<div class="rl"><span>NETWORK TRANSFER</span><span>' + kb(np.egress) + ' / 5 GB</span></div>' + bar((np.egress || 0) / 5e7) + '<div class="rl"><span>DATA RESET (manual)</span><span title="Neon compute quota reset: ' + (np.reset ? nice(dIST(np.reset)) : '—') + '">31-Dec-2050</span></div>'; }
    return r + nOpts(t, np) + '</div>'; }).join('') + '</div>';
  if (N && !N.err) { const used = new Set(S.tools.map(neonFor).filter(Boolean).map(x => x.id)); const free = N.projects.filter(x => !used.has(x.id)); if (free.length && !S.rf) h += '<p class="note">Neon projects not linked to a tool: ' + free.map(x => '<b>' + esc(x.name) + '</b> ' + kb(x.storage)).join(' · ') + '</p>'; }
  box.innerHTML = h; $('#resT').textContent = (N && !N.err ? 'NEON LIVE · ' : '') + 'UPDATED ' + tIST(new Date().toISOString()).slice(0, 5) + ' · EVERY 5 MIN';
  box.onchange = (e) => { const s = e.target.closest('[data-np]'); if (!s) return; const o = {}; o[s.dataset.np] = s.value; busy(null, async () => { S.opt = await api('setOpt', { opt: { nmap: o } }); toast('Neon project linked'); paintRes(); }); };
}
/* ----- hub settings ----- */
function hubSettings() {
  const O = S.opt; const ed = [7, 15, 30, 60, 90, 180, 365];
  const m = modal('<h3>⚙ CONTROL ROOM SETTINGS<button class="btn gh x" data-x>✕</button></h3><div class="cols2"><div class="card"><h5>LIVE & STORAGE</h5><div class="mg"><label>KEEP LIVE EVENTS (DAYS)<select class="inpt" id="hE">' + ed.map(d => '<option' + (d === +O.evDays ? ' selected' : '') + '>' + d + '</option>').join('') + '</select></label><label>DAILY CUT-OFF TIME<input class="inpt" type="time" id="hC" value="' + esc(O.cut || '18:00') + '"></label><label>PROJECT ORDER (LINES)<select class="inpt" id="hO">' + [['manual', 'Manual · as in TOOLS & LINKS'], ['vdesc', 'By version · highest first'], ['vasc', 'By version · lowest first'], ['name', 'By name · A→Z'], ['active', 'Most active today first']].map(o => '<option value="' + o[0] + '"' + ((O.order || 'manual') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label><label>DESIGN<select class="inpt" id="hD"><option value="classic"' + (S.design !== 'field' ? ' selected' : '') + '>CLASSIC (torus)</option><option value="field"' + (S.design === 'field' ? ' selected' : '') + '>FIELD (poster)</option></select></label><label>FONT SIZE<select class="inpt" id="hZ">' + [[.85, 'Small'], [1, 'Normal'], [1.1, 'Big'], [1.2, 'Bigger'], [1.35, 'Biggest']].map(z => '<option value="' + z[0] + '"' + (Math.abs(z[0] - S.zoom) < .01 ? ' selected' : '') + '>' + z[1] + ' (' + Math.round(z[0] * 100) + '%)</option>').join('') + '</select></label><label>THEME<select class="inpt" id="hT"><option value="dark"' + (!S.lt ? ' selected' : '') + '>DARK</option><option value="white"' + (S.lt ? ' selected' : '') + '>WHITE</option></select></label><label>STREAM SPEED<select class="inpt" id="hS">' + ['slow', 'normal', 'fast'].map(s => '<option' + (s === (O.speed || 'normal') ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label></div><div class="meter"><i style="width:' + Math.max(1, (S.db.bytes || 0) / 10737418.24).toFixed(1) + '%"></i></div><p class="note">' + ((S.db.bytes || 0) / 1048576).toFixed(1) + ' MB of 1 GB used · ' + fmt(S.db.events || 0) + ' events stored</p><h5 style="margin-top:14px">NEON USAGE (OPTIONAL)</h5><div class="mg"><label>NEON API KEY<input class="inpt" type="password" id="hNK" placeholder="' + (O.hasNeon ? '•••••• saved (empty = keep)' : 'napi_…') + '">' + (O.hasNeon ? '<label class="xlck" style="margin-top:4px"><input type="checkbox" id="hNKx"> 🗑 Remove saved Neon key (red error goes away)</label>' : '') + '</label><label>ORG ID (if asked)<input class="inpt" id="hNO" value="' + esc(O.neonOrg || '') + '" placeholder="org-…"></label></div><div class="bar"><button class="btn g" id="hSave">💾 Save</button></div></div>' +
    '<div class="card"><h5>EVENTS EXCEL (ALL PROJECTS)</h5><div class="bar"><label class="mut">From <input class="inpt" type="date" id="hF" value="' + addDays(S.today, -6) + '"></label><label class="mut">To <input class="inpt" type="date" id="hT" value="' + S.today + '"></label><button class="btn" id="hX">⬇ Excel</button></div><h5 style="margin-top:16px">CHANGE CONTROL ROOM PASSWORD</h5><div class="mg"><label>CURRENT<input class="inpt" type="password" id="pO"></label><label>NEW<input class="inpt" type="password" id="pN"></label></div><div class="merr" id="pE"></div><div class="bar"><button class="btn o" id="pS">🔐 Change password</button></div></div></div>');
  $('#hSave', m).onclick = (e) => busy(e.target, async () => { const nk = $('#hNKx', m) && $('#hNKx', m).checked ? '' : $('#hNK', m).value.trim() || '__keep__'; S.opt = await api('setOpt', { opt: { evDays: +$('#hE', m).value, cut: $('#hC', m).value, speed: $('#hS', m).value, neonKey: nk, neonOrg: $('#hNO', m).value, order: $('#hO', m).value } }); await poll(); ss('cr_theme', $('#hT', m).value); const nz = $('#hZ', m).value; if (+nz !== S.zoom) { ss('cr_zoom', nz); return location.reload(); } const nd = $('#hD', m).value; if (nd !== S.design) { ss('cr_design', nd); return location.reload(); } if (($('#hT', m).value === 'white') !== S.lt) return location.reload(); paintAll(); loadRes(); toast('Saved'); m.remove(); });
  $('#hX', m).onclick = (e) => busy(e.target, async () => { const ev = await api('events', { from: $('#hF', m).value, to: $('#hT', m).value }); download(xlsx([{ name: 'Events', rows: [['Date', 'Time', 'Project', 'Event', 'User', 'Rows', 'Detail', 'PC']].concat(ev.map(e => [dIST(e.at), tIST(e.at), tOf(e.tool).name, e.act, e.who, e.rows || '', e.res, e.pc])) }]), 'Control_Room_Events_' + $('#hF', m).value + '_to_' + $('#hT', m).value + '.xlsx'); });
  $('#pS', m).onclick = (e) => busy(e.target, async () => { try { await api('changePw', { old: $('#pO', m).value, nw: $('#pN', m).value }); toast('Password changed'); m.remove(); } catch (er) { $('#pE', m).textContent = er.message; } });
}


/* ================= NOTES (permanent, server pe) ================= */
async function notesModal(openId) {
  let N = []; try { N = await api('notes'); } catch (e) { return toast(e.message, true); }
  const projOpts = (v) => '<option value="">GENERAL</option>' + S.tools.map(t => '<option value="' + esc(t.id) + '"' + (t.id === v ? ' selected' : '') + '>' + pad(t.no) + ' · ' + esc(t.name) + '</option>').join('');
  const m = modal('<h3>📝 NOTES · PERMANENT · SAVED ON SERVER<button class="btn g" id="nNew">➕ New note</button><button class="btn gh x" data-x>✕ Close</button></h3>' +
    '<div class="nt"><div class="nt-l"><input class="inpt" id="nQ" placeholder="🔍 Search notes"><select class="inpt" id="nF"><option value="*">ALL PROJECTS</option>' + projOpts('') + '</select><div class="nt-list" id="nL"></div></div>' +
    '<div class="nt-r"><div class="nt-top"><input class="inpt" id="nT" placeholder="Title"><select class="inpt" id="nP">' + projOpts('') + '</select><label class="mut"><input type="checkbox" id="nPin"> 📌 Pin</label></div>' +
    '<div class="nt-tb">' + [['h1', 'H1'], ['h2', 'H2'], ['h3', 'H3'], ['p', '¶'], ['bold', '<b>B</b>'], ['italic', '<i>I</i>'], ['underline', '<u>U</u>'], ['strikeThrough', '<s>S</s>'], ['ul', '• List'], ['ol', '1. List'], ['chk', '☐ Task'], ['hl', '🖍 Mark'], ['red', '<span style="color:#ff4d6a">A</span>'], ['grn', '<span style="color:#3dff8a">A</span>'], ['hr', '— Line'], ['date', '📅 Date'], ['clear', '⌫ Clear']].map(b => '<button class="btn gh" data-nb="' + b[0] + '">' + b[1] + '</button>').join('') + '</div>' +
    '<div class="nt-ed" id="nE" contenteditable="true" spellcheck="true"></div><div class="bar"><button class="btn g" id="nS">💾 Save</button><button class="btn" id="nX">⬇ Download</button><button class="btn r" id="nD">🗑 Delete</button><span class="mut" id="nM"></span></div></div></div>');
  let cur = null, dirty = false, tmr = null;
  const list = () => { const q = $('#nQ', m).value.toLowerCase(), f = $('#nF', m).value; const L = N.filter(n => (f === '*' || n.project === f) && (!q || (n.title + ' ' + n.html.replace(/<[^>]+>/g, ' ')).toLowerCase().includes(q))).sort((a, b) => (b.pin - a.pin) || (a.updated < b.updated ? 1 : -1));
    $('#nL', m).innerHTML = L.map(n => '<div class="nt-it' + (cur && cur.id === n.id ? ' on' : '') + '" data-nid="' + esc(n.id) + '"><b>' + (n.pin ? '📌 ' : '') + esc(n.title) + '</b><small>' + esc(n.project ? tOf(n.project).name : 'GENERAL') + ' · ' + esc(dIST(n.updated)) + ' ' + esc(tIST(n.updated).slice(0, 5)) + '</small></div>').join('') || '<div class="empty">No notes yet. Click ➕ New note.</div>'; };
  const show = (n) => { cur = n; $('#nT', m).value = n ? n.title : ''; $('#nP', m).innerHTML = projOpts(n ? n.project : (S.sel !== 'ALL' ? S.sel : '')); $('#nPin', m).checked = !!(n && n.pin); $('#nE', m).innerHTML = n ? n.html : ''; dirty = false; $('#nM', m).textContent = n ? 'Saved ' + tIST(n.updated) : 'New note'; list(); };
  const save = async (quiet) => { const html = $('#nE', m).innerHTML; const title = $('#nT', m).value.trim() || ($('#nE', m).innerText.trim().split('\n')[0] || 'Untitled').slice(0, 80); if (!cur && !html.trim() && !$('#nT', m).value.trim()) return;
    const r = await api('saveNote', { note: { id: cur ? cur.id : null, title, project: $('#nP', m).value, html, pin: $('#nPin', m).checked } });
    const n = { id: r.id, title, project: $('#nP', m).value, html, pin: $('#nPin', m).checked, updated: r.updated }; const i = N.findIndex(x => x.id === r.id); if (i >= 0) N[i] = Object.assign(N[i], n); else N.unshift(n); cur = N.find(x => x.id === r.id); dirty = false; $('#nM', m).textContent = '✓ Saved ' + tIST(r.updated); list(); if (!quiet) toast('Note saved'); };
  const changed = () => { dirty = true; $('#nM', m).textContent = '… typing'; clearTimeout(tmr); tmr = setTimeout(() => save(true).catch(e => { $('#nM', m).textContent = e.message; }), 1500); };
  $('#nE', m).addEventListener('input', changed); $('#nT', m).addEventListener('input', changed); $('#nP', m).addEventListener('change', changed); $('#nPin', m).addEventListener('change', changed);
  m.addEventListener('click', (e) => { if ((e.target === m || e.target.closest('[data-x]')) && dirty) save(true).catch(() => {}); });
  $('#nQ', m).oninput = list; $('#nF', m).onchange = list;
  $('#nNew', m).onclick = async () => { if (dirty) await save(true).catch(() => {}); show(null); $('#nT', m).focus(); };
  $('#nS', m).onclick = (e) => busy(e.target, () => save(false));
  $('#nD', m).onclick = async () => { if (!cur) return show(null); if (!(await ask('Delete note?', cur.title + ' will be deleted permanently.', 'Delete', true))) return; await api('delNote', { id: cur.id }); N = N.filter(x => x.id !== cur.id); toast('Note deleted'); show(N[0] || null); };
  $('#nX', m).onclick = () => { const t = $('#nT', m).value || 'Note'; download(new Blob(['<!doctype html><meta charset="utf-8"><title>' + esc(t) + '</title><h1>' + esc(t) + '</h1>' + $('#nE', m).innerHTML], { type: 'text/html' }), t.replace(/[^A-Za-z0-9]+/g, '_') + '.html'); };
  m.addEventListener('click', async (e) => {
    const it = e.target.closest('[data-nid]'); if (it) { if (dirty) await save(true).catch(() => {}); return show(N.find(n => n.id === it.dataset.nid)); }
    const b = e.target.closest('[data-nb]'); if (!b) return; e.preventDefault(); $('#nE', m).focus(); const k = b.dataset.nb;
    if (['h1', 'h2', 'h3', 'p'].includes(k)) document.execCommand('formatBlock', false, k);
    else if (k === 'ul') document.execCommand('insertUnorderedList'); else if (k === 'ol') document.execCommand('insertOrderedList');
    else if (k === 'chk') document.execCommand('insertHTML', false, '<div>☐&nbsp;</div>');
    else if (k === 'hl') document.execCommand('hiliteColor', false, S.lt ? '#fff2a8' : '#5a4a00');
    else if (k === 'red') document.execCommand('foreColor', false, '#ff4d6a'); else if (k === 'grn') document.execCommand('foreColor', false, '#13a557');
    else if (k === 'hr') document.execCommand('insertHorizontalRule'); else if (k === 'date') document.execCommand('insertText', false, nice(S.today) + ' ' + tIST(Date.now()).slice(0, 5) + ' — ');
    else if (k === 'clear') { document.execCommand('removeFormat'); document.execCommand('formatBlock', false, 'p'); }
    else document.execCommand(k); changed();
  });
  $('#nE', m).addEventListener('click', (e) => { const el = e.target; if (el && /^[☐☑]/.test(el.textContent || '') && e.offsetX < 22) { el.innerHTML = el.innerHTML.replace(/^☐/, '§').replace(/^☑/, '☐').replace(/^§/, '☑'); changed(); } });
  const f = S.sel !== 'ALL' ? N.filter(n => n.project === S.sel) : N; show((openId && N.find(n => n.id === openId)) || f[0] || null); if (S.sel !== 'ALL') { $('#nF', m).value = S.sel; list(); }
}

/* ================= Excel writer / reader ================= */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (u8) => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const te = new TextEncoder(); const parts = [], cen = []; let off = 0;
  for (const [name, str] of files) {
    const nb = te.encode(name), data = te.encode(str), c = crc(data);
    const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint32(14, c, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(lh.buffer), nb, data);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint32(16, c, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nb.length, true); ch.setUint32(42, off, true);
    cen.push(new Uint8Array(ch.buffer), nb); off += 30 + nb.length + data.length;
  }
  const cs = cen.reduce((a, x) => a + x.length, 0); const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const xe = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const coln = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
function xlsx(sheets) {
  const used = {}; const names = sheets.map(s => { let n = String(s.name).replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31) || 'Sheet', k = n, i = 2; while (used[k.toLowerCase()]) k = n.slice(0, 28) + ' ' + i++; used[k.toLowerCase()] = 1; return k; });
  const f = [];
  f.push(['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>']);
  f.push(['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>']);
  f.push(['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + names.map((n, i) => '<sheet name="' + xe(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>']);
  f.push(['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>']);
  f.push(['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="10"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1D3A7A"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"><color rgb="FFBFCFEA"/></left><right style="thin"><color rgb="FFBFCFEA"/></right><top style="thin"><color rgb="FFBFCFEA"/></top><bottom style="thin"><color rgb="FFBFCFEA"/></bottom></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']);
  sheets.forEach((s, i) => {
    const cols = (s.rows[0] || []).map((_, j) => { const w = Math.min(50, Math.max(10, ...s.rows.slice(0, 200).map(r => String(r[j] == null ? '' : r[j]).length + 2))); return '<col min="' + (j + 1) + '" max="' + (j + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('');
    const body = s.rows.map((r, ri) => '<row r="' + (ri + 1) + '">' + r.map((v, ci) => v == null || v === '' ? '' : '<c r="' + coln(ci) + (ri + 1) + '" s="' + (ri ? 2 : 1) + '" t="inlineStr"><is><t xml:space="preserve">' + xe(v) + '</t></is></c>').join('') + '</row>').join('');
    f.push(['xl/worksheets/sheet' + (i + 1) + '.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' + (cols ? '<cols>' + cols + '</cols>' : '') + '<sheetData>' + body + '</sheetData></worksheet>']);
  });
  return zip(f);
}
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
/* same layout as the old DBM backup files (so old + new files restore the same way) */
function bookFor(sname, r) {
  const h = r.heads; const nm = (m) => { const u = r.expected.find(x => x.msid === m); return u ? u.name : m; };
  const data = [h.map(x => x.n).concat(['Saved by (MSID)', 'Saved at', 'Last edit by'])]; const st = [['Date', 'User', 'MSID', 'Status', 'Rows']];
  r.days.forEach(day => {
    Object.keys(day.ent).sort((a, b) => nm(a).localeCompare(nm(b))).forEach(m => { const e = day.ent[m]; const ed = e.ed && e.ed.length ? e.ed[e.ed.length - 1].by : ''; e.rows.forEach(row => data.push(h.map(x => row[x.id] || '').concat([m, new Date(e.at).toLocaleString(), ed]))); });
    r.expected.forEach(u => { const e = day.ent[u.msid], lv = day.leave[u.msid]; st.push([nice(day.d), u.name, u.msid, e && e.rows.length ? 'Saved' : lv ? lv.type : 'Missing', e ? String(e.rows.length) : '0']); });
  });
  return [{ name: sname, rows: data }, { name: sname + ' Status', rows: st }];
}
async function unzip(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf); let e = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('This does not look like an Excel (.xlsx) file');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {}; const td = new TextDecoder();
  for (let k = 0; k < n; k++) {
    const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = td.decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    const ds = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true); const raw = u8.subarray(ds, ds + csz);
    out[name] = async () => { if (meth === 0) return td.decode(raw); const s = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return await new Response(s).text(); };
  }
  return out;
}
async function readXlsx(file) {
  const z = await unzip(await file.arrayBuffer()); const P = new DOMParser(); const X = (t) => P.parseFromString(t, 'application/xml');
  const sst = z['xl/sharedStrings.xml'] ? [...X(await z['xl/sharedStrings.xml']()).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  const wb = X(await z['xl/workbook.xml']()), rel = X(await z['xl/_rels/workbook.xml.rels']()); const rmap = {};
  [...rel.getElementsByTagName('Relationship')].forEach(r => { rmap[r.getAttribute('Id')] = r.getAttribute('Target'); });
  const sheets = [];
  for (const sh of wb.getElementsByTagName('sheet')) {
    const rid = sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'); let t = rmap[rid] || ''; t = t.replace(/^\//, ''); if (!t.startsWith('xl/')) t = 'xl/' + t;
    if (!z[t]) continue; const doc = X(await z[t]()); const rows = [];
    for (const r of doc.getElementsByTagName('row')) { const arr = []; for (const c of r.getElementsByTagName('c')) { const ref = c.getAttribute('r') || ''; const col = ref.replace(/\d+/g, '').split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1; const ty = c.getAttribute('t'); let v = ''; if (ty === 'inlineStr') v = [...c.getElementsByTagName('t')].map(x => x.textContent).join(''); else { const ve = c.getElementsByTagName('v')[0]; v = ve ? ve.textContent : ''; if (ty === 's') v = sst[+v] || ''; } arr[col < 0 ? arr.length : col] = v; } rows.push(Array.from(arr, x => x == null ? '' : x)); }
    sheets.push({ name: sh.getAttribute('name'), rows });
  }
  return sheets;
}
function toIso(v, fallback) {
  v = String(v || '').trim(); let m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (m) return m[3] + '-' + pad(m[1]) + '-' + pad(m[2]);
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  if (/^\d{5}(\.\d+)?$/.test(v)) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+v) * 86400000); return d.toISOString().slice(0, 10); }
  return fallback;
}
async function restoreFiles(id, files) {
  const info = S.info[id] = await call(id, 'info'); const msg = (t) => { const e = $('#rsMsg'); if (e) e.textContent = t; }; let done = 0, skipped = 0;
  for (const f of files) {
    msg('Reading: ' + f.name); const sheets = await readXlsx(f); const fd = (f.name.match(/\d{4}-\d{2}-\d{2}/) || [])[0];
    for (const sh of sheets) {
      const s = Object.keys(info.sheets).find(k => info.sheets[k].toLowerCase() === sh.name.trim().toLowerCase()); if (!s || !sh.rows.length) continue;
      const hd = sh.rows[0].map(x => String(x).trim().toLowerCase()); const H = info.heads[s]; const ci = H.map(h => hd.indexOf(h.n.trim().toLowerCase())); const mi = hd.indexOf('saved by (msid)'); const di = H.findIndex(h => h.a === 'date');
      if (mi < 0) { skipped++; continue; }
      const by = {};
      sh.rows.slice(1).forEach(r => { const m = String(r[mi] || '').trim().toLowerCase(); if (!m) return; const d = toIso(di >= 0 && ci[di] >= 0 ? r[ci[di]] : '', fd); if (!d) return; const o = {}; H.forEach((h, k) => { o[h.id] = ci[k] >= 0 ? String(r[ci[k]] == null ? '' : r[ci[k]]) : ''; }); ((by[d] = by[d] || {})[m] = by[d][m] || []).push(o); });
      for (const d in by) { const r = await call(id, 'restore', { s, d, ent: by[d] }); done += r.rows; msg(info.sheets[s] + ' · ' + nice(d) + ' restored (' + r.rows + ' rows)'); }
    }
  }
  toast(done + ' rows restored' + (skipped ? ' · ' + skipped + ' sheet(s) skipped (no MSID column)' : ''), !done);
}

/* ================= backup to your PC / OneDrive ================= */
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('cr-bk', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbGet(k) { try { const db = await idb(); return await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch (e) { return null; } }
async function idbSet(k, v) { const db = await idb(); return new Promise(res => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = res; }); }
async function bkConnect() {
  if (!window.showDirectoryPicker) { toast('Open Control Room in Edge or Chrome on your PC for the backup folder', true); return false; }
  try { const h = await window.showDirectoryPicker({ id: 'cr-bk', mode: 'readwrite' }); await idbSet('root', h); toast('Backup folder connected: ' + h.name); return true; } catch (e) { return false; }
}
async function bkRoot(interactive) {
  let h = await idbGet('root');
  if (!h) { if (!interactive) return null; if (!(await bkConnect())) return null; h = await idbGet('root'); }
  let perm = await h.queryPermission({ mode: 'readwrite' });
  if (perm !== 'granted') { if (!interactive) return null; perm = await h.requestPermission({ mode: 'readwrite' }); if (perm !== 'granted') { toast('Folder permission was not given', true); return null; } }
  return h;
}
const pendingOf = (sv, sh) => { const out = []; for (const s of sh) for (const d in (sv.idx[s] || {})) { const ix = sv.idx[s][d], bk = sv.bk[s + ':' + d]; if (!bk || bk < ix.at) out.push([s, d]); } return out.sort((a, b) => a[1] < b[1] ? -1 : 1); };
async function backupTool(id, root) {
  const t = tOf(id); const info = S.info[id] || (S.info[id] = await call(id, 'info')); const sh = Object.keys(info.sheets);
  const sv = await call(id, 'server'); const pend = pendingOf(sv, sh); let n = 0;
  const dir = root.name === t.bk ? root : await root.getDirectoryHandle(t.bk || 'Backup', { create: true });
  for (const [s, d] of pend) {
    const r = await call(id, 'range', { s, from: d, to: d });
    const sd = await dir.getDirectoryHandle(s.toUpperCase() + '_Sheet', { create: true }); const md = await sd.getDirectoryHandle(d.slice(0, 7), { create: true });
    const fh = await md.getFileHandle(s.toUpperCase() + '_' + d + '.xlsx', { create: true }); const w = await fh.createWritable(); await w.write(xlsx(bookFor(info.sheets[s], r))); await w.close();
    await call(id, 'markBk', { s, d }); n++;
  }
  /* AUTO DELETE OFF: data sirf aap khud delete karoge */
  const del = 0;
  const lg = await logBackup(t, dir);
  S.bk[id] = 0; ss('cr_lastbk', S.today); return { n, del, lg };
}
/* LOGS: har project ke backup folder me apna LOGS folder → LOGS/YYYY-MM/<PROJECT>_Log_<date>.xlsx (ek din ek file).
   Pichhli backup ke baad wale din likhe jaate hain; aaj ki file har backup pe update hoti hai. */
async function logBackup(t, dir) {
  const K = 'cr_lbk_' + t.id, last = ss(K), first = addDays(S.today, -Math.max(1, /REPRICING/i.test((t.log || '') + ' ' + t.name) ? 5475 : (+S.opt.evDays || 30)) + 1);
  const from = last && last >= first ? last : first;
  const ev = await api('events', { from, to: S.today, tool: t.id }); const by = {};
  ev.forEach(e => { const d = dIST(e.at); (by[d] = by[d] || []).push(e); });
  const ld = await dir.getDirectoryHandle('LOGS', { create: true }); const nm = t.name.replace(/[^A-Za-z0-9]+/g, '_'); let n = 0;
  for (const d of Object.keys(by).sort()) {
    const rows = by[d].slice().sort((a, b) => a.id - b.id).map(e => [dIST(e.at), tIST(e.at), e.act, e.who, e.rows || '', e.res, e.pc]);
    const md = await ld.getDirectoryHandle(d.slice(0, 7), { create: true }); const fh = await md.getFileHandle(nm + '_Log_' + d + '.xlsx', { create: true });
    const w = await fh.createWritable(); await w.write(xlsx([{ name: 'Log', rows: [['Date', 'Time', 'Event', 'User', 'Rows', 'Detail', 'PC']].concat(rows) }])); await w.close(); n++;
  }
  ss(K, S.today); return n;
}
async function backupAll(interactive) {
  const root = await bkRoot(interactive); if (!root) return;
  let n = 0, del = 0, lg = 0; for (const t of live()) { if ((S.info[t.id] || {}).noBackup) continue; try { const r = await backupTool(t.id, root); n += r.n; del += r.del; lg += r.lg || 0; } catch (e) { toast(t.name + ': ' + e.message, true); } }
  paintHdr(); if (interactive || n) toast('Backup: ' + n + ' data file(s) · ' + lg + ' log file(s) saved' + (del ? ' · ' + del + ' old date(s) removed from server' : ''));
}
async function autoBackup() {
  for (const t of live()) { try { const info = S.info[t.id] || (S.info[t.id] = await call(t.id, 'info')); if (info.pkt) { pktAuto(t.id); continue; } if (info.noBackup) continue; const sv = await call(t.id, 'server'); S.bk[t.id] = pendingOf(sv, Object.keys(info.sheets)).length; } catch (e) {} }
  paintHdr(); try { await backupAll(false); } catch (e) {}
}

/* ================= clicks ================= */
document.addEventListener('click', (e) => {
  const b = e.target.closest('button,[data-cpo],[data-pick]'); if (!b) return;
  if (b.id === 'lGo') return doLogin();
  if (b.id === 'lEye') { const p = $('#lPw'); p.type = p.type === 'password' ? 'text' : 'password'; return; }
  if (b.dataset.cp) return hdrBtn(b.dataset.cp);
  if (b.dataset.cpo) return openCP(b.dataset.cpo, tOf(b.dataset.cpo).hasKey ? 'users' : 'link');
  if (b.dataset.pick) { S.sel = S.sel === b.dataset.pick ? 'ALL' : b.dataset.pick; ss('cr_sel', S.sel); S.sig = {}; return paintAll(); }
  if (b.dataset.lg) return logDl(b.dataset.lg);
  if (b.id === 'bTheme') { ss('cr_theme', S.lt ? 'dark' : 'white'); return location.reload(); }
  if (b.id === 'bDesign') { ss('cr_design', S.design === 'field' ? 'classic' : 'field'); return location.reload(); }
  if (b.id === 'fAnnStop') return busy(b, () => annSend('', false));
  if (b.id === 'bNotes') return notesModal();
  if (b.id === 'bTools') return toolsModal();
  if (b.id === 'bSet') return hubSettings();
  if (b.id === 'bRef') return busy(b, async () => { await poll(); await statsTools(); toast('Refreshed'); });
  if (b.id === 'bPause') { S.paused = !S.paused; document.body.classList.toggle('paused', S.paused); b.textContent = S.paused ? '▶ PLAY' : '⏸ PAUSE'; return; }
  if (b.id === 'bOut') return (async () => { try { await api('logout'); } catch (er) {} kick(''); })();
});
document.addEventListener('change', (e) => { if (e.target.id === 'psel') { S.sel = e.target.value; ss('cr_sel', S.sel); S.sig = {}; paintAll(); } });
$('#lForm').addEventListener('submit', (e) => { e.preventDefault(); doLogin(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const o = $$('.ovl').pop(); if (o) o.remove(); } });

/* ================= login background: green matrix rain + 3D tilt ================= */
function rain() {
  if (S.rainOn) return; S.rainOn = true; const c = $('#rain'), x = c.getContext('2d'); let cols = [], W, H; const F = 16; const ch = 'アイウエオカキクケコサシスセソ0123456789ABCDEFOPTUMΣΔ≡';
  const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; cols = new Array(Math.ceil(W / F)).fill(0).map(() => Math.random() * H / F); };
  size(); addEventListener('resize', size);
  const step = () => { if (!S.rainOn) return; x.fillStyle = 'rgba(2,6,10,.09)'; x.fillRect(0, 0, W, H); x.font = F + 'px monospace'; cols.forEach((y, i) => { x.fillStyle = Math.random() > .975 ? '#d8ffe6' : '#1fd65f'; x.fillText(ch[Math.floor(Math.random() * ch.length)], i * F, y * F); cols[i] = y * F > H && Math.random() > .975 ? 0 : y + 1; }); setTimeout(() => requestAnimationFrame(step), 45); };
  step();
}
const card = $('.lcard'); addEventListener('pointermove', e => { if ($('#login').hidden) return; const X = e.clientX / innerWidth - .5, Y = e.clientY / innerHeight - .5; card.style.transform = 'rotateX(' + (-Y * 10) + 'deg) rotateY(' + (X * 14) + 'deg)'; });

/* ================= 🎯 PROVIDER PICK QA (hosted in Control Room) =================
   Everything the tool's old Admin page did is here now: users + every access, one ID = one PC logins,
   processes + headings + QA rules, security, loudspeaker, saved dates, backup + restore (old backup files too). */
const PPT = [['users', '👥 USERS & ACCESS'], ['logins', '🔑 LOGINS · ONE ID = ONE PC'], ['procs', '🧩 PROCESSES & RULES'], ['sec', '🛡 SECURITY & LOUDSPEAKER'], ['data', '🗂 DATA & BACKUP']];
const PP = { sub: 'users', q: '', role: '', sel: new Set(), D: null, C: null, dirty: false, id: null };
const ppRole = (r) => (PP.D.roles.find(x => x[0] === r) || [0, 'Employee'])[1];
const ppR3 = ['mgr', 'sme', 'entry', 'employee'];
const ppClone = (o) => JSON.parse(JSON.stringify(o));
const ppColI = (L) => { L = String(L || '').toUpperCase().replace(/[^A-Z]/g, ''); let n = 0; for (const ch of L) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
const ppNorm = (s) => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, '');
const ppRoleFrom = (r) => { r = String(r || 'employee').toLowerCase().trim(); return r.startsWith('ent') || r.startsWith('data') ? 'entry' : r.startsWith('sme') ? 'sme' : r.startsWith('man') || r.startsWith('lead') || r.startsWith('mgr') ? 'mgr' : 'employee'; };
function ppDirty() { PP.dirty = true; const b = $('#ppSave'); if (b) b.hidden = false; }
function ppCss() {
  if ($('#ppCss')) return; const s = document.createElement('style'); s.id = 'ppCss';
  s.textContent = '.ppp{border:0;width:24px;height:20px;border-radius:5px;font-weight:800;font-size:12px;cursor:pointer;padding:0}.ppp.y{background:#0d3a22;color:#3dff8a}.ppp.n{background:#3a0d18;color:#ff4d6a}.ppp.i{background:transparent;border:1px dashed #2c5bd6;color:#3dff8a;opacity:.55}.ppp.i.x{color:#ff4d6a}' +
    '.ppc{border:1px solid #2c5bd6;background:transparent;border-radius:10px;font-size:11px;padding:1px 7px;margin:1px;cursor:pointer;color:#7086b6}.ppc.on{background:#0d3a22;color:#3dff8a;border-color:#1f9c55}.ppc.i{opacity:.6;border-style:dashed}' +
    '#ppU td,#ppU th{white-space:nowrap;text-align:center;padding:4px 6px}#ppU td input,#ppU td select{padding:3px 6px;font-size:12px}#ppU tr.sel td{background:rgba(255,210,74,.08)}' +
    '.ppsave{position:sticky;bottom:0;z-index:3;display:flex;gap:8px;align-items:center;justify-content:flex-end;padding:8px;background:var(--p);border-top:1px solid var(--y);margin-top:10px}' +
    '.ppstrip{position:relative;height:26px;overflow:hidden;border-radius:6px;background:linear-gradient(90deg,#3b2f9e,#5a3fc4 40%,#2f4ab8);color:#fff;font:600 12.5px/26px system-ui,sans-serif;margin-top:8px}.ppstrip.u{background:linear-gradient(90deg,#9e1f3a,#d23a4f 45%,#a2232f)}' +
    '.ppstrip span{position:absolute;left:0;top:0;white-space:nowrap;animation:ppLR linear infinite}@keyframes ppLR{from{transform:translateX(-100%)}to{transform:translateX(100vw)}}';
  document.head.appendChild(s);
}
async function cpPP(id, keep) {
  ppCss();
  if (!keep || !PP.D || PP.id !== id) { PP.D = await call(id, 'cfgGet'); PP.C = ppClone(PP.D.cfg); PP.dirty = false; PP.id = id; PP.sel = new Set(); }
  const C = PP.C, users = C.users.length;
  B().innerHTML = '<div class="bar">' + PPT.map(([k, l]) => '<button class="cb' + (PP.sub === k ? ' on' : '') + '" data-pps="' + k + '"' + (PP.sub === k ? ' style="border-color:var(--y);color:#1b1306;background:var(--y)"' : '') + '>' + l + '</button>').join('') +
    '<span class="mut" style="margin-left:auto">' + users + ' users · ' + C.procs.length + ' processes · ' + (C.login ? '<span class="g">login ON</span>' : '<span class="rd">login OFF</span>') + '</span></div><div id="ppB"></div>' +
    '<div class="ppsave" id="ppSave"' + (PP.dirty ? '' : ' hidden') + '><span class="y">● Unsaved changes</span><button class="btn gh" id="ppUndo">↺ Undo</button><button class="btn g" id="ppGo">💾 Save &amp; apply</button></div>';
  B().onclick = async (e) => {
    const b = e.target.closest('[data-pps]'); if (b) { PP.sub = b.dataset.pps; return cpPP(id, true); }
    if (e.target.id === 'ppUndo') { PP.C = ppClone(PP.D.cfg); PP.dirty = false; return cpPP(id, true); }
    if (e.target.id === 'ppGo') return busy(e.target, async () => { await call(id, 'cfgSet', { cfg: PP.C }); toast('Saved · users get it on their next refresh (within 1 minute)'); S.info[id] = null; await cpPP(id); });
  };
  B().onchange = null; B().oninput = null;
  await ({ users: ppUsers, logins: ppLogins, procs: ppProcs, sec: ppSec, data: ppData })[PP.sub](id);
}
const ppB = () => $('#ppB');

/* ----- 👥 users & access ----- */
function ppUsers(id) {
  const C = PP.C, F = PP.D.feat, cnt = (r) => C.users.filter(u => u.role === r).length;
  const grp = (g) => F.filter(f => f[3] === g);
  ppB().innerHTML = '<div class="card"><h5>📊 QUICK LOOK</h5><div class="bar">' + [['Users', C.users.length + 1], ['Managers', cnt('mgr')], ['SME', cnt('sme')], ['Data Entry', cnt('entry')], ['Employees', cnt('employee')], ['Linked PCs', PP.D.logins.length], ['Saved dates', PP.D.idx.reduce((a, x) => a + x.dates, 0)]].map(([a, b]) => '<span class="pc ok" style="padding:6px 12px">' + a + ' <b>' + b + '</b></span>').join('') + '</div></div>' +
    '<div class="card"><h5>🔐 ROLE DEFAULTS</h5><p class="note"><b>ON</b> = the feature exists for everyone. Role columns = default for every user of that role. Change one user at a time in the table below.</p><div class="tbox" style="max-height:420px"><table><thead><tr><th style="text-align:left">FEATURE</th><th>ON</th><th>ADMIN</th>' + ppR3.map(r => '<th>' + esc(ppRole(r).toUpperCase()) + '</th>').join('') + '</tr></thead><tbody>' +
    ['Actions', 'Screen'].map(g => '<tr><td colspan="7" class="y" style="text-align:left;font-weight:800">' + (g === 'Actions' ? 'BUTTONS & ACTIONS' : 'SCREEN PARTS') + '</td></tr>' + grp(g).map(([f, n, sh]) => '<tr><td style="text-align:left">' + esc(n) + ' <span class="mut">(' + esc(sh) + ')</span></td><td><input type="checkbox" data-fon="' + f + '"' + (C.fon[f] !== false ? ' checked' : '') + '></td><td class="g">✓</td>' + ppR3.map(r => '<td><input type="checkbox" data-pf="' + r + ':' + f + '"' + (C.perms[r][f] ? ' checked' : '') + '></td>').join('') + '</tr>').join('')).join('') +
    '<tr><td style="text-align:left"><b>Which claims they see</b></td><td></td><td>All</td>' + ppR3.map(r => '<td><select class="inpt" data-sc="' + r + '">' + [['all', 'Everyone'], ['own', 'Own claims']].map(([v, n]) => '<option value="' + v + '"' + (C.scope[r] === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></td>').join('') + '</tr></tbody></table></div>' +
    '<div class="bar"><button class="btn gh" id="ppPermR">↺ Reset access to defaults</button></div></div>' +
    '<div class="card"><h5>👥 EVERY USER, EVERY ACCESS <span class="mut" id="ppUc"></span></h5><p class="note">Click a box: <span class="ppp i">✓</span> role default → <span class="ppp y">✓</span> allow → <span class="ppp n">✗</span> block → back. ⭐ = custom access. “Own claims” matches the user\'s Name / Code / MSID with the process\'s user column. Login = MSID or Code (no password). The first sign-in links that PC.</p>' +
    '<div class="bar"><input class="inpt" id="ppQ" placeholder="🔍 MSID or name" value="' + esc(PP.q) + '" style="width:180px"><select class="inpt" id="ppRf"><option value="">All roles</option>' + ppR3.map(r => '<option value="' + r + '"' + (PP.role === r ? ' selected' : '') + '>' + esc(ppRole(r)) + '</option>').join('') + '</select><span class="pc old" id="ppSn">0 selected</span>' +
    '<select class="inpt" id="ppSr">' + ppR3.map(r => '<option value="' + r + '">' + esc(ppRole(r)) + '</option>').join('') + '</select><button class="btn" id="ppSrGo">Set role</button>' +
    '<select class="inpt" id="ppCf" style="max-width:180px"><option value="">Copy access from…</option>' + C.users.map((u, i) => '<option value="' + i + '">' + esc(u.pc + ' · ' + (u.name || '')) + '</option>').join('') + '</select><button class="btn" id="ppCfGo">Copy to selected</button>' +
    '<input class="inpt" type="date" id="ppTill"><button class="btn" id="ppTillGo">Set valid till</button><button class="btn gh" id="ppRc">Reset custom</button><button class="btn r" id="ppDs">Remove selected</button></div>' +
    '<div class="tbox" style="max-height:62vh" id="ppUw"></div>' +
    '<div class="bar" style="align-items:flex-end"><label class="mut" style="flex:1">ADD USERS · one per line: MSID, role, name, team, device name, code<textarea class="inpt" id="ppBulk" rows="3" style="width:100%" placeholder="RADHEY, entry, Radhey Kumar, TM-VINESH, LHTU05CG0000ABC, RK1"></textarea></label><button class="btn g" id="ppAdd">➕ Add</button></div>' +
    '<div class="bar"><label class="btn o">📥 Import user register (Excel)<input type="file" id="ppReg" accept=".xlsx" hidden></label><button class="btn" id="ppRegX">⬇ Download register</button><span class="mut">Columns: MSID, Code, Device name, Role, Name, Team, Valid till · same MSID = updated</span></div></div>';
  ppUserTable();
  const W = ppB();
  W.onchange = (e) => {
    const t = e.target, d = t.dataset;
    if (d.fon) { if (t.checked) delete C.fon[d.fon]; else C.fon[d.fon] = false; return ppDirty(); }
    if (d.pf) { const [r, f] = d.pf.split(':'); C.perms[r][f] = t.checked ? 1 : 0; ppDirty(); return ppUserTable(); }
    if (d.sc) { C.scope[d.sc] = t.value; ppDirty(); return ppUserTable(); }
    if (t.id === 'ppAll') { ppRows().forEach(({ u }) => t.checked ? PP.sel.add(u.pc) : PP.sel.delete(u.pc)); return ppUserTable(); }
    if (d.us != null) { t.checked ? PP.sel.add(d.us) : PP.sel.delete(d.us); t.closest('tr').classList.toggle('sel', t.checked); $('#ppSn').textContent = PP.sel.size + ' selected'; return; }
    if (d.ur != null) { C.users[+d.ur].role = t.value; ppDirty(); return ppUserTable(); }
    if (d.usc != null) { const u = C.users[+d.usc]; if (t.value) u.scope = t.value; else delete u.scope; ppDirty(); return ppUserTable(); }
    if (d.uu != null) { const u = C.users[+d.uu]; if (t.value) u.until = t.value; else delete u.until; return ppDirty(); }
    if (t.id === 'ppRf') { PP.role = t.value; return ppUserTable(); }
    if (t.id === 'ppReg') return ppImportReg(id, t);
  };
  W.oninput = (e) => {
    const t = e.target, d = t.dataset, v = t.value;
    if (t.id === 'ppQ') { PP.q = v; return ppUserTable(); }
    if (d.un != null) C.users[+d.un].name = v.trim(); else if (d.uc != null) C.users[+d.uc].code = v.trim(); else if (d.um != null) C.users[+d.um].mc = v.trim().toUpperCase(); else if (d.ut != null) C.users[+d.ut].team = v.trim(); else return;
    ppDirty();
  };
  W.onclick = (e) => {
    const t = e.target, sel = () => C.users.filter(u => PP.sel.has(u.pc));
    const pu = t.closest('[data-pu]'); if (pu) { const u = C.users[+pu.dataset.pu], f = pu.dataset.f; u.ov = u.ov || {}; const o = u.ov[f]; if (o == null) u.ov[f] = 1; else if (o) u.ov[f] = 0; else delete u.ov[f]; if (!Object.keys(u.ov).length) delete u.ov; ppDirty(); return ppUserTable(); }
    const pp = t.closest('[data-pp]'); if (pp) { const u = C.users[+pp.dataset.pp]; if (!Array.isArray(u.procs)) u.procs = C.procs.filter(p => (p.roles || {})[u.role] !== 0 && p.status !== 'hidden').map(p => p.k); const k = pp.dataset.p; u.procs = u.procs.includes(k) ? u.procs.filter(x => x !== k) : u.procs.concat(k); ppDirty(); return ppUserTable(); }
    const pr = t.closest('[data-ppr]'); if (pr) { delete C.users[+pr.dataset.ppr].procs; ppDirty(); return ppUserTable(); }
    const ud = t.closest('[data-ud]'); if (ud) { const u = C.users[+ud.dataset.ud]; C.users.splice(+ud.dataset.ud, 1); PP.sel.delete(u.pc); ppDirty(); toast('Removed ' + u.pc + ' · click Save & apply'); return ppUserTable(); }
    if (t.id === 'ppPermR') { C.perms = {}; const F2 = PP.D.feat; ppR3.forEach((r, i) => { C.perms[r] = Object.fromEntries(F2.map(f => [f[0], f[4][i]])); }); C.scope = { mgr: 'all', sme: 'all', entry: 'all', employee: 'own' }; C.fon = {}; C.users.forEach(u => { delete u.ov; delete u.scope; delete u.procs; }); ppDirty(); return ppUsers(id); }
    if (t.id === 'ppSrGo') { const s = sel(); if (!s.length) return toast('Tick some users first', true); s.forEach(u => u.role = $('#ppSr').value); ppDirty(); return ppUserTable(); }
    if (t.id === 'ppCfGo') { const s = sel(), f = C.users[+$('#ppCf').value]; if (!f || !s.length) return toast('Pick who to copy from, and tick users first', true); s.forEach(u => { if (u === f) return; u.role = f.role; ['ov', 'scope', 'procs'].forEach(k => { if (f[k] !== undefined) u[k] = ppClone(f[k]); else delete u[k]; }); }); ppDirty(); toast('Access copied to ' + s.length + ' users'); return ppUserTable(); }
    if (t.id === 'ppTillGo') { const s = sel(), v = $('#ppTill').value; if (!s.length) return toast('Tick some users first', true); s.forEach(u => { if (v) u.until = v; else delete u.until; }); ppDirty(); return ppUserTable(); }
    if (t.id === 'ppRc') { const s = sel(); if (!s.length) return toast('Tick some users first', true); s.forEach(u => { delete u.ov; delete u.scope; delete u.procs; }); ppDirty(); return ppUserTable(); }
    if (t.id === 'ppDs') { const s = sel(); if (!s.length) return toast('Tick some users first', true); C.users = C.users.filter(u => !PP.sel.has(u.pc)); PP.sel.clear(); ppDirty(); toast(s.length + ' users removed · click Save & apply'); return ppUsers(id); }
    if (t.id === 'ppAdd') { let n = 0; $('#ppBulk').value.split(/\n/).map(l => l.split(',').map(x => x.trim())).filter(a => a[0]).forEach(([pc, r, name, team, mc, code]) => { pc = pc.toUpperCase().replace(/\s+/g, ''); if (pc.length < 2) return; const o = { role: ppRoleFrom(r), name: name || '', team: team || '', mc: (mc || '').toUpperCase(), code: code || '' }; const old = C.users.find(u => u.pc === pc); if (old) Object.keys(o).forEach(k => { if (o[k] || k === 'role') old[k] = o[k]; }); else C.users.push(Object.assign({ pc }, o)); n++; }); if (!n) return toast('Type at least one line', true); ppDirty(); toast(n + ' users added · click Save & apply'); return ppUsers(id); }
    if (t.id === 'ppRegX') return download(xlsx([{ name: 'Access', rows: [['MSID', 'Code', 'Device name', 'Role', 'Name', 'Team', 'Valid till']].concat(C.users.map(u => [u.pc, u.code || '', u.mc || '', ppRole(u.role), u.name || '', u.team || '', u.until || ''])) }]), 'ProviderPickQA_Users_' + S.today + '.xlsx');
  };
}
const ppCustom = (u) => (u.ov && Object.keys(u.ov).length) || u.scope || Array.isArray(u.procs);
function ppRows() { const q = ppNorm(PP.q); return PP.C.users.map((u, i) => ({ u, i })).filter(({ u }) => (!q || ppNorm(u.pc + ' ' + (u.name || '') + ' ' + (u.code || '')).includes(q)) && (!PP.role || u.role === PP.role)); }
function ppUserTable() {
  const C = PP.C, F = PP.D.feat, rows = ppRows();
  const pill = (u, i, f) => { const o = u.ov && u.ov[f] != null ? u.ov[f] : null, d = (C.perms[u.role] || {})[f] ? 1 : 0; return o == null ? '<button class="ppp i' + (d ? '' : ' x') + '" data-pu="' + i + '" data-f="' + f + '">' + (d ? '✓' : '✗') + '</button>' : '<button class="ppp ' + (o ? 'y' : 'n') + '" data-pu="' + i + '" data-f="' + f + '">' + (o ? '✓' : '✗') + '</button>'; };
  const procCell = (u, i) => C.procs.map(p => { const def = (p.roles || {})[u.role] !== 0 && p.status !== 'hidden', on = Array.isArray(u.procs) ? u.procs.includes(p.k) : def; return '<button class="ppc' + (on ? ' on' : '') + (Array.isArray(u.procs) ? '' : ' i') + '" data-pp="' + i + '" data-p="' + esc(p.k) + '">' + esc(p.label || p.k) + '</button>'; }).join('') + (Array.isArray(u.procs) ? '<button class="ppc" data-ppr="' + i + '" title="Back to role default">↺</button>' : '');
  const h1 = '<tr><th rowspan="2"><input type="checkbox" id="ppAll"></th><th rowspan="2" style="text-align:left">MSID</th><th rowspan="2">NAME</th><th rowspan="2">CODE</th><th rowspan="2">DEVICE NAME</th><th rowspan="2">TEAM</th><th rowspan="2">ROLE</th><th rowspan="2">VALID TILL</th><th rowspan="2">SEES</th><th rowspan="2">PROCESSES</th>' + ['Actions', 'Screen'].map(g => '<th colspan="' + F.filter(f => f[3] === g).length + '">' + g.toUpperCase() + '</th>').join('') + '<th rowspan="2"></th></tr>';
  const h2 = '<tr>' + F.map(([f, n, s]) => '<th title="' + esc(n) + '" style="font-size:10.5px;white-space:normal;max-width:60px">' + esc(s) + '</th>').join('') + '</tr>';
  const adm = '<tr><td></td><td style="text-align:left">🔒 ADMIN</td><td>You (built in)</td><td>—</td><td>—</td><td>—</td><td>Admin</td><td>—</td><td>All</td><td>All</td>' + F.map(() => '<td><span class="ppp y" style="display:inline-block">✓</span></td>').join('') + '<td></td></tr>';
  const body = rows.map(({ u, i }) => '<tr class="' + (PP.sel.has(u.pc) ? 'sel' : '') + '"><td><input type="checkbox" data-us="' + esc(u.pc) + '"' + (PP.sel.has(u.pc) ? ' checked' : '') + '></td><td style="text-align:left">' + (ppCustom(u) ? '⭐ ' : '') + esc(u.pc) + '</td>' +
    '<td><input class="inpt" data-un="' + i + '" value="' + esc(u.name || '') + '" style="width:140px"></td><td><input class="inpt" data-uc="' + i + '" value="' + esc(u.code || '') + '" style="width:64px"></td><td><input class="inpt" data-um="' + i + '" value="' + esc(u.mc || '') + '" style="width:150px"></td><td><input class="inpt" data-ut="' + i + '" value="' + esc(u.team || '') + '" style="width:100px"></td>' +
    '<td><select class="inpt" data-ur="' + i + '">' + ppR3.map(r => '<option value="' + r + '"' + (r === u.role ? ' selected' : '') + '>' + esc(ppRole(r)) + '</option>').join('') + '</select></td><td><input class="inpt" type="date" data-uu="' + i + '" value="' + esc(u.until || '') + '"></td>' +
    '<td><select class="inpt" data-usc="' + i + '"><option value="">Role (' + (C.scope[u.role] === 'own' ? 'Own' : 'All') + ')</option>' + [['all', 'Everyone'], ['own', 'Own claims']].map(([v, n]) => '<option value="' + v + '"' + (u.scope === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></td>' +
    '<td style="white-space:normal;min-width:260px;text-align:left">' + procCell(u, i) + '</td>' + F.map(([f]) => '<td>' + pill(u, i, f) + '</td>').join('') + '<td><button class="ppp n" data-ud="' + i + '" title="Remove ' + esc(u.pc) + '">✕</button></td></tr>').join('');
  $('#ppUw').innerHTML = '<table id="ppU"><thead>' + h1 + h2 + '</thead><tbody>' + adm + (body || '<tr><td colspan="99" class="empty">No user matches.</td></tr>') + '</tbody></table>';
  $('#ppUc').textContent = '· ' + rows.length + ' of ' + (C.users.length + 1) + ' shown'; $('#ppSn').textContent = PP.sel.size + ' selected';
}
async function ppImportReg(id, inp) {
  const f = inp.files[0]; inp.value = ''; if (!f) return;
  try {
    const sh = await readXlsx(f); const aoa = (sh[0] || {}).rows || []; if (!aoa.length) return toast('The register is empty', true);
    const h = aoa[0].map(ppNorm), ix = (n) => h.findIndex(x => n.some(y => x === y || x.startsWith(y)));
    const c = { m: ix(['msid', 'pc']), code: ix(['code']), mc: ix(['devicename', 'device', 'machine']), r: ix(['role']), n: ix(['name', 'username']), t: ix(['team']), v: ix(['validtill', 'valid']) };
    if (c.m < 0) return toast('No MSID column found', true); let a = 0, up = 0;
    aoa.slice(1).forEach(r => { const m = String(r[c.m] || '').toUpperCase().replace(/\s+/g, ''); if (m.length < 2) return; let u = PP.C.users.find(x => x.pc === m); if (!u) { u = { pc: m, role: 'employee', name: '', team: '', mc: '', code: '' }; PP.C.users.push(u); a++; } else up++;
      if (c.code >= 0 && r[c.code]) u.code = String(r[c.code]).trim(); if (c.mc >= 0 && r[c.mc]) u.mc = String(r[c.mc]).trim().toUpperCase(); if (c.r >= 0 && r[c.r]) u.role = ppRoleFrom(r[c.r]);
      if (c.n >= 0 && r[c.n]) u.name = String(r[c.n]).trim(); if (c.t >= 0 && r[c.t]) u.team = String(r[c.t]).trim(); if (c.v >= 0 && r[c.v]) { const d = toIso(r[c.v], ''); if (d) u.until = d; } });
    ppDirty(); toast(a + ' added · ' + up + ' updated · click Save & apply'); ppUsers(id);
  } catch (e) { toast('That register could not be read: ' + e.message, true); }
}

/* ----- 🔑 logins ----- */
function ppLogins(id) {
  const L = PP.D.logins, nm = (m) => (PP.C.users.find(u => u.pc === m) || {}).name || '';
  ppB().innerHTML = '<div class="card"><h5>🔑 LINKED PCs · ' + L.length + '</h5><p class="note">Users sign in with their MSID or Code only (no password). The first sign-in links that PC (browser); nobody can use the ID from another PC. <b>Reset login</b> clears the link, so the next sign-in links the PC it is used on.</p>' +
    '<div class="bar"><button class="btn" id="ppLx">⬇ Excel</button><span class="mut" style="margin-left:auto">Admin PCs trusted (passkey given once): <b>' + PP.D.adminPcs + '</b></span><button class="btn r" id="ppAr">Ask Admin passkey again on every PC</button></div>' +
    '<div class="tbox" style="max-height:60vh"><table><thead><tr><th>MSID</th><th>NAME</th><th>DEVICE (LIST)</th><th>LINKED ON</th><th>LAST SIGN-IN</th><th>BROWSER ID</th><th></th></tr></thead><tbody>' +
    (L.map(a => '<tr><td>' + esc(a.m) + '</td><td>' + esc(nm(a.m)) + '</td><td>' + esc(a.mc || '') + '</td><td>' + (a.at ? esc(new Date(a.at).toLocaleString()) : '') + '</td><td>' + (a.last ? esc(new Date(a.last).toLocaleString()) : '—') + '</td><td class="mut">' + esc(String(a.did || '').slice(0, 8)) + '…</td><td><button class="btn r" data-lr="' + esc(a.m) + '">Reset login</button></td></tr>').join('') || '<tr><td colspan="7" class="empty">Nobody has signed in yet.</td></tr>') + '</tbody></table></div></div>';
  ppB().onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.lr) { if (!(await ask('Reset login for ' + b.dataset.lr + '?', 'The PC link is cleared. The next sign-in links the PC it is used on.', 'Reset', true))) return; return busy(b, async () => { await call(id, 'loginReset', { m: b.dataset.lr }); toast('Login reset · ' + b.dataset.lr); PP.D = null; PP.sub = 'logins'; await cpPP(id); }); }
    if (b.id === 'ppAr') { if (!(await ask('Ask the Admin passkey again?', 'Every PC that was trusted for Admin must type the passkey (your Control Room password) once more.', 'Yes', true))) return; return busy(b, async () => { await call(id, 'adminPcReset'); toast('Done'); PP.D = null; await cpPP(id); }); }
    if (b.id === 'ppLx') download(xlsx([{ name: 'Linked PCs', rows: [['MSID', 'Name', 'Device (list)', 'Linked on', 'Last sign-in', 'Browser ID']].concat(L.map(a => [a.m, nm(a.m), a.mc || '', a.at ? new Date(a.at).toLocaleString() : '', a.last ? new Date(a.last).toLocaleString() : '', a.did || ''])) }]), 'ProviderPickQA_Logins_' + S.today + '.xlsx');
  };
}

/* ----- 🧩 processes & rules ----- */
function ppProcs(id) {
  const C = PP.C, PR = C.procs;
  const row = (p, i) => '<tr><td>' + esc(p.k) + '</td><td><input class="inpt" data-pl="' + i + '" value="' + esc(p.label || p.k) + '" style="width:130px"></td>' +
    '<td><select class="inpt" data-pst="' + i + '">' + [['live', 'Live'], ['soon', 'Soon'], ['hidden', 'Hidden']].map(([v, t]) => '<option value="' + v + '"' + (p.status === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></td>' +
    ppR3.map(r => '<td><input type="checkbox" data-pr="' + i + ':' + r + '"' + ((p.roles || {})[r] !== 0 ? ' checked' : '') + '></td>').join('') +
    (p.dyn ? '<td><select class="inpt" data-pdh="' + i + '"><option value="">—</option>' + p.cols.map(c => '<option' + (c === p.dh ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></td><td><select class="inpt" data-puh="' + i + '"><option value="">—</option>' + p.cols.map(c => '<option' + (c === p.uh ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></td>'
      : '<td><input class="inpt" data-pdc="' + i + '" value="' + esc(p.dc) + '" style="width:50px;text-align:center;text-transform:uppercase"> <span class="mut">' + esc(p.cols[ppColI(p.dc)] || '?') + '</span></td><td><input class="inpt" data-puc="' + i + '" value="' + esc(p.uc) + '" style="width:50px;text-align:center;text-transform:uppercase"> <span class="mut">' + esc(p.cols[ppColI(p.uc)] || '?') + '</span></td>') +
    '<td><button class="btn gh" data-phd="' + i + '">✎ ' + p.cols.length + ' headings</button>' + (p.dyn ? ' <span class="mut">from dumped data</span>' : '') + '</td>' +
    '<td style="white-space:nowrap"><button class="btn gh" data-pmv="' + i + ':-1"' + (i ? '' : ' disabled') + '>↑</button> <button class="btn gh" data-pmv="' + i + ':1"' + (i < PR.length - 1 ? '' : ' disabled') + '>↓</button>' + (!p.dyn && !PP.D.proc0.some(x => x.k === p.k) ? ' <button class="btn r" data-pdel="' + i + '">✕</button>' : '') + '</td></tr>';
  ppB().innerHTML = '<div class="card"><h5>🧩 PROCESSES</h5><p class="note"><b>Live</b> = open for the roles ticked. <b>Soon</b> = shows “coming soon”. <b>Hidden</b> = only Admin. <b>Per Date</b> / <b>Per User</b> = column letters the QA pick uses. Saved data is matched by heading name.</p>' +
    '<div class="tbox" style="max-height:52vh"><table><thead><tr><th>KEY</th><th>BUTTON NAME</th><th>STATUS</th>' + ppR3.map(r => '<th>' + esc(ppRole(r).toUpperCase()) + '</th>').join('') + '<th>PER DATE</th><th>PER USER</th><th>COLUMNS</th><th>ORDER</th></tr></thead><tbody>' + PR.map(row).join('') + '</tbody></table></div>' +
    '<div class="bar"><button class="btn g" id="ppPadd">➕ Add process</button><button class="btn gh" id="ppPstd">↺ Restore the standard processes</button></div></div>' +
    '<div class="cols2"><div class="card"><h5>🎯 QA PICK RULES</h5><div class="mg"><label>PERCENT BUTTONS (comma separated)<input class="inpt" id="ppPct" value="' + esc(C.pcts.join(', ')) + '"></label><label>DEFAULT FIXED CLAIMS PER USER<input class="inpt" type="number" min="1" id="ppCd" value="' + (+C.cntDef || 50) + '"></label></div>' +
    [['minOne', 'Every user gets at least 1 claim (when they have claims)'], ['cntOn', 'Show “# Fixed claims” mode (e.g. 50 claims to each user)'], ['cntFill', 'Fixed claims: everyone gets the full number (short users get other users\' claims)']].map(([k, n]) => '<label class="mut" style="display:block;margin:6px 0"><input type="checkbox" data-pb="' + k + '"' + (C[k] !== false ? ' checked' : '') + '> ' + n + '</label>').join('') +
    '<p class="note">Count = percent × user\'s claims, rounded (2.5 → 3). Per Date: per user per date. Per User: per user over all loaded dates.</p></div>' +
    '<div class="card"><h5>🗑 PICK CLEAN-UP</h5><p class="note">Saved picks of <b>every process</b> are deleted after this many days (1 = next day). Then all claims can be picked again. Saved dates are never touched.</p><div class="mg"><label>DELETE PICKS AFTER (days, 0 = never)<input class="inpt" type="number" min="0" id="ppPd" value="' + (C.pickDays == null ? 1 : +C.pickDays) + '"></label></div>' +
    '<p class="note">Saved picks now: ' + (PP.D.picks.map(x => '<b>' + esc(x.p) + '</b> ' + x.n + ' (' + x.c + ' claims)').join(' · ') || 'none') + '</p><div class="bar"><button class="btn r" id="ppPcl">🗑 Clean all picks now</button></div></div></div>';
  const W = ppB();
  W.onchange = (e) => {
    const t = e.target, d = t.dataset;
    if (d.pst != null) { PR[+d.pst].status = t.value; return ppDirty(); }
    if (d.pr) { const [i, r] = d.pr.split(':'); PR[+i].roles[r] = t.checked ? 1 : 0; return ppDirty(); }
    if (d.pdh != null) { PR[+d.pdh].dh = t.value; return ppDirty(); }
    if (d.puh != null) { PR[+d.puh].uh = t.value; return ppDirty(); }
    if (d.pdc != null || d.puc != null) { const i = +(d.pdc != null ? d.pdc : d.puc); PR[i][d.pdc != null ? 'dc' : 'uc'] = t.value.toUpperCase().replace(/[^A-Z]/g, ''); ppDirty(); return ppProcs(id); }
    if (d.pb) { C[d.pb] = t.checked; return ppDirty(); }
    if (t.id === 'ppCd') { C.cntDef = Math.max(1, +t.value || 50); return ppDirty(); }
    if (t.id === 'ppPd') { C.pickDays = Math.max(0, +t.value || 0); return ppDirty(); }
    if (t.id === 'ppPct') { const a = [...new Set(t.value.split(/[,\s]+/).map(Number).filter(x => x > 0 && x <= 100))].sort((x, y) => x - y); C.pcts = a.length ? a : [5]; return ppDirty(); }
  };
  W.oninput = (e) => { const d = e.target.dataset; if (d.pl != null) { PR[+d.pl].label = e.target.value; ppDirty(); } };
  W.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.pmv) { const [i, s] = d.pmv.split(':').map(Number); [PR[i], PR[i + s]] = [PR[i + s], PR[i]]; ppDirty(); return ppProcs(id); }
    if (d.pdel) { const p = PR[+d.pdel]; if (!(await ask('Remove process ' + p.label + '?', 'Its button goes away. Saved dates stay on the server and come back if you add the same key again.', 'Remove', true))) return; PR.splice(+d.pdel, 1); ppDirty(); return ppProcs(id); }
    if (d.phd) { const p = PR[+d.phd]; const m = modal('<h3>✎ HEADINGS · ' + esc(p.label) + '<button class="btn gh x" data-x>✕</button></h3><p class="note">One heading per line, in column order (A, B, C …). Saved data is matched by heading name, so renaming keeps old data only if the name stays the same.</p><textarea class="inpt" id="ppHd" rows="16" style="width:100%">' + esc(p.cols.join('\n')) + '</textarea><div class="bar"><button class="btn g" id="ppHdGo">Use these headings</button><button class="btn gh" data-x>Cancel</button></div>');
      $('#ppHdGo', m).onclick = () => { const a = $('#ppHd', m).value.split(/\n/).map(x => x.trim()).filter(Boolean); if (a.length < 2 && !p.dyn) return toast('Need at least 2 headings', true); p.cols = a; m.remove(); ppDirty(); ppProcs(id); }; return; }
    if (b.id === 'ppPadd') { const m = modal('<h3>➕ ADD PROCESS<button class="btn gh x" data-x>✕</button></h3><div class="mg"><label>KEY (letters / numbers, never changes)<input class="inpt" id="naK" placeholder="UAT"></label><label>BUTTON NAME<input class="inpt" id="naL" placeholder="UAT"></label><label>PER DATE COLUMN<input class="inpt" id="naD" value="A"></label><label>PER USER COLUMN<input class="inpt" id="naU" value="B"></label></div><label class="mut">HEADINGS · one per line, in column order<textarea class="inpt" id="naH" rows="10" style="width:100%"></textarea></label><div class="merr" id="naE"></div><div class="bar"><button class="btn g" id="naGo">Add</button><button class="btn gh" data-x>Cancel</button></div>');
      $('#naGo', m).onclick = () => { const k = $('#naK', m).value.trim().replace(/[^\w.\- ]/g, ''), cols = $('#naH', m).value.split(/\n/).map(x => x.trim()).filter(Boolean); if (!k) return $('#naE', m).textContent = 'Type a key'; if (PR.some(p => p.k.toLowerCase() === k.toLowerCase())) return $('#naE', m).textContent = 'This key is already used'; if (cols.length < 2) return $('#naE', m).textContent = 'Need at least 2 headings';
        const oth = PR.findIndex(p => p.dyn); PR.splice(oth < 0 ? PR.length : oth, 0, { k, label: $('#naL', m).value.trim() || k, ic: k.slice(0, 2).toUpperCase(), status: 'live', roles: { mgr: 1, sme: 1, entry: 1, employee: 1 }, dc: $('#naD', m).value.toUpperCase().replace(/[^A-Z]/g, '') || 'A', uc: $('#naU', m).value.toUpperCase().replace(/[^A-Z]/g, '') || 'B', cols }); m.remove(); ppDirty(); ppProcs(id); }; return; }
    if (b.id === 'ppPstd') { if (!(await ask('Restore the standard processes?', 'The 6 processes get the original team Excel headings and Per Date / Per User letters again, and Other is kept. Saved data is not touched.', 'Restore', true))) return; const oth = PR.find(x => x.dyn); C.procs = ppClone(PP.D.proc0); if (oth) Object.assign(C.procs.find(x => x.dyn), { cols: oth.cols, dh: oth.dh, uh: oth.uh }); ppDirty(); return ppProcs(id); }
    if (b.id === 'ppPcl') { if (!(await ask('Delete every saved pick now?', 'Saved picks of all processes are removed. All claims can be picked again. Saved data is not touched.', 'Delete picks', true))) return; return busy(b, async () => { const r = await call(id, 'picksClean', { all: true }); toast(r.n + ' saved picks removed'); PP.D.picks = []; ppProcs(id); }); }
  };
}

/* ----- 🛡 security & loudspeaker ----- */
function ppSec(id) {
  const C = PP.C, n = C.notice;
  const tg = (k, l) => '<label class="mut" style="display:block;margin:6px 0"><input type="checkbox" data-sb="' + k + '"' + (C[k] !== false && C[k] ? ' checked' : '') + '> ' + l + '</label>';
  ppB().innerHTML = '<div class="cols2"><div class="card"><h5>📢 LOUDSPEAKER (thin strip on top · moves left → right)</h5><label class="mut">MESSAGE<textarea class="inpt" id="ppNt" rows="3" style="width:100%" placeholder="QA picks for today must be done by 6 PM">' + esc(n.text || '') + '</textarea></label>' +
    '<div class="mg"><label>TYPE<select class="inpt" id="ppNy"><option value="info"' + (n.type !== 'urgent' ? ' selected' : '') + '>Info</option><option value="urgent"' + (n.type === 'urgent' ? ' selected' : '') + '>Urgent</option></select></label><label>SPEED (seconds per pass, slow = bigger)<input class="inpt" type="number" min="8" max="90" id="ppNs" value="' + (+n.speed || 25) + '"></label></div>' +
    '<label class="mut" style="display:block;margin:6px 0"><input type="checkbox" id="ppNo"' + (n.on ? ' checked' : '') + '> Show the loudspeaker</label><div id="ppNp"></div></div>' +
    '<div class="card"><h5>🛡 SECURITY</h5><div class="mg"><label>LOGIN FOR USERS<select class="inpt" id="ppLg"><option value="1"' + (C.login ? ' selected' : '') + '>ON</option><option value="0"' + (C.login ? '' : ' selected') + '>OFF (maintenance · only Admin)</option></select></label><label>TOOL WORKS TILL<input class="inpt" type="date" id="ppEx" value="' + esc(C.exp) + '"></label>' +
    '<label>LOCK SCREEN AFTER IDLE (min, 0 = off)<input class="inpt" type="number" min="0" id="ppId" value="' + (+C.idleMin || 0) + '"></label><label>WRONG TRIES BEFORE 15-MIN PAUSE<input class="inpt" type="number" min="2" max="20" id="ppMt" value="' + (+C.maxTry || 5) + '"></label></div>' +
    '<label class="mut">MAINTENANCE MESSAGE<input class="inpt" id="ppMm" value="' + esc(C.maint || '') + '" style="width:100%"></label>' +
    tg('askEvery', 'Ask the ID every time the tool opens (otherwise the sign-in is remembered on that PC for 30 days)') + tg('wm', 'Watermark on Excel (Confidential · MSID · date)') + tg('helpPop', 'Show the friendly “Need assistance?” popup after wrong tries') +
    '<p class="note" style="margin-top:10px"><b>No data copy on the PC</b> for these roles (they only see what is on the server; nothing is kept in their browser):</p><div class="bar">' + ppR3.map(r => '<label class="mut"><input type="checkbox" data-nl="' + r + '"' + (C.noLocal.includes(r) ? ' checked' : '') + '> ' + esc(ppRole(r)) + '</label>').join('') + '</div>' +
    '<p class="note" style="margin-top:10px"><b>Help mail</b> · the “Ask Admin for help” button opens an email to:</p><div class="mg">' + [0, 1, 2].map(i => '<label>EMAIL ' + (i + 1) + '<input class="inpt" data-am="' + i + '" value="' + esc(C.alertMails[i] || '') + '" placeholder="name@uhc.com"></label>').join('') + '</div>' +
    '<p class="note">Always on: one ID = one PC · Admin passkey (your Control Room password) once per PC · every right is checked on the server · wrong tries and blocked sign-ins go to 📜 LOGS.</p></div></div>';
  const prev = () => { const t = $('#ppNt').value.trim(), sp = Math.max(20, Math.min(120, (+$('#ppNs').value || 25) * 1.6)); $('#ppNp').innerHTML = t ? '<div class="ppstrip' + ($('#ppNy').value === 'urgent' ? ' u' : '') + '"><span style="animation-duration:' + sp + 's">📢 ' + esc(t) + '</span></div><p class="note">Preview' + ($('#ppNo').checked ? '' : ' · switched off') + '</p>' : ''; };
  prev();
  const W = ppB();
  W.oninput = (e) => {
    const t = e.target, d = t.dataset;
    if (t.id === 'ppNt') { n.text = t.value; prev(); return ppDirty(); }
    if (t.id === 'ppMm') { C.maint = t.value; return ppDirty(); }
    if (d.am != null) { C.alertMails[+d.am] = t.value.trim(); return ppDirty(); }
  };
  W.onchange = (e) => {
    const t = e.target, d = t.dataset;
    if (t.id === 'ppNy') { n.type = t.value; prev(); return ppDirty(); }
    if (t.id === 'ppNs') { n.speed = Math.max(8, Math.min(90, +t.value || 25)); prev(); return ppDirty(); }
    if (t.id === 'ppNo') { n.on = t.checked; prev(); return ppDirty(); }
    if (t.id === 'ppLg') { C.login = t.value === '1'; return ppDirty(); }
    if (t.id === 'ppEx') { if (t.value) C.exp = t.value; return ppDirty(); }
    if (t.id === 'ppId') { C.idleMin = Math.max(0, +t.value || 0); return ppDirty(); }
    if (t.id === 'ppMt') { C.maxTry = Math.max(2, Math.min(20, +t.value || 5)); return ppDirty(); }
    if (d.sb) { C[d.sb] = t.checked; return ppDirty(); }
    if (d.nl) { const a = new Set(C.noLocal); t.checked ? a.add(d.nl) : a.delete(d.nl); C.noLocal = [...a]; return ppDirty(); }
  };
}

/* ----- 🗂 data & backup ----- */
const PPKEY = 'Dwarkadesh14ar-PPQA';
let ppFk = null;
async function ppKey() { if (ppFk) return ppFk; const e = new TextEncoder(); const m = await crypto.subtle.importKey('raw', e.encode(PPKEY), 'PBKDF2', false, ['deriveKey']); return ppFk = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: e.encode('ppqa-v1'), iterations: 60000, hash: 'SHA-256' }, m, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
const ppB64 = (u) => { let s = ''; const a = new Uint8Array(u); for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); };
const ppUnb = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function ppEnc(t) { const iv = crypto.getRandomValues(new Uint8Array(12)); return 'PPQ1:' + ppB64(iv) + ':' + ppB64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await ppKey(), new TextEncoder().encode(t))); }
async function ppDec(s) { s = String(s).trim(); if (!/^PPQ1:/.test(s)) return s; const p = s.split(':'); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ppUnb(p[1]) }, await ppKey(), ppUnb(p[2]))); }
const ppTk = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
async function ppUpload(id, p, d, cols, rows, mode) {
  const tk = ppTk(), parts = Math.max(1, Math.ceil(rows.length / 1500));
  for (let i = 0; i < parts; i++) await call(id, 'put', { tk, i, rows: rows.slice(i * 1500, (i + 1) * 1500), dk: [] });
  return await call(id, 'commit', { p, d, cols, tk, parts, mode });
}
async function ppReadDay(id, p, d) { const a = await call(id, 'day', { p, d, i: 0 }); if (a.none) return null; const rows = a.rows.slice(); for (let i = 1; i < a.parts; i++) rows.push(...(await call(id, 'day', { p, d, i })).rows); return { p, d, cols: a.cols, rows, n: rows.length, at: a.at, by: a.by }; }
async function ppData(id) {
  const st = PP.D.idx, days = await call(id, 'days'); const lab = (k) => (PP.C.procs.find(p => p.k === k) || {}).label || k;
  const by = {}; days.forEach(x => { (by[x.p] = by[x.p] || []).push(x); });
  ppB().innerHTML = '<div class="cols2"><div class="card"><h5>💾 BACKUP &amp; RESTORE</h5><p class="note">One locked file with every saved date of every process, plus settings and users. <b>Old backups from the folder version work too</b> — use this once to bring all the old OneDrive data onto the server.</p>' +
    '<div class="bar"><button class="btn g" id="ppBk">⬇ Download backup</button><label class="btn o">⬆ Restore backup<input type="file" id="ppRs" accept=".json" hidden></label></div><div id="ppPg" class="note"></div></div>' +
    '<div class="card"><h5>📊 SAVED ON THE SERVER</h5><div class="tbox"><table><thead><tr><th>PROCESS</th><th>DATES</th><th>ROWS</th><th>FIRST</th><th>LAST</th></tr></thead><tbody>' + (st.map(x => '<tr><td>' + esc(lab(x.p)) + '</td><td>' + x.dates + '</td><td>' + x.rows.toLocaleString() + '</td><td>' + esc(x.first) + '</td><td>' + esc(x.last) + '</td></tr>').join('') || '<tr><td colspan="5" class="empty">Nothing saved yet.</td></tr>') + '</tbody></table></div></div></div>' +
    '<div class="card"><h5>🗂 SAVED DATES · ' + days.length + '</h5><div class="bar"><button class="btn gh" id="ppDa">Select all</button><button class="btn gh" id="ppDn">None</button><button class="btn r" id="ppDd">🗑 Delete ticked dates</button><span class="mut">Deleted dates are gone for everyone (keep a backup).</span></div>' +
    '<div class="tbox" style="max-height:50vh">' + (Object.keys(by).map(k => '<div style="margin:6px 0"><b>' + esc(lab(k)) + '</b> <span class="mut">' + by[k].length + ' dates</span><div class="bar">' + by[k].map(x => '<label class="mut" title="' + esc('Saved by ' + (x.by || '') + ' · ' + new Date(x.at).toLocaleString()) + '"><input type="checkbox" data-dd="' + esc(k) + '|' + esc(x.d) + '"> ' + esc(x.d) + ' · ' + x.n + '</label>').join('') + '</div></div>').join('') || '<div class="empty">No saved dates yet.</div>') + '</div></div>';
  const W = ppB(), pg = (t) => { $('#ppPg').innerHTML = t; };
  W.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'ppDa' || b.id === 'ppDn') return $$('[data-dd]', W).forEach(c => c.checked = b.id === 'ppDa');
    if (b.id === 'ppDd') { const list = $$('[data-dd]', W).filter(c => c.checked).map(c => { const [p, d] = c.dataset.dd.split('|'); return { p, d }; }); if (!list.length) return toast('Tick at least one date', true);
      if (!(await ask('Delete ' + list.length + ' saved dates?', 'They are removed from the server for everyone. This cannot be undone (keep a backup).', 'Delete', true))) return;
      return busy(b, async () => { await call(id, 'dayDel', { list }); toast(list.length + ' dates deleted'); PP.D = null; PP.sub = 'data'; await cpPP(id); }); }
    if (b.id === 'ppBk') return busy(b, async () => {
      const all = {}; let i = 0; for (const x of days) { i++; pg('Reading ' + i + ' of ' + days.length + ' · ' + esc(lab(x.p)) + ' ' + x.d); const o = await ppReadDay(id, x.p, x.d); if (o) all[x.p + '@' + x.d] = o; }
      const bk = { app: 'Provider Pick QA', ver: tOf(id).ver, at: new Date().toISOString(), from: 'Control Room', cfg: PP.D.cfg, days: all };
      download(new Blob([await ppEnc(JSON.stringify(bk))], { type: 'application/json' }), 'ProviderPickQA_Backup_' + S.today + '.json'); pg('<span class="g">✓ Backup of ' + Object.keys(all).length + ' dates downloaded</span>');
    });
  };
  W.onchange = async (e) => {
    if (e.target.id !== 'ppRs') return; const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    let bk; try { bk = JSON.parse(await ppDec(await f.text())); if (!bk || !bk.days) throw 0; } catch (x) { return toast('That file is not a Provider Pick QA backup', true); }
    const keys = Object.keys(bk.days);
    const m = modal('<h3>⬆ RESTORE BACKUP<button class="btn gh x" data-x>✕</button></h3><p class="note">' + keys.length + ' saved dates from ' + esc(bk.at ? new Date(bk.at).toLocaleString() : 'the file') + (bk.from ? ' (' + esc(bk.from) + ')' : ' (folder version)') + '.</p>' +
      '<label class="mut" style="display:block;margin:6px 0"><input type="radio" name="rm" value="add" checked> Add only rows that are not on the server yet (nothing is doubled)</label><label class="mut" style="display:block;margin:6px 0"><input type="radio" name="rm" value="over"> Replace the same dates on the server with the backup</label>' +
      (bk.cfg ? '<label class="mut" style="display:block;margin:10px 0"><input type="checkbox" id="rsC"> Also restore users, access, processes and rules from the backup</label>' : '') +
      '<div class="bar"><button class="btn g" id="rsGo">⬆ Restore</button><button class="btn gh" data-x>Cancel</button></div>', 'sm');
    $('#rsGo', m).onclick = () => { const mode = $('input[name=rm]:checked', m).value, wc = $('#rsC', m) && $('#rsC', m).checked; m.remove(); busy(null, async () => {
      let i = 0, rows = 0, bad = 0;
      for (const k of keys) { i++; const o = bk.days[k] || {}, at = k.indexOf('@'), p = o.p || k.slice(0, at), d = o.d || k.slice(at + 1);
        pg('Restoring ' + i + ' of ' + keys.length + ' · ' + esc(lab(p)) + ' ' + esc(d)); if (!Array.isArray(o.rows) || !o.rows.length || !Array.isArray(o.cols)) continue;
        try { const r = await ppUpload(id, p, d, o.cols, o.rows, mode); rows += r.added || 0; } catch (er) { bad++; toast(lab(p) + ' ' + d + ': ' + er.message, true); } }
      if (wc) { const c = {}; ['users', 'perms', 'scope', 'fon', 'procs', 'pcts', 'minOne', 'cntOn', 'cntDef', 'cntFill', 'pickDays', 'idleMin', 'askEvery', 'wm', 'noLocal', 'maxTry', 'alertMails', 'helpPop', 'notice'].forEach(x => { if (bk.cfg[x] !== undefined) c[x] = bk.cfg[x]; }); await call(id, 'cfgSet', { cfg: c }); }
      pg('<span class="g">✓ Restored ' + keys.length + ' dates · ' + rows.toLocaleString() + ' rows added' + (bad ? ' · <span class="rd">' + bad + ' failed</span>' : '') + (wc ? ' · settings and users restored' : '') + '</span>');
      toast('Backup restored'); PP.D = await call(id, 'cfgGet'); PP.C = ppClone(PP.D.cfg); PP.dirty = false;
    }); };
  };
}

/* ================= boot ================= */
(async function boot() {
  applyTheme(); rain(); $('#lMsid').value = ss('cr_last') || ''; await keepLoad();
  try { const p = await api('ping'); $('#srv').innerHTML = '<span class="g">● SERVER CONNECTED</span>' + (p.first ? ' · <span class="y">First login: the password you type now becomes your Control Room password</span>' : ''); }
  catch (e) { $('#srv').innerHTML = '<span class="rd">● SERVER NOT CONNECTED</span> · open the Vercel link (not the file)'; }
  if (S.t) { try { await enter(); } catch (e) { if (e.code === 401) kick(''); else $('#lErr').textContent = e.message; } }
})();
/* ================= PKT SERVER (process, team, state access, settings, backup 2 years) ================= */
function pktIcons(id) {
  if (window.PKT_ICONS) return Promise.resolve(true);
  const t = tOf(id); if (!t.url) return Promise.resolve(false);
  return new Promise(res => { const s = document.createElement('script'); s.src = t.url.replace(/\/$/, '') + '/js/icons.js'; s.onload = () => res(true); s.onerror = () => res(false); document.head.appendChild(s); });
}
const pkIc = (n, z) => window.PKT_ICONS ? '<svg viewBox="0 0 24 24" width="' + (z || 22) + '" height="' + (z || 22) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + (window.PKT_ICONS[n] || window.PKT_ICONS.database) + '"/></svg>' : esc(n);
const PK_ST = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
async function cpPkt(id) {
  await pktIcons(id);
  const d = await call(id, 'procs'); const P = d.procs.map(p => Object.assign({}, p, { states: p.statesAll ? 'ALL' : p.states })); const U = d.users; const O = d.opt;
  const meta = await api('pktGet', { id, k: 'meta' }).catch(() => null);
  const teamOf = (pid, role) => U.filter(u => u.role === role && u.active && u.procs.includes(pid)).map(u => u.name);
  const draw = () => {
    B().innerHTML =
      '<div class="card"><h5>🧠 PROCESSES · ' + P.length + ' · ICON · NAME · TEAM · STATES</h5><div class="tbox" style="max-height:52vh"><table><thead><tr><th>#</th><th>ICON</th><th>PROCESS</th><th>ON</th><th>MANAGERS</th><th>SMEs</th><th>STATES</th><th>QUESTIONS</th><th></th></tr></thead><tbody>' +
      P.map((p, i) => '<tr><td><b>' + esc(p.id) + '</b></td><td><button class="btn gh" data-ic="' + i + '" title="Change icon" style="min-width:44px">' + pkIc(p.icon) + '</button></td><td><input class="inpt" data-nm="' + i + '" value="' + esc(p.name) + '" style="min-width:160px"></td><td><button class="tg' + (p.on ? ' on' : '') + '" data-on="' + i + '">' + (p.on ? 'ON' : 'OFF') + '</button></td><td class="mut" style="max-width:200px">' + esc(teamOf(p.id, 'Manager').join(', ') || '—') + '</td><td class="mut" style="max-width:200px">' + esc(teamOf(p.id, 'SME').join(', ') || '—') + '</td><td><button class="btn" data-st="' + i + '">' + (p.states === 'ALL' ? 'All 51' : p.states.length + ' / 51') + '</button></td><td>' + (p.q || 0) + ' <span class="mut">· ' + (p.sops || 0) + ' SOP</span></td><td style="white-space:nowrap"><button class="btn" data-tm="' + i + '">👥 Team</button>' + (!(p.q || 0) && !(p.sops || 0) ? ' <button class="btn" data-rm="' + i + '" title="Remove this empty process">🗑</button>' : '') + '</td></tr>').join('') +
      '</tbody></table></div><div class="bar"><button class="btn g" id="pkSave">💾 Save processes</button><button class="btn" id="pkAdd">➕ Add process</button></div><p class="note">Every process name that is ON here also flies on the PKT login screen. Add as many as you need (up to 300) with ➕, then 💾. 🗑 shows only for a process with no SOP and no questions. Icon, name, ON/OFF and states are saved with 💾. Team changes save at once. Grey states are hidden on that process\'s map.</p></div>' +
      '<div class="cols2"><div class="card"><h5>⚙ PKT SETTINGS</h5><div class="mg"><label>QUESTIONS PER MONTH<input class="inpt" type="number" id="pkN" value="' + O.perMonth + '"></label><label>REPEAT GAP (MONTHS)<input class="inpt" type="number" id="pkG" value="' + O.gapMonths + '"></label><label>MAX QUESTIONS PER SOP<input class="inpt" type="number" id="pkM" value="' + O.maxPerSop + '"></label><label>MAX QUESTIONS A MANAGER / SME CAN SEE<input class="inpt" type="number" id="pkX" value="' + (O.maxShow || 30) + '"></label><label>NEW QUESTIONS EACH MONTH (1–5)<input class="inpt" type="number" id="pkW" min="1" max="5" value="' + (O.newPerMonth || 3) + '"></label><label>OPEN FROM DAY<input class="inpt" type="number" id="pkA" min="1" max="31" value="' + (O.winFrom || 1) + '"></label><label>OPEN TILL DAY<input class="inpt" type="number" id="pkB" min="1" max="31" value="' + (O.winTo || 5) + '"></label><label>SAVE SOP FILES<select class="inpt" id="pkF"><option value="0"' + (O.saveSop ? '' : ' selected') + '>OFF · only text + questions</option><option value="1"' + (O.saveSop ? ' selected' : '') + '>ON · keep the original file too</option></select></label></div><div class="bar"><button class="btn g" id="pkO">💾 Save settings</button></div><p class="note">Managers / SMEs see only this month\'s set (max ' + (O.maxShow || 30) + ' questions), only between OPEN FROM DAY and OPEN TILL DAY. The full question library is Admin only. Each month: last month\'s questions that were not downloaded stay + NEW QUESTIONS EACH MONTH come in; downloaded questions do not come back until the repeat gap ends.<br>SAVE SOP FILES ON = the original file (up to 3 MB) is stored in the PKT database and can be downloaded from the SOP list.</p></div>' +
      '<div class="card"><h5>💾 BACKUP IN CONTROL ROOM · 2 YEARS</h5><p class="mut">' + (meta ? 'Last backup: ' + esc(nice(meta.at.slice(0, 10))) + ' ' + esc(meta.at.slice(11, 16)) + ' UTC · ' + (meta.total || 0) + ' questions · ' + Object.keys(meta.procs || {}).length + ' processes · ' + (meta.sets || 0) + ' monthly sets' : 'No backup yet.') + '</p><div class="bar"><button class="btn o" id="pkBk">💾 Backup now</button><button class="btn" id="pkXl">⬇ Excel from backup</button></div><p class="note">Every question (picked or not) and every monthly PKT set with its full questions is copied here once a day when the Control Room opens. Sets older than 24 months are removed.</p></div></div>' +
      '<div class="card"><h5>🔐 ACCESS MATRIX · WHO OPENS WHICH PROCESS · WHAT THEY CAN DO</h5><div class="bar"><input class="inpt" id="amQ" placeholder="🔍 Search name / MSID" style="flex:1 1 200px"><select class="inpt" id="amR"><option value="">All roles</option><option>Manager</option><option>SME</option></select></div><div class="tbox" style="max-height:60vh"><table><thead><tr><th>PERSON</th><th>ROLE</th><th>PROCESSES (click to open / close)</th><th>CAN DO</th><th></th></tr></thead><tbody id="amT"></tbody></table></div><p class="note">PROCESSES = which process tiles this person sees. CAN DO: UPLOAD = add / remove SOPs · QUESTIONS = edit / delete questions in the question library · STATES = state rules · PICK = monthly pick + ticks · DOWNLOAD = Word / Excel · ANSWERS = can see the correct answers. Press 💾 on the row to save.</p></div>' +
      '<div class="card"><h5>👥 ADD MANAGERS / SMEs FROM OTHER PROJECTS</h5><div class="bar"><select class="inpt" id="pkFrom" style="min-width:240px"><option value="">Choose a project…</option>' + live().filter(t => t.id !== id).map(t => '<option value="' + esc(t.id) + '">' + esc(t.name) + '</option>').join('') + '</select><button class="btn" id="pkLoad">Load people</button></div><div id="pkPeople"></div></div>';
    B().onclick = onClick; B().onchange = (e) => { const i = e.target.dataset.nm; if (i != null) P[+i].name = e.target.value; };
    amDraw(); $('#amQ').oninput = amDraw; $('#amR').onchange = amDraw;
    B().oninput = B().onchange;
  };
  const PERMK = ['upload', 'bank', 'states', 'pick', 'download', 'answers'];
  const PERML = { bank: 'QUESTIONS' }; /* key stays 'bank' on the PKT server; only the label is official */
  const amDraw = () => {
    const q = ($('#amQ') || {}).value ? $('#amQ').value.toLowerCase() : '', r = ($('#amR') || {}).value || '';
    $('#amT').innerHTML = U.filter(u => u.role !== 'Admin' && (!r || u.role === r) && (!q || (u.name + ' ' + u.msid).toLowerCase().includes(q))).map(u => '<tr><td><b>' + esc(u.name) + '</b><br><span class="mut">' + esc(u.msid) + (u.active ? '' : ' · OFF') + '</span></td><td>' + esc(u.role) + '</td><td style="white-space:normal;min-width:320px;max-width:560px;line-height:2">' + P.map(p => '<button class="tg' + (u.procs.includes(p.id) ? ' on' : '') + '" data-ap="' + esc(u.msid) + '|' + esc(p.id) + '" title="' + esc(p.name) + '" style="margin:2px">' + esc(p.name.length > 14 ? p.name.slice(0, 13) + '…' : p.name) + '</button>').join('') + '</td><td style="white-space:normal;min-width:260px;max-width:400px;line-height:2">' + PERMK.map(k => '<button class="tg' + (u.perms && u.perms[k] ? ' on' : '') + '" data-pm="' + esc(u.msid) + '|' + k + '" style="margin:2px">' + (PERML[k] || k.toUpperCase()) + '</button>').join('') + '</td><td><button class="btn g" data-as="' + esc(u.msid) + '">💾</button></td></tr>').join('') || '<tr><td colspan="5" class="mut">Nobody found.</td></tr>';
  };
  const onClick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ap) { const [m, pid] = b.dataset.ap.split('|'); const u = U.find(x => x.msid === m); u.procs = u.procs.includes(pid) ? u.procs.filter(x => x !== pid) : u.procs.concat(pid); b.classList.toggle('on'); return; }
    if (b.dataset.pm) { const [m, k] = b.dataset.pm.split('|'); const u = U.find(x => x.msid === m); u.perms = Object.assign({}, u.perms); u.perms[k] = !u.perms[k]; b.classList.toggle('on'); return; }
    if (b.dataset.as) { const u = U.find(x => x.msid === b.dataset.as); return busy(b, async () => { await call(id, 'saveUser', { user: u, old: u.msid }); toast('Saved · ' + u.name + ' · ' + u.procs.length + ' process'); }); }
    if (b.dataset.on != null) { const p = P[+b.dataset.on]; p.on = !p.on; return draw(); }
    if (b.dataset.ic != null) return pickIcon(P[+b.dataset.ic], draw);
    if (b.dataset.st != null) return pickStates(P[+b.dataset.st], draw);
    if (b.dataset.tm != null) return editTeam(id, P[+b.dataset.tm], U, async () => { await cpPkt(id); });
    if (b.dataset.rm != null) { P.splice(+b.dataset.rm, 1); return draw(); }
    if (b.id === 'pkAdd') { let n = P.length + 1, nid; do { nid = 'P' + String(n++).padStart(2, '0'); } while (P.some(p => p.id === nid)); P.push({ id: nid, name: 'Process ' + (P.length + 1), on: true, icon: 'database', states: 'ALL' }); return draw(); }
    if (b.id === 'pkSave') return busy(b, async () => { await call(id, 'saveProcs', { procs: P.map(p => ({ id: p.id, name: p.name, on: p.on, icon: p.icon, states: p.states })) }); toast('Processes saved'); await cpPkt(id); });
    if (b.id === 'pkO') return busy(b, async () => { await call(id, 'setOpts', { perMonth: +$('#pkN').value, gapMonths: +$('#pkG').value, maxPerSop: +$('#pkM').value, maxShow: +$('#pkX').value, newPerMonth: +$('#pkW').value, winFrom: +$('#pkA').value, winTo: +$('#pkB').value, saveSop: $('#pkF').value === '1' }); toast('PKT settings saved'); });
    if (b.id === 'pkBk') return busy(b, async () => { const r = await pktBackup(id); toast('PKT backup: ' + r.total + ' questions · ' + r.sets + ' monthly sets'); await cpPkt(id); });
    if (b.id === 'pkXl') return busy(b, () => pktExcel(id));
    if (b.id === 'pkLoad') return busy(b, () => loadPeople(id, $('#pkFrom').value, U, P));
  };
  draw();
}
function pickIcon(p, done) {
  const names = window.PKT_ICONS ? Object.keys(window.PKT_ICONS) : [];
  if (!names.length) return toast('Icons could not be loaded from the PKT link. Check the tool link in LINK & KEY.', true);
  const m = modal('<h3>Choose an icon · ' + esc(p.name) + '<button class="btn gh x" data-x>✕</button></h3><input class="inpt" id="icQ" placeholder="Search icon…" style="margin-bottom:10px;width:100%"><div id="icG" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:8px;max-height:60vh;overflow:auto"></div>');
  const g = $('#icG', m);
  const paint = (q) => { g.innerHTML = names.filter(n => !q || n.includes(q)).map(n => '<button class="btn' + (n === p.icon ? ' g' : ' gh') + '" data-n="' + n + '" style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 4px;font-size:11px">' + pkIc(n, 26) + esc(n) + '</button>').join(''); };
  paint(''); $('#icQ', m).oninput = (e) => paint(e.target.value.toLowerCase());
  g.onclick = (e) => { const b = e.target.closest('[data-n]'); if (!b) return; p.icon = b.dataset.n; m.remove(); done(); toast('Icon set — press 💾 Save processes'); };
}
function pickStates(p, done) {
  let set = new Set(p.states === 'ALL' ? PK_ST : p.states);
  const m = modal('<h3>States for ' + esc(p.name) + '<button class="btn gh x" data-x>✕</button></h3><div class="bar"><button class="btn" id="stA">All</button><button class="btn" id="stN">None</button><span class="mut" id="stC"></span></div><div id="stG" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px;margin:10px 0"></div><div class="bar"><button class="btn g" id="stOk">✓ Use these states</button></div><p class="note">Only these states are clickable on this process\'s map. Others show grey.</p>');
  const paint = () => { $('#stG', m).innerHTML = PK_ST.map(s => '<button class="tg' + (set.has(s) ? ' on' : '') + '" data-s="' + s + '">' + s + '</button>').join(''); $('#stC', m).textContent = set.size + ' / 51 on'; };
  paint();
  m.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) { set.has(b.dataset.s) ? set.delete(b.dataset.s) : set.add(b.dataset.s); paint(); } if (b.id === 'stA') { set = new Set(PK_ST); paint(); } if (b.id === 'stN') { set = new Set(); paint(); } if (b.id === 'stOk') { p.states = set.size === PK_ST.length ? 'ALL' : [...set]; m.remove(); done(); toast('States set — press 💾 Save processes'); } });
}
function editTeam(id, p, U, done) {
  const ppl = U.filter(u => u.role !== 'Admin');
  const on = new Set(ppl.filter(u => u.procs.includes(p.id)).map(u => u.msid));
  const m = modal('<h3>👥 Team · ' + esc(p.name) + '<button class="btn gh x" data-x>✕</button></h3><p class="note">Tick the Managers and SMEs who work on this process (2 Managers + 2 SMEs or any number). Add new people in 👥 USERS or below with "From other projects".</p><div class="tbox" style="max-height:55vh"><table><thead><tr><th></th><th>NAME</th><th>MSID</th><th>ROLE</th></tr></thead><tbody>' + ppl.map(u => '<tr><td><input type="checkbox" data-u="' + esc(u.msid) + '"' + (on.has(u.msid) ? ' checked' : '') + '></td><td><b>' + esc(u.name) + '</b></td><td>' + esc(u.msid) + '</td><td>' + esc(u.role) + '</td></tr>').join('') + '</tbody></table></div><div class="bar"><button class="btn g" id="tmOk">💾 Save team</button></div>');
  $('#tmOk', m).onclick = (e) => busy(e.target, async () => { const ms = $$('[data-u]', m).filter(c => c.checked).map(c => c.dataset.u); await call(id, 'setTeam', { proc: p.id, msids: ms }); m.remove(); toast('Team saved · ' + p.name); done(); });
}
async function loadPeople(id, from, U, P) {
  if (!from) return toast('Choose a project first', true);
  const list = await call(from, 'users'); const have = new Set(U.map(u => u.msid));
  const pick = list.filter(u => /manager|sme|lead/i.test(u.role) && !have.has(u.msid));
  const box = $('#pkPeople');
  if (!pick.length) { box.innerHTML = '<p class="mut">No new Managers / SMEs in that project.</p>'; return; }
  box.innerHTML = '<div class="tbox" style="max-height:40vh;margin-top:10px"><table><thead><tr><th></th><th>NAME</th><th>MSID</th><th>EMP ID</th><th>ROLE THERE</th><th>ROLE IN PKT</th></tr></thead><tbody>' + pick.map((u, i) => '<tr><td><input type="checkbox" data-pi="' + i + '"></td><td><b>' + esc(u.name) + '</b></td><td>' + esc(u.msid) + '</td><td>' + esc(u.id || '') + '</td><td class="mut">' + esc(u.role) + '</td><td><select class="inpt" data-pr="' + i + '"><option' + (/manager/i.test(u.role) ? ' selected' : '') + '>Manager</option><option' + (/manager/i.test(u.role) ? '' : ' selected') + '>SME</option></select></td></tr>').join('') + '</tbody></table></div><div class="bar"><label class="mut">Give access to <select class="inpt" id="pkTo"><option value="">no process yet</option>' + P.map(p => '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>').join('') + '</select></label><button class="btn g" id="pkAddP">➕ Add ticked people to PKT</button></div>';
  $('#pkAddP').onclick = (e) => busy(e.target, async () => {
    const to = $('#pkTo').value; let n = 0;
    for (const c of $$('[data-pi]', box)) { if (!c.checked) continue; const u = pick[+c.dataset.pi]; const role = $('[data-pr="' + c.dataset.pi + '"]', box).value; await call(id, 'saveUser', { isNew: true, user: { name: u.name, msid: u.msid, id: u.id || '', role, active: true, procs: to ? [to] : [] } }); n++; }
    toast(n + ' people added to PKT · first password = ' + ((S.info[id] || {}).firstPw || 'Pkt@3807')); await cpPkt(id);
  });
}
async function pktBackup(id) {
  const d = await call(id, 'procs'); const keys = (await api('pktKeys', { id })).map(x => x.k); const keep = new Set(['meta']);
  const meta = { at: new Date().toISOString(), procs: {}, total: 0, sets: 0 };
  const from = (() => { const x = new Date(); x.setUTCMonth(x.getUTCMonth() - 24); return x.toISOString().slice(0, 7); })();
  for (const p of d.procs) {
    let pg = 0, pages = 1, total = 0;
    while (pg < pages) { const r = await call(id, 'exportQ', { proc: p.id, page: pg }); pages = r.pages; total = r.total; if (r.qs.length) { await api('pktPut', { id, k: 'q:' + p.id + ':' + pg, v: r.qs }); keep.add('q:' + p.id + ':' + pg); } pg++; if (!pages) break; }
    const sets = (await call(id, 'exportSets', { proc: p.id, from }))[p.id];
    if (sets) for (const m of Object.keys(sets.months)) { await api('pktPut', { id, k: 'set:' + p.id + ':' + m, v: sets.months[m] }); keep.add('set:' + p.id + ':' + m); meta.sets++; }
    meta.procs[p.id] = { name: p.name, total, pages }; meta.total += total;
  }
  const old = keys.filter(k => !keep.has(k) && (k.startsWith('q:') || (k.startsWith('set:') && k.slice(-7) < from)));
  if (old.length) await api('pktDel', { id, ks: old });
  await api('pktPut', { id, k: 'meta', v: meta }); ss('cr_pktbk_' + id, S.today);
  return meta;
}
async function pktAuto(id) { if (ss('cr_pktbk_' + id) === S.today) return; try { await pktBackup(id); } catch (e) { /* next time */ } }
async function pktExcel(id) {
  const meta = await api('pktGet', { id, k: 'meta' }); if (!meta) return toast('No backup yet', true);
  const rows = [['Process', 'Q ID', 'Question', 'A', 'B', 'C', 'D', 'Answer', 'Type', 'State', 'Topic', 'Category', 'Used in months', 'Source']];
  for (const pid of Object.keys(meta.procs)) { const pm = meta.procs[pid]; for (let pg = 0; pg < (pm.pages || 0); pg++) { const qs = await api('pktGet', { id, k: 'q:' + pid + ':' + pg }); (qs || []).forEach(q => rows.push([pm.name, q.id, q.q, q.opts[0] || '', q.opts[1] || '', q.opts[2] || '', q.opts[3] || '', 'ABCD'[q.ans] || '', q.type === 'tf' ? 'True/False' : 'MCQ', q.state || '', q.topic, q.cat, (q.used || []).join(', '), q.src])); } }
  download(xlsx([{ name: 'PKT Questions', rows }]), 'PKT_Backup_' + S.today + '.xlsx');
}
})();

/* ================= 🎯 SCORE CARD (poora control: employees, hierarchy, managers, teams, rules) =================
   Sirf projects ke liye jinki info me sc:1 hai (SCORE CARD REPORT). Data seedha Score Card ke database me jaata hai. */
const SCT = [['tree', '🌳 HIERARCHY'], ['emps', '👥 EMPLOYEES'], ['mgrs', '🧑‍💼 MANAGERS & LOGIN'], ['teams', '🧩 TEAMS / PROCESSES'], ['rules', '📏 RULES & WEIGHTS'], ['logs', '📜 LOGS']];
const SC = { sub: 'tree', q: '', team: '', D: null };
const SCF = [['name', 'NAME'], ['emp', 'EMP ID'], ['msid', 'MSID'], ['opid', 'OPID'], ['email', 'MAIL'], ['phone', 'PHONE'], ['desig', 'DESIGNATION'], ['lvl', 'LEVEL'], ['to', 'REPORTS TO (EMP ID)'], ['proc', 'PROCESS'], ['team', 'TEAM'], ['shift', 'SHIFT'], ['site', 'SITE'], ['doj', 'DOJ'], ['status', 'STATUS'], ['notes', 'NOTES']];
const scTeam = (id) => ((SC.D.teams.find(t => t.id === id)) || {}).name || '— no team —';
const scMgrs = (tid) => SC.D.users.filter(u => u.role === 'Manager' && (u.teams || []).includes(tid));
const scEmp = (id) => SC.D.emps.find(e => e.id === id);
const scSt = (e) => e.status || (e.on === false ? 'Exit' : 'Active');
async function cpSC(id) {
  const D = SC.D = await call(id, 'scAll');
  const active = D.emps.filter(e => scSt(e) !== 'Exit').length;
  B().innerHTML = '<div class="bar">' + SCT.map(([k, l]) => '<button class="cb' + (SC.sub === k ? ' on' : '') + '" data-scs="' + k + '"' + (SC.sub === k ? ' style="border-color:var(--g);color:#03140a;background:var(--g)"' : '') + '>' + l + '</button>').join('') +
    '<span class="mut" style="margin-left:auto">' + D.emps.length + ' employees (' + active + ' active) · ' + D.teams.length + ' teams · ' + D.users.length + ' logins</span></div><div id="scB"></div>';
  B().onclick = (e) => { const b = e.target.closest('[data-scs]'); if (b) { SC.sub = b.dataset.scs; cpSC(id); } };
  B().onchange = null;
  await ({ tree: scTree, emps: scEmps, mgrs: scMgrsTab, teams: scTeams, rules: scRules, logs: scLogs })[SC.sub](id, D);
}
const scB = () => $('#scB');
const scAct = (id, a, p, ok) => busy(null, async () => { await call(id, a, p); if (ok) toast(ok); await cpSC(id); });
const scSel = (arr, sel, none) => (none != null ? '<option value="">' + esc(none) + '</option>' : '') + arr.map(([v, l]) => '<option value="' + esc(v) + '"' + (v === sel ? ' selected' : '') + '>' + esc(l) + '</option>').join('');

/* ---- hierarchy: Manager(s) -> Team -> Employees (reports-to bhi) ---- */
function scTree(id, D) {
  const byTeam = {}; D.emps.forEach(e => (byTeam[e.team || ''] = byTeam[e.team || ''] || []).push(e));
  const eRow = (e, d) => '<tr><td style="padding-left:' + (10 + d * 18) + 'px"><span class="mut">└ </span><b>' + esc(e.name) + '</b></td><td>' + esc(e.emp) + '</td><td>' + esc(e.msid || '') + '</td><td>' + esc(e.opid || '') + '</td><td>' + esc(e.desig || '') + '</td><td>' + esc(e.proc || '') + '</td><td>' + esc((scEmp(e.to) || {}).name || '') + '</td><td><span class="pc ' + (scSt(e) === 'Active' ? 'ok' : scSt(e) === 'Exit' ? 'miss' : 'old') + '">' + scSt(e) + '</span></td><td><button class="btn gh" data-ee="' + esc(e.id) + '">✏</button></td></tr>';
  const rows = [...D.teams].sort((a, b) => a.name.localeCompare(b.name)).concat(byTeam[''] ? [{ id: '', name: '— no team —' }] : []).map(t => {
    const m = t.id ? scMgrs(t.id) : [], E = (byTeam[t.id] || []).sort((a, b) => a.name.localeCompare(b.name));
    return '<tr style="background:#0b1630"><td colspan="9"><b style="color:var(--g)">🧩 ' + esc(t.name) + '</b> &nbsp;<span class="mut">Managers:</span> ' + (m.length ? m.map(u => '<span class="pc ok">' + esc(u.name) + '</span>').join(' ') : '<span class="pc miss">none</span>') + ' <span class="mut">· ' + E.length + ' employees</span>' + (t.id ? ' <button class="btn gh" data-tm="' + esc(t.id) + '">👥 Managers</button>' : '') + '</td></tr>' + E.map(e => eRow(e, 1)).join('');
  }).join('');
  scB().innerHTML = '<div class="card"><h5>🌳 MANAGER → TEAM / PROCESS → EMPLOYEES</h5><div class="tbox" style="max-height:62vh"><table><thead><tr><th>NAME</th><th>EMP ID</th><th>MSID</th><th>OPID</th><th>DESIGNATION</th><th>PROCESS</th><th>REPORTS TO</th><th>STATUS</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div><p class="note">Ek team ke 2 ya zyada manager ho sakte hain (👥 Managers dabao). Employee ka "reports to" EMPLOYEES tab me set hota hai.</p></div>';
  scB().onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ee) scEmpForm(id, scEmp(b.dataset.ee)); if (b.dataset.tm) scTeamForm(id, D.teams.find(t => t.id === b.dataset.tm)); };
}

/* ---- employees ---- */
function scEmps(id, D) {
  const draw = () => {
    const q = SC.q.toLowerCase(); const L = D.emps.filter(e => (!SC.team || (SC.team === '-' ? !e.team : e.team === SC.team)) && (!q || SCF.map(([k]) => k === 'team' ? scTeam(e.team) : k === 'to' ? (scEmp(e.to) || {}).name : e[k]).join(' ').toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name));
    $('#seT').innerHTML = L.map(e => '<tr><td><input type="checkbox" data-sk="' + esc(e.id) + '"></td><td><b>' + esc(e.name) + '</b></td><td>' + esc(e.emp) + '</td><td>' + esc(e.msid || '') + '</td><td>' + esc(e.opid || '') + '</td><td>' + esc(e.email || '') + '</td><td>' + esc(e.phone || '') + '</td><td>' + esc(e.desig || '') + '</td><td>' + esc(e.lvl || '') + '</td><td>' + esc((scEmp(e.to) || {}).name || '') + '</td><td>' + esc(e.proc || '') + '</td><td>' + esc(scTeam(e.team)) + '<br><span class="mut">' + esc(scMgrs(e.team).map(u => u.name).join(', ')) + '</span></td><td>' + esc(e.shift || '') + '</td><td>' + esc(e.site || '') + '</td><td>' + esc(e.doj || '') + '</td><td><span class="pc ' + (scSt(e) === 'Active' ? 'ok' : scSt(e) === 'Exit' ? 'miss' : 'old') + '">' + scSt(e) + '</span></td><td>' + ((D.recs[e.id] || {}).n || 0) + '</td><td style="white-space:nowrap"><button class="btn gh" data-ee="' + esc(e.id) + '">✏</button> <button class="btn r" data-ed="' + esc(e.id) + '">🗑</button></td></tr>').join('') || '<tr><td colspan="18" class="mut">No employees.</td></tr>';
  };
  scB().innerHTML = '<div class="card"><h5>👥 EMPLOYEES · FULL DETAILS</h5><div class="bar"><input class="inpt" id="seQ" placeholder="🔍 Search anything (name / EMP ID / MSID / OPID / mail …)" value="' + esc(SC.q) + '" style="flex:1 1 240px"><select class="inpt" id="seTm">' + scSel(D.teams.map(t => [t.id, t.name]).concat([['-', '— no team —']]), SC.team, 'All teams') + '</select><button class="btn g" id="seAdd">➕ Add employee</button><button class="btn" id="seMv">➡ Move selected to team</button><button class="btn" id="seImp">📥 Paste from Excel</button><button class="btn" id="seXl">⬇ Excel</button></div><div class="tbox" style="max-height:58vh"><table><thead><tr><th></th><th>NAME</th><th>EMP ID</th><th>MSID</th><th>OPID</th><th>MAIL</th><th>PHONE</th><th>DESIGNATION</th><th>LEVEL</th><th>REPORTS TO</th><th>PROCESS</th><th>TEAM / MANAGER</th><th>SHIFT</th><th>SITE</th><th>DOJ</th><th>STATUS</th><th>MONTHS</th><th></th></tr></thead><tbody id="seT"></tbody></table></div></div>';
  draw();
  $('#seQ').oninput = (e) => { SC.q = e.target.value; draw(); }; $('#seTm').onchange = (e) => { SC.team = e.target.value; draw(); };
  $('#seAdd').onclick = () => scEmpForm(id, null);
  $('#seImp').onclick = () => scImport(id);
  $('#seMv').onclick = () => { const ids = [...scB().querySelectorAll('[data-sk]:checked')].map(x => x.dataset.sk); if (!ids.length) return toast('Tick the employees first.', true); const m = modal('<h3>➡ Move ' + ids.length + ' employees<button class="btn gh x" data-x>✕</button></h3><label>TEAM<select class="inpt" id="mvT">' + scSel(D.teams.map(t => [t.id, t.name]), '', '— no team —') + '</select></label><div class="bar"><button class="btn g" id="mvG">Move</button></div>', 'sm'); $('#mvG', m).onclick = () => { const tm = $('#mvT', m).value; m.remove(); scAct(id, 'scEmpMove', { ids, team: tm }, 'Moved'); }; };
  $('#seXl').onclick = () => download(xlsx([{ name: 'Employees', rows: [SCF.map(f => f[1])].concat(D.emps.map(e => SCF.map(([k]) => k === 'team' ? scTeam(e.team).replace('— no team —', '') : k === 'to' ? ((scEmp(e.to) || {}).emp || '') : k === 'status' ? scSt(e) : (e[k] || '')))) }]), 'ScoreCard_Employees_' + S.today + '.xlsx');
  scB().onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ee) return scEmpForm(id, scEmp(b.dataset.ee)); if (b.dataset.ed) { const x = scEmp(b.dataset.ed); if (confirm('Delete ' + x.name + ' (' + x.emp + ')?\nAll ' + ((D.recs[x.id] || {}).n || 0) + ' saved months of this employee will also be deleted.\n(Tip: set STATUS = Exit to keep the history.)')) scAct(id, 'scEmpDel', { id: x.id }, 'Deleted'); } };
}
function scEmpForm(id, e) {
  const D = SC.D, isNew = !e; e = e || { status: 'Active', team: SC.team && SC.team !== '-' ? SC.team : '' };
  const inp = (k, l, t) => '<label>' + l + '<input class="inpt" ' + (t ? 'type="' + t + '" ' : '') + 'data-f="' + k + '" value="' + esc(e[k] || '') + '"></label>';
  const m = modal('<h3>' + (isNew ? '➕ Add employee' : '✏ ' + esc(e.name)) + '<button class="btn gh x" data-x>✕</button></h3><div class="mg">' + inp('name', 'NAME') + inp('emp', 'EMP ID') + inp('msid', 'MSID') + inp('opid', 'OPID') + inp('email', 'MAIL') + inp('phone', 'PHONE') + inp('desig', 'DESIGNATION') + inp('lvl', 'LEVEL (Manager / SME / Associate …)') + '<label>REPORTS TO<select class="inpt" data-f="to">' + scSel(D.emps.filter(x => x.id !== e.id && scSt(x) !== 'Exit').sort((a, b) => a.name.localeCompare(b.name)).map(x => [x.id, x.name + ' · ' + x.emp]), e.to || '', '— none —') + '</select></label>' + inp('proc', 'PROCESS') + '<label>TEAM (manager comes from team)<select class="inpt" data-f="team">' + scSel(D.teams.map(t => [t.id, t.name + ' — ' + (scMgrs(t.id).map(u => u.name).join(' + ') || 'no manager')]), e.team || '', '— no team —') + '</select></label>' + inp('shift', 'SHIFT') + inp('site', 'SITE') + inp('doj', 'DATE OF JOINING', 'date') + '<label>STATUS<select class="inpt" data-f="status">' + scSel(['Active', 'Leave', 'Exit'].map(x => [x, x]), scSt(e)) + '</select></label></div><label>NOTES<textarea class="inpt" data-f="notes" rows="2" style="width:100%">' + esc(e.notes || '') + '</textarea></label><div class="merr" id="seErr"></div><div class="bar"><button class="btn g" id="seSv">💾 Save</button><button class="btn gh" data-x>Cancel</button></div>');
  $('#seSv', m).onclick = (ev) => busy(ev.target, async () => {
    const x = { id: e.id }; m.querySelectorAll('[data-f]').forEach(f => x[f.dataset.f] = f.value);
    try { await call(id, 'scEmpSave', { emp: x }); m.remove(); toast('Saved · ' + x.name); cpSC(id); } catch (er) { $('#seErr', m).textContent = er.message; }
  });
}
function scImport(id) {
  const m = modal('<h3>📥 Paste employees from Excel<button class="btn gh x" data-x>✕</button></h3><p class="note">Excel me header row ke saath copy karo. Headers: NAME, EMP ID, MSID, OPID, MAIL, PHONE, DESIGNATION, LEVEL, REPORTS TO, PROCESS, TEAM (naam), SHIFT, SITE, DOJ, STATUS. Naya team naam ho to team khud ban jayegi.</p><textarea class="inpt" id="imT" rows="10" style="width:100%"></textarea><label>MODE<select class="inpt" id="imM"><option value="upd">Update matching EMP IDs + add new</option><option value="new">Add new only</option></select></label><div class="merr" id="imE"></div><div class="bar"><button class="btn g" id="imG">Import</button></div>');
  const al = { name: ['name', 'employeename'], emp: ['empid', 'employeeid', 'emp', 'empno'], msid: ['msid'], opid: ['opid'], email: ['mail', 'email', 'emailid'], phone: ['phone', 'mobile', 'contact'], desig: ['designation', 'title', 'role'], lvl: ['level'], to: ['reportsto', 'reportsto(empid)', 'manager', 'reportingto'], proc: ['process'], team: ['team', 'teamprocess'], shift: ['shift'], site: ['site', 'location'], doj: ['doj', 'dateofjoining'], status: ['status'], notes: ['notes', 'remarks'] };
  $('#imG', m).onclick = (ev) => busy(ev.target, async () => {
    const L = $('#imT', m).value.split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.trim()).map(l => l.split('\t'));
    if (L.length < 2) return ($('#imE', m).textContent = 'Paste the header row and at least one employee.');
    const hk = L[0].map(h => { const x = h.toLowerCase().replace(/[^a-z()]/g, ''); return Object.keys(al).find(k => al[k].includes(x)) || ''; });
    if (!hk.includes('emp') || !hk.includes('name')) return ($('#imE', m).textContent = 'Headers NAME and EMP ID are needed.');
    const rows = L.slice(1).map(r => { const o = {}; hk.forEach((k, i) => { if (k) o[k] = (r[i] || '').trim(); }); return o; });
    const r = await call(id, 'scEmpBulk', { rows, mode: $('#imM', m).value }); m.remove();
    toast(r.add + ' added · ' + r.upd + ' updated · ' + r.skip + ' skipped' + (r.bad.length ? ' · ' + r.bad.length + ' errors' : ''), !!r.bad.length); if (r.bad.length) alert(r.bad.join('\n')); cpSC(id);
  });
}

/* ---- managers / login ---- */
function scMgrsTab(id, D) {
  scB().innerHTML = '<div class="card"><h5>🧑‍💼 MANAGERS & LOGIN</h5><div class="bar"><button class="btn g" id="suAdd">➕ Add manager / user</button><span class="mut">Admin (tum) ka login yaha nahi dikhta — Score Card pe sirf apna ID + password dalo, naam select mat karo.</span></div><div class="tbox" style="max-height:60vh"><table><thead><tr><th>NAME</th><th>LOGIN ID</th><th>ROLE</th><th>TEAMS</th><th>ACCESS TILL</th><th>RIGHTS</th><th>PASSWORD</th><th>STATUS</th><th></th></tr></thead><tbody>' + D.users.map(u => '<tr><td><b>' + esc(u.name) + '</b>' + (u.full && u.full !== u.name ? '<br><span class="mut">' + esc(u.full) + '</span>' : '') + '</td><td>' + esc(u.login) + '</td><td>' + esc(u.role) + '</td><td>' + (u.role === 'Admin' ? 'All' : (u.teams || []).map(t => '<span class="pc old">' + esc(scTeam(t)) + '</span>').join(' ') || '<span class="pc miss">none</span>') + '</td><td>' + esc(u.exp) + '</td><td>' + ['edit', 'upload', 'download', 'delete'].filter(k => (u.perm || {})[k]).join(' · ') + '</td><td>' + (u.pwSet ? '<span class="pc ok">Set</span>' : '<span class="pc miss">None</span>') + '</td><td><button class="tg' + (u.on ? ' on' : '') + '" data-lk="' + esc(u.id) + '">' + (u.on ? 'ACTIVE' : 'LOCKED') + '</button></td><td style="white-space:nowrap"><button class="btn gh" data-ue="' + esc(u.id) + '">✏</button> <button class="btn r" data-ud="' + esc(u.id) + '">🗑</button></td></tr>').join('') + '</tbody></table></div></div>';
  $('#suAdd').onclick = () => scUserForm(id, null);
  scB().onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const u = D.users.find(x => x.id === (b.dataset.lk || b.dataset.ue || b.dataset.ud)); if (!u) return;
    if (b.dataset.ue) return scUserForm(id, u);
    if (b.dataset.lk) return scAct(id, 'scUserSave', { user: Object.assign({}, u, { on: !u.on }) }, u.on ? 'Locked' : 'Unlocked');
    if (b.dataset.ud && confirm('Delete login of ' + u.name + '? Teams, employees and scores stay.')) scAct(id, 'scUserDel', { id: u.id }, 'Deleted'); };
}
function scUserForm(id, u) {
  const D = SC.D, isNew = !u; u = u || { role: 'Manager', teams: [], exp: '2050-12-31', on: true, perm: { edit: true, upload: true, download: true, delete: false } };
  const m = modal('<h3>' + (isNew ? '➕ Add manager / user' : '✏ ' + esc(u.name)) + '<button class="btn gh x" data-x>✕</button></h3><div class="mg"><label>NAME (shown on login ring)<input class="inpt" id="uN" value="' + esc(u.name || '') + '"></label><label>FULL NAME<input class="inpt" id="uF" value="' + esc(u.full || '') + '"></label><label>LOGIN ID<input class="inpt" id="uL" value="' + esc(u.login || '') + '"></label><label>' + (isNew ? 'PASSWORD' : 'NEW PASSWORD (blank = keep)') + '<input class="inpt" id="uP" autocomplete="new-password"></label><label>ROLE<select class="inpt" id="uR">' + scSel(['Manager', 'User', 'Admin'].map(x => [x, x]), u.role) + '</select></label><label>ACCESS TILL<input class="inpt" type="date" id="uX" value="' + esc(u.exp) + '"></label><label>MSID<input class="inpt" id="uM" value="' + esc(u.msid || '') + '"></label><label>MAIL<input class="inpt" id="uE" value="' + esc(u.email || '') + '"></label></div><h5 style="margin:10px 0 4px">TEAMS (ek team ke kai manager ho sakte hain)</h5><div class="bar">' + D.teams.map(t => '<label><input type="checkbox" data-ut="' + esc(t.id) + '"' + ((u.teams || []).includes(t.id) ? ' checked' : '') + '> ' + esc(t.name) + '</label>').join(' ') + '</div><h5 style="margin:10px 0 4px">RIGHTS</h5><div class="bar">' + [['edit', 'Edit scores'], ['upload', 'Upload Excel'], ['download', 'Download'], ['delete', 'Delete a month']].map(([k, l]) => '<label><input type="checkbox" data-up="' + k + '"' + ((u.perm || {})[k] ? ' checked' : '') + '> ' + l + '</label>').join(' ') + '</div><div class="merr" id="uErr"></div><div class="bar"><button class="btn g" id="uSv">💾 Save</button><button class="btn gh" data-x>Cancel</button></div>');
  $('#uSv', m).onclick = (ev) => busy(ev.target, async () => {
    const user = { id: u.id, on: u.on, name: $('#uN', m).value, full: $('#uF', m).value, login: $('#uL', m).value, role: $('#uR', m).value, exp: $('#uX', m).value, msid: $('#uM', m).value, email: $('#uE', m).value, teams: [...m.querySelectorAll('[data-ut]:checked')].map(x => x.dataset.ut), perm: Object.fromEntries([...m.querySelectorAll('[data-up]')].map(x => [x.dataset.up, x.checked])) };
    try { await call(id, 'scUserSave', { user, pw: $('#uP', m).value }); m.remove(); toast('Saved · ' + user.name); cpSC(id); } catch (er) { $('#uErr', m).textContent = er.message; }
  });
}

/* ---- teams ---- */
function scTeams(id, D) {
  scB().innerHTML = '<div class="card"><h5>🧩 TEAMS / PROCESSES</h5><div class="bar"><button class="btn g" id="stAdd">➕ Add team / process</button></div><div class="tbox" style="max-height:60vh"><table><thead><tr><th>TEAM / PROCESS</th><th>MANAGERS</th><th>EMPLOYEES</th><th></th></tr></thead><tbody>' + D.teams.map(t => '<tr><td><b>' + esc(t.name) + '</b></td><td>' + (scMgrs(t.id).map(u => '<span class="pc ok">' + esc(u.name) + '</span>').join(' ') || '<span class="pc miss">none</span>') + '</td><td>' + D.emps.filter(e => e.team === t.id && scSt(e) !== 'Exit').length + '</td><td style="white-space:nowrap"><button class="btn gh" data-te="' + esc(t.id) + '">✏ Edit / Managers</button> <button class="btn r" data-td="' + esc(t.id) + '">🗑</button></td></tr>').join('') + '</tbody></table></div></div>';
  $('#stAdd').onclick = () => scTeamForm(id, null);
  scB().onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const t = D.teams.find(x => x.id === (b.dataset.te || b.dataset.td)); if (!t) return;
    if (b.dataset.te) return scTeamForm(id, t);
    const n = D.emps.filter(x => x.team === t.id).length; let to = '';
    if (n) { const o = prompt('Team "' + t.name + '" has ' + n + ' employees.\nType the exact name of the team to move them to (leave blank = no team):', ''); if (o === null) return; const f = D.teams.find(x => x.id !== t.id && x.name.toLowerCase() === o.trim().toLowerCase()); if (o.trim() && !f) return toast('Team "' + o + '" not found.', true); to = f ? f.id : ''; }
    if (confirm('Delete team ' + t.name + '?')) scAct(id, 'scTeamDel', { id: t.id, to, force: true }, 'Deleted'); };
}
function scTeamForm(id, t) {
  const D = SC.D, cur = t ? scMgrs(t.id).map(u => u.id) : [];
  const m = modal('<h3>' + (t ? '✏ ' + esc(t.name) : '➕ Add team / process') + '<button class="btn gh x" data-x>✕</button></h3><label>TEAM / PROCESS NAME<input class="inpt" id="tN" value="' + esc(t ? t.name : '') + '" style="width:100%"></label><h5 style="margin:10px 0 4px">MANAGERS (2 ya zyada tick kar sakte ho)</h5><div class="bar" style="flex-direction:column;align-items:flex-start">' + D.users.filter(u => u.role === 'Manager').map(u => '<label><input type="checkbox" data-tm2="' + esc(u.id) + '"' + (cur.includes(u.id) ? ' checked' : '') + '> ' + esc(u.name) + ' <span class="mut">(' + esc(u.login) + ')</span></label>').join('') + '</div><div class="merr" id="tErr"></div><div class="bar"><button class="btn g" id="tSv">💾 Save</button><button class="btn gh" data-x>Cancel</button></div>', 'sm');
  $('#tSv', m).onclick = (ev) => busy(ev.target, async () => {
    try { await call(id, 'scTeamSave', { id: t && t.id, name: $('#tN', m).value, mgrs: [...m.querySelectorAll('[data-tm2]:checked')].map(x => x.dataset.tm2) }); m.remove(); toast('Saved'); cpSC(id); } catch (er) { $('#tErr', m).textContent = er.message; }
  });
}

/* ---- rules ---- */
const SCM = { prod: 'Productivity', eff: 'Efficiency', qual: 'Quality', pkt: 'PKT', att: 'Attendance', dam: 'DAM', tp: 'Team Player', pd: 'Personal Development', ai: 'Additional Initiatives', int: 'Integrity & Escalations', bi: 'Bright Ideas' };
function scRules(id, D) {
  const c = D.cfg, N = (k, v, w) => '<input class="inpt" type="number" step="0.01" data-r="' + k + '" value="' + esc(v) + '" style="width:' + (w || 84) + 'px">';
  scB().innerHTML = '<div class="card"><h5>📏 RULES & WEIGHTS</h5><div class="tbox"><table><thead><tr><th>METRIC</th><th>WEIGHT %</th><th>SCORE 5 FROM</th><th>SCORE 4 FROM</th><th>SCORE 3 FROM</th><th>SCORE 2 FROM</th></tr></thead><tbody>' + Object.keys(SCM).map(k => '<tr><td><b>' + SCM[k] + '</b></td><td>' + N('w.' + k, c.w[k]) + '</td>' + (c.bands[k] ? c.bands[k].map((b, i) => '<td>' + N('b.' + k + '.' + i, b) + '</td>').join('') : '<td colspan="4" class="mut">Manager gives score 1–5</td>') + '</tr>').join('') + '</tbody></table></div><div class="mg" style="margin-top:10px">' + [5, 4, 3, 2, 1].map(s => '<label>SCORE ' + s + ' GIVES % OF WEIGHT' + N('s.' + s, Math.round(c.share[s] * 100), 90) + '</label>').join('') + [0, 1, 2, 3].map(i => '<label>RATING CUT ' + (i + 1) + N('c.' + i, c.cuts[i], 90) + '</label>').join('') + '<label>DAM GOAL %' + N('damGoal', c.damGoal) + '</label><label>BRIGHT IDEAS DEFAULT (0 = blank)' + N('biDefault', c.biDefault) + '</label><label>KEEP YEARS' + N('keepYears', c.keepYears) + '</label></div><label style="display:block;margin-top:10px">NEWS LINE (top of Score Card)<textarea class="inpt" id="rN" rows="2" style="width:100%">' + esc(c.news) + '</textarea></label><div class="merr" id="rE"></div><div class="bar"><button class="btn g" id="rSv">💾 Save rules</button><span class="note">Weights must add up to 100. Naya rule naye score cards par lagta hai.</span></div></div>';
  $('#rSv').onclick = (ev) => busy(ev.target, async () => {
    const g = (k) => scB().querySelector('[data-r="' + k + '"]').value, cfg = { w: {}, bands: {}, share: {}, cuts: [0, 1, 2, 3].map(i => g('c.' + i)), damGoal: g('damGoal'), biDefault: g('biDefault'), keepYears: g('keepYears'), news: $('#rN').value };
    Object.keys(SCM).forEach(k => { cfg.w[k] = g('w.' + k); if (c.bands[k]) cfg.bands[k] = [0, 1, 2, 3].map(i => g('b.' + k + '.' + i)); });
    [5, 4, 3, 2, 1].forEach(s => cfg.share[s] = g('s.' + s) / 100);
    try { await call(id, 'scCfgSave', { cfg }); toast('Rules saved'); cpSC(id); } catch (er) { $('#rE').textContent = er.message; }
  });
}
/* ---- logs ---- */
function scLogs(id, D) {
  scB().innerHTML = '<div class="card"><h5>📜 SCORE CARD LOGS (latest 300)</h5><div class="tbox" style="max-height:62vh"><table><thead><tr><th>TIME</th><th>WHO</th><th>ROLE</th><th>ACTION</th><th>DETAIL</th></tr></thead><tbody>' + D.logs.map(l => '<tr><td>' + esc(new Date(l.at).toLocaleString('en-GB')) + '</td><td>' + esc(l.who) + '</td><td>' + esc(l.role) + '</td><td><b>' + esc(l.act) + '</b></td><td>' + esc(l.det) + '</td></tr>').join('') + '</tbody></table></div></div>';
}
