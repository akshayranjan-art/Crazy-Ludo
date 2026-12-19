/* OPTUM · Alpha NextGen Eclipse · TRACKER · main
   Lives in Control Room (/tracker). Same login as the hub. Data in the hub's Neon (trk_* tables). */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Math.round(+n || 0).toLocaleString('en-IN');
  const TK = makeTrk({});
  const DEMO = /[?&]demo\b/.test(location.search) || location.protocol === 'file:';
  const SOLO = /[?&]jarvis\b/.test(location.search);
  const ss = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
  const tokGet = () => { try { return localStorage.getItem('cr_t') || sessionStorage.getItem('cr_t'); } catch (e) { return null; } };
  const tokSet = (t, rem) => { try { localStorage.removeItem('cr_t'); sessionStorage.removeItem('cr_t'); if (t) (rem ? localStorage : sessionStorage).setItem('cr_t', t); } catch (e) {} };
  const A = { t: tokGet(), scr: ss('trk_scr') || 'arena', ver: 0, f: { q: '', site: '', st: '', yr: '' }, sort: ['end', -1], chat: [], busy: {} };
  window.APP = { A, $, $$, esc, fmt, TK, DEMO };

  /* ---------------- server ---------------- */
  let demo = null;
  function demoCore() {
    if (demo) return demo; let D; try { D = JSON.parse(ss('trk_demo') || 'null'); } catch (e) { D = null; } D = D || { rows: {}, set: null, log: [], id: 0 };
    const save = () => { try { ss('trk_demo', JSON.stringify(D)); } catch (e) { /* storage full in demo */ } };
    const R = (k) => (D.rows[k] = D.rows[k] || {});
    const st = {
      all: async (k) => Object.keys(R(k)).map(x => Object.assign({}, R(k)[x], { _k: x })), get: async (k, ks) => { const o = {}; ks.forEach(x => { if (R(k)[x]) o[x] = R(k)[x]; }); return o; },
      put: async (k, l) => { l.forEach(x => { const v = Object.assign({}, x.v); delete v._k; R(k)[x.k] = v; }); save(); }, del: async (k, ks) => { ks.forEach(x => delete R(k)[x]); save(); },
      counts: async () => { const o = {}; Object.keys(D.rows).forEach(k => { o[k] = Object.keys(D.rows[k]).length; }); o.log = D.log.length; return o; },
      getSet: async () => D.set, putSet: async (v) => { D.set = v; save(); },
      log: async (e) => { D.log.unshift(Object.assign({ id: ++D.id, at: new Date().toISOString() }, e)); D.log.length = Math.min(D.log.length, 5000); save(); },
      logs: async (o) => { const day = (a) => new Date(new Date(a).getTime() + 330 * 6e4).toISOString().slice(0, 10); const L = D.log.filter(e => (!o.topic || e.topic === o.topic) && (!o.act || e.act === o.act) && (!o.from || day(e.at) >= o.from) && (!o.to || day(e.at) <= o.to) && (!o.q || JSON.stringify(e).toLowerCase().includes(o.q.toLowerCase()))); return { rows: L.slice(o.page * o.size, o.page * o.size + o.size), total: L.length, page: o.page, size: o.size }; },
      logStats: async () => { const a = {}, t = {}; D.log.forEach(e => { const k = e.topic + '|' + e.act; a[k] = a[k] || { topic: e.topic, act: e.act, n: 0, rows: 0, last: e.at }; a[k].n++; a[k].rows += e.n || 0; if (/MAIL|EXCEL|PPT|REPORT/.test(e.act) && e.tgt) { t[e.tgt] = t[e.tgt] || { tgt: e.tgt, n: 0, last: e.at }; t[e.tgt].n++; } }); return { acts: Object.values(a).sort((x, y) => y.n - x.n), to: Object.values(t).sort((x, y) => y.n - x.n) }; }
    };
    demo = makeTrk(st); return demo;
  }
  async function api(x, p) {
    if (DEMO) { await new Promise(r => setTimeout(r, 30)); if (x === 'hub') return { tools: [], today: [], last: [] }; return JSON.parse(JSON.stringify(await demoCore().run(x, p || {}, 'demo'))); }
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch('/api/x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a: 'trk', p: { t: A.t, x, p: p || {} } }), signal: ctl.signal });
      const j = await r.json(); if (!j.ok) { const e = new Error(j.err || 'Error'); e.code = j.code; throw e; } return j.r;
    } catch (e) { if (e.name === 'AbortError') throw new Error('Server is slow. Please try again.'); throw e; } finally { clearTimeout(tm); }
  }
  APP.api = async (x, p) => { try { return await api(x, p); } catch (e) { if (e.code === 401) { showLogin(e.message); } throw e; } };

  /* ---------------- toast ---------------- */
  function toast(m, err, undo) {
    const d = document.createElement('div'); if (err) d.className = 'e'; d.innerHTML = '<span>' + esc(m) + '</span>' + (undo ? '<button class="btn">↶ UNDO</button>' : '');
    if (undo) d.querySelector('button').onclick = () => { d.remove(); undo(); };
    $('#toast').appendChild(d); setTimeout(() => d.remove(), undo ? 9000 : err ? 6000 : 3200);
  }
  APP.toast = toast;
  APP.busy = async (btn, fn) => { if (btn && btn.disabled) return; if (btn) btn.disabled = true; try { return await fn(); } catch (e) { toast(e.message || 'Error', 1); } finally { if (btn) btn.disabled = false; } };

  /* ---------------- data ---------------- */
  const SITE_NAMES = { BLR: 'Bengaluru', GGN: 'Gurugram', HYD: 'Hyderabad', PUNE: 'Pune', PUN: 'Pune', CHN: 'Chennai', MAA: 'Chennai', NOIDA: 'Noida', NOI: 'Noida', MNL: 'Manila' };
  APP.money = (v) => { const c = (A.set && A.set.cur) || '₹', n = Math.round(+v || 0); if (c === '₹') return n >= 1e7 ? c + (n / 1e7).toFixed(2) + ' Cr' : n >= 1e5 ? c + (n / 1e5).toFixed(2) + ' L' : c + fmt(n); return n >= 1e9 ? c + (n / 1e9).toFixed(2) + ' B' : n >= 1e6 ? c + (n / 1e6).toFixed(2) + ' M' : c + fmt(n); };
  APP.status = (p) => p.status || (p.end ? 'Deployed' : p.start ? 'In progress' : 'Planned');
  APP.stCol = (s) => /deploy|live|done|complete/i.test(s) ? '#22e39a' : /hold|block|delay/i.test(s) ? '#ff4f6d' : /test|uat|soon/i.test(s) ? '#38e1ff' : /progress|dev|wip/i.test(s) ? '#a855f7' : '#ffb020';
  APP.date = (s) => { s = String(s || '').trim(); if (!s) return null; let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s); if (m) return new Date(+m[1], m[2] - 1, +m[3]); m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/.exec(s); if (m) { let a = +m[1], b = +m[2], y = +m[3]; if (y < 100) y += 2000; return a > 12 ? new Date(y, b - 1, a) : new Date(y, a - 1, b); } const d = new Date(s); return isNaN(d) ? null : d; };
  APP.dstr = (s) => { const d = APP.date(s); return d ? d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : (s || ''); };
  function derive() {
    A.T = TK.totals(A.proj);
    A.sites = {}; A.proj.forEach(p => { const k = String(p.loc || '').toUpperCase(); if (k) A.sites[k] = SITE_NAMES[k] || k; }); (A.loc || []).forEach(l => { const k = String(l.code || '').toUpperCase(); if (k && k !== 'ALL' && !/^no$/i.test(String(l.on || '').trim())) A.sites[k] = l.name || SITE_NAMES[k] || k; });
    A.value = (h) => (+h || 0) * (+A.set.rate || 0);
    A.ver++;
  }
  APP.derive = derive;
  async function load() {
    const r = await APP.api('boot'); Object.assign(A, r); derive(); applySet(); paint();
    if (!DEMO) APP.api('hub').then(h => { A.hub = h; A.alive = {}; const on = {}; (h.today || []).forEach(x => { on[x.tool] = 1; }); h.tools.forEach(t => { A.alive[String(t.name).toLowerCase()] = on[t.id] ? 'on' : 'zz'; }); if (A.scr === 'links') go('links', 1); }).catch(() => {});
    APP.api('brain').then(b => { JARVIS.load(b); A.topics = JARVIS.topics(); if (A.scr === 'jarvis') go('jarvis', 1); }).catch(() => {});
  }
  APP.reload = async () => { const r = await APP.api('boot'); Object.assign(A, r); derive(); paint(); };

  /* ---------------- settings → look ---------------- */
  function applySet() {
    const S = A.set; document.body.className = document.body.className.replace(/\bth-\w+/g, '').trim(); if (S.theme && S.theme !== 'neon') document.body.classList.add('th-' + S.theme);
    document.body.classList.toggle('still', !S.motion); document.body.classList.toggle('solo', SOLO);
    if (window.SCN && SCN.ok) SCN.quality(S);
    $('#orb').style.display = S.jarvis.float && !SOLO && A.scr !== 'jarvis' ? '' : 'none';
    lsSet(S.ann);
  }
  APP.applySet = applySet;
  /* loudspeaker: thin strip at the very top, text moves left → right, slow */
  const LS = { x: 130, v: 55, on: false, t: 0 };
  function lsSet(a) { const on = !!(a && a.on && a.text); LS.on = on; $('#ls').classList.toggle('on', on); document.body.classList.toggle('has-ls', on); if (on) { $('#ls span').textContent = a.text; LS.x = 130; } }
  function lsTick(now) { requestAnimationFrame(lsTick); if (!LS.on) return; const dt = LS.t ? Math.min(.1, (now - LS.t) / 1000) : 0; LS.t = now; const sp = $('#ls span'), w = innerWidth; LS.x += LS.v * dt; if (LS.x > w) LS.x = 130 - sp.offsetWidth; sp.style.transform = 'translateX(' + LS.x + 'px)'; }
  requestAnimationFrame(lsTick);

  /* ---------------- screens ---------------- */
  const TITLES = { arena: 'LIVE ARENA', projects: 'PROJECTS · LIST + TIMELINE', links: 'TOOL PORTAL', jarvis: 'JARVIS' };
  const VIEWS = { arena: '#vArena', projects: '#vProj', links: '#vLinks', jarvis: '#vJarvis' };
  function sceneData(n) {
    const S = A.set;
    if (n === 'projects') return { proj: A.proj, list: APP.plist(), set: S };
    if (n === 'links') return { link: APP.linkList(), alive: A.alive || {}, set: S };
    if (n === 'jarvis') return { topics: A.topics || [], set: S };
    return { proj: A.proj, emp: A.emp, link: A.link, loc: A.loc, snap: A.snap, T: A.T, set: S };
  }
  function sceneSig(n) { const S = A.set; return A.ver + '|' + (n === 'arena' ? JSON.stringify(S.arena) + S.rate + S.cur + S.jarvis.name : n === 'projects' ? APP.plist().map(p => p._k).join(',').length + ':' + A.f.q + A.f.site + A.f.st + A.f.yr : n === 'links' ? JSON.stringify(A.alive || {}).length + ':' + (A.lq || '') : (A.topics || []).length + S.jarvis.name); }
  function go(n, quiet) {
    if (!VIEWS[n]) n = 'arena'; A.scr = n; ss('trk_scr', n);
    $$('#dock button').forEach(b => b.classList.toggle('cur', b.dataset.go === n)); $('#ttl').textContent = n === 'arena' ? (A.set.arena.title || TITLES.arena) : TITLES[n];
    $$('.view').forEach(v => v.classList.remove('on')); $(VIEWS[n]).classList.add('on');
    $('#orb').style.display = A.set.jarvis.float && !SOLO && n !== 'jarvis' ? '' : 'none'; if (n === 'jarvis') $('#mini').classList.remove('on');
    APP.screens[n](); if (window.SCN && SCN.ok) SCN.show(n, sceneData(n), sceneSig(n));
    if (!quiet && n === 'jarvis') setTimeout(() => { const i = $('#vJarvis .inp'); if (i) i.focus(); }, 50);
  }
  APP.go = go;
  function paint() { go(A.scr, 1); }
  APP.paint = paint;

  /* ---- LIVE ARENA overlay ---- */
  APP.screens = {};
  APP.screens.arena = function () {
    const T = A.T, S = A.set, cur = S.cur || '₹';
    const k = (c, ic, l, v, pop) => '<div class="kpi" style="--c:' + c + '" data-pop="' + pop + '"><em>' + ic + '</em><small>' + l + '</small><b>' + v + '</b></div>';
    const by = {}; A.proj.forEach(p => { const n = String(p.by || '').trim(); if (n) by[n] = (by[n] || 0) + (+p.annHrs || 0); });
    const lead = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5), lm = Math.max(1, ...lead.map(x => x[1]));
    const rec = A.proj.filter(p => p.end).sort((a, b) => (APP.date(b.end) || 0) - (APP.date(a.end) || 0)).slice(0, 4);
    $('#vArena').innerHTML = '<div class="kpis">' + k('#38e1ff', '🚀', 'PROJECTS', fmt(T.n), 'pal') + k('#ffd24a', '⏱', 'HOURS SAVED / YEAR', fmt(T.hrs), 'cost') + k('#3dff8a', '💰', 'VALUE / YEAR', APP.money(A.value(T.hrs)), 'cost') + k('#ff4fa3', '✅', 'DEPLOYED', fmt(T.live) + ' / ' + fmt(T.n), 'health') + k('#a855f7', '👥', 'PEOPLE', fmt(A.emp.length), 'people') + k('#ff9a2e', '📍', 'SITES', Object.keys(A.sites).length, 'locs') + k('#7fe3ff', '🔗', 'TOOLS', fmt(APP.linkList().length), 'links') + k('#c4b5fd', '📊', 'DECKS', fmt(A.deck.length), 'decks') + '</div>' +
      '<div class="card glass"><h4>🏆 IDEA LEADERS · HOURS SAVED</h4>' + (lead.length ? lead.map((x, i) => '<div class="lb"><i>' + ['🥇', '🥈', '🥉', '🏅', '🏅'][i] + '</i><span>' + esc(x[0]) + '</span><b>' + fmt(x[1]) + 'h</b></div><div class="bar"><i style="width:' + (x[1] / lm * 100) + '%"></i></div>').join('') : '<p class="note">Drop Tracker_Projects.xlsx to fill this.</p>') + '</div>' +
      '<div class="card glass"><h4>🛰 LATEST DEPLOYED</h4>' + (rec.length ? rec.map(p => '<div class="lb" data-proj="' + esc(p._k) + '"><i>✔</i><span>' + esc(p.name || p.seg) + '</span><small class="note">' + esc(APP.dstr(p.end)) + '</small></div>').join('') : '<p class="note">No deployed project yet.</p>') + '</div>';
    if (!A.proj.length && !A.emp.length) $('#vArena').insertAdjacentHTML('afterbegin', '<div class="card glass" style="margin:0 0 10px"><h4>👋 START HERE</h4><p class="note">Drop your Eclipse_Tracker Excel files anywhere on this screen (Tracker_Projects, Presentations, Links, Jarvis_Replies, Jarvis_Brain). Same row again = update, never a copy.</p><button class="btn pri" data-pop="drop">📥 DROP FILES</button></div>');
  };

  /* ---- PROJECTS: list + timeline together, virtual rows (2000+ fine) ---- */
  APP.plist = function () {
    const f = A.f, q = f.q.toLowerCase();
    let L = A.proj.filter(p => (!f.site || String(p.loc).toUpperCase() === f.site) && (!f.st || APP.status(p) === f.st) && (!f.yr || String(p.year || (APP.date(p.start) || { getFullYear: () => '' }).getFullYear()) === f.yr) && (!q || Object.values(p).join(' ').toLowerCase().includes(q)));
    const [k, d] = A.sort; const val = (p) => k === 'start' || k === 'end' ? +(APP.date(p[k]) || 0) : k === 'status' ? APP.status(p) : k === 'value' ? +p.annHrs || 0 : (typeof p[k] === 'number' ? p[k] : String(p[k] || '').toLowerCase());
    return L.slice().sort((a, b) => { const x = val(a), y = val(b); return x < y ? -d : x > y ? d : 0; });
  };
  const COLS = { name: ['PROJECT', 'minmax(200px,2.2fr)'], proc: ['PROCESS', '120px'], loc: ['SITE', '70px'], hod: ['HOD', '110px'], ver: ['VER', '70px'], start: ['START', '108px'], end: ['DEPLOYED', '108px'], annHrs: ['HRS/YR', '78px'], value: ['VALUE', '96px'], users: ['USERS', '60px'], by: ['IDEA BY', '120px'], status: ['STATUS', '108px'], idea: ['IDEA ID', '80px'], seg: ['SEGMENT', '160px'] };
  APP.COLS = COLS;
  APP.screens.projects = function () {
    const v = $('#vProj'), S = A.set.projects, cols = (S.cols || []).filter(c => COLS[c]), L = APP.plist(), f = A.f;
    const sts = [...new Set(A.proj.map(APP.status))], yrs = [...new Set(A.proj.map(p => String(p.year || '')).filter(Boolean))].sort();
    const dates = []; A.proj.forEach(p => { const a = APP.date(p.start), b = APP.date(p.end); if (a) dates.push(+a); if (b) dates.push(+b); });
    const now = Date.now(), t0 = dates.length ? Math.min(...dates) : now - 180 * 864e5, t1 = Math.max(dates.length ? Math.max(...dates) : now, now) + 30 * 864e5, span = t1 - t0;
    const tlOn = S.today !== 0;
    const tpl = cols.map(c => COLS[c][1]).join(' ') + (tlOn ? ' minmax(320px,3fr)' : '');
    const months = []; if (tlOn) { const d = new Date(t0); d.setDate(1); while (+d < t1) { months.push([+d, d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })]); d.setMonth(d.getMonth() + 1); } }
    const step = Math.max(1, Math.ceil(months.length / 12));
    if (!v.firstChild || v._k !== 'p') {
      v._k = 'p';
      v.innerHTML = '<div class="glass"><div class="tb"><input class="inp" id="pQ" placeholder="🔎 Search projects, HOD, idea ID…" style="width:240px"><div class="chips" id="pSite"></div><select class="inp" id="pSt"></select><select class="inp" id="pYr"></select><span class="note" id="pN"></span><span style="flex:1"></span><button class="btn" id="pTl">🗓 TIMELINE</button><button class="btn" id="pCols">☰ COLUMNS</button><button class="btn pri" id="pAdd">＋ NEW PROJECT</button></div><div class="grid" id="pG"><div class="gh" id="pH"></div><div id="pB" style="position:relative"></div></div></div>';
      $('#pQ').oninput = (e) => { A.f.q = e.target.value; clearTimeout(A._pq); A._pq = setTimeout(() => go('projects', 1), 160); };
      $('#pSt').onchange = (e) => { A.f.st = e.target.value; go('projects', 1); }; $('#pYr').onchange = (e) => { A.f.yr = e.target.value; go('projects', 1); };
      $('#pSite').onclick = (e) => { const b = e.target.closest('[data-s]'); if (!b) return; A.f.site = A.f.site === b.dataset.s ? '' : b.dataset.s; go('projects', 1); };
      $('#pH').onclick = (e) => { const c = e.target.closest('[data-c]'); if (!c) return; A.sort = [c.dataset.c, A.sort[0] === c.dataset.c ? -A.sort[1] : 1]; go('projects', 1); };
      $('#pAdd').onclick = () => APP.edit('proj', null);
      $('#pTl').onclick = () => APP.saveSet({ projects: { today: tlOn ? 0 : 1 } });
      $('#pCols').onclick = () => APP.pop('cols');
      $('#pG').onscroll = () => rows();
      $('#pB').onclick = (e) => { const r = e.target.closest('[data-k]'); if (!r) return; const p = A.proj.find(x => x._k === r.dataset.k); A.psel = r.dataset.k; if (window.SCN) SCN.focus(APP.plist().indexOf(p)); rows(1); APP.edit('proj', p); };
    }
    $('#pSite').innerHTML = Object.keys(A.sites).map(s => '<button class="chip' + (f.site === s ? ' on' : '') + '" data-s="' + esc(s) + '">' + esc(s) + ' · ' + A.proj.filter(p => String(p.loc).toUpperCase() === s).length + '</button>').join('');
    $('#pSt').innerHTML = '<option value="">All status</option>' + sts.map(s => '<option' + (f.st === s ? ' selected' : '') + '>' + esc(s) + '</option>').join('');
    $('#pYr').innerHTML = '<option value="">All years</option>' + yrs.map(s => '<option' + (f.yr === s ? ' selected' : '') + '>' + esc(s) + '</option>').join('');
    $('#pN').textContent = L.length + ' of ' + A.proj.length + ' · ' + fmt(L.reduce((a, p) => a + (+p.annHrs || 0), 0)) + ' hrs/yr';
    $('#pTl').classList.toggle('pri', tlOn);
    const G = $('#pG'); G.style.setProperty('--cols', tpl);
    $('#pH').innerHTML = cols.map(c => '<div data-c="' + c + '">' + COLS[c][0] + (A.sort[0] === c ? (A.sort[1] > 0 ? ' ▲' : ' ▼') : '') + '</div>').join('') + (tlOn ? '<div class="tlh">' + months.map((m, i) => i % step ? '' : '<span style="left:' + ((m[0] - t0) / span * 100) + '%">' + m[1] + '</span>').join('') + '</div>' : '');
    const cell = (p, c) => { const v2 = c === 'value' ? (A.set.cur || '₹') + fmt(A.value(p.annHrs)) : c === 'start' || c === 'end' ? APP.dstr(p[c]) : c === 'annHrs' ? fmt(p.annHrs) : c === 'status' ? '<span class="st" style="background:' + APP.stCol(APP.status(p)) + '">' + esc(APP.status(p)) + '</span>' : esc(p[c]);
      if (c === 'name') { const miss = ['loc', 'hod', 'start'].filter(x => !p[x]).length; return '<div title="' + esc(p.name || p.seg) + '"><span class="dot" style="background:' + APP.stCol(APP.status(p)) + '"></span>' + esc(p.name || p.seg || p.proc) + (miss ? '<span class="miss" title="Missing data">⚠' + miss + '</span>' : '') + '</div>'; } return '<div>' + v2 + '</div>'; };
    const tl = (p) => { const a = APP.date(p.start), b = APP.date(p.end); if (!a && !b) return '<div class="tl"><u style="left:' + ((now - t0) / span * 100) + '%"></u></div>'; const x = ((+(a || b)) - t0) / span * 100, w = Math.max(1.2, ((+(b || new Date())) - (+(a || b))) / span * 100), c = APP.stCol(APP.status(p)); return '<div class="tl"><i style="left:' + x + '%;width:' + w + '%;background:' + c + ';color:' + c + (b ? '' : ';background:linear-gradient(90deg,' + c + ',transparent)') + '" title="' + esc(APP.dstr(p.start) + ' → ' + (p.end ? APP.dstr(p.end) : 'in progress')) + '"></i><u style="left:' + ((now - t0) / span * 100) + '%"></u></div>'; };
    const RH = 36; $('#pB').style.height = (L.length * RH) + 'px';
    function rows(force) { const top = G.scrollTop, h = G.clientHeight, a = Math.max(0, Math.floor(top / RH) - 10), b = Math.min(L.length, Math.ceil((top + h) / RH) + 10); if (!force && G._ab === a + ':' + b + ':' + A.ver + L.length) return; G._ab = a + ':' + b + ':' + A.ver + L.length;
      let hs = ''; for (let i = a; i < b; i++) { const p = L[i]; hs += '<div class="gr' + (A.psel === p._k ? ' sel' : '') + '" data-k="' + esc(p._k) + '" style="top:' + (i * RH) + 'px">' + cols.map(c => cell(p, c)).join('') + (tlOn ? tl(p) : '') + '</div>'; }
      $('#pB').innerHTML = hs || '<p class="note" style="padding:14px">No project matches. Clear the filters or drop your tracker Excel.</p>'; }
    G._ab = ''; rows(1); v._rows = rows;
  };

  /* ---- LINKS: tools from Links.xlsx + every tool in Control Room ---- */
  APP.linkList = function () {
    const out = [], seen = new Set();
    (A.link || []).forEach(l => { seen.add(String(l.name).toLowerCase()); out.push(l); });
    ((A.hub && A.hub.tools) || []).forEach(t => { if (!t.url || seen.has(String(t.name).toLowerCase())) return; seen.add(String(t.name).toLowerCase()); out.push({ name: t.name, url: t.url, cat: 'Control Room', city: '', hub: 1 }); });
    const q = String(A.lq || '').toLowerCase(), c = A.lc || '';
    return out.filter(l => (!q || (l.name + ' ' + l.cat + ' ' + l.city).toLowerCase().includes(q)) && (!c || l.cat === c));
  };
  APP.openLink = (l) => { if (!l || !l.url) return toast('This tool has no link yet.', 1); const u = /^https?:|^file:/i.test(l.url) ? l.url : 'https://' + l.url; window.open(u, A.set.links.open === 'same' ? '_self' : '_blank', 'noopener'); APP.api('log', { topic: 'LINKS', act: 'OPEN', tgt: l.name, detail: l.cat || '' }).catch(() => {}); };
  APP.screens.links = function () {
    const v = $('#vLinks'); const all = (A.link || []).concat(((A.hub && A.hub.tools) || []).map(t => ({ cat: 'Control Room' }))); const cats = [...new Set(all.map(l => l.cat).filter(Boolean))];
    if (v._k !== 'l') { v._k = 'l'; v.innerHTML = '<div class="glass"><div class="tb"><input class="inp" id="lQ" placeholder="🔎 Find a tool" style="flex:1"><button class="btn pri" id="lAdd" title="Add tool">＋</button></div><div class="chips" id="lC" style="padding:8px 12px 0"></div><div class="ll" id="lL"></div></div>';
      $('#lQ').oninput = (e) => { A.lq = e.target.value; clearTimeout(A._lq); A._lq = setTimeout(() => go('links', 1), 150); };
      $('#lC').onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) { A.lc = A.lc === b.dataset.c ? '' : b.dataset.c; go('links', 1); } };
      $('#lAdd').onclick = () => APP.edit('link', null);
      $('#lL').onclick = (e) => { const ed = e.target.closest('[data-ed]'); const r = e.target.closest('[data-i]'); if (!r) return; const l = APP.linkList()[+r.dataset.i]; if (ed) { if (l.hub) return toast('This tool comes from Control Room. Edit it there.'); return APP.edit('link', l); } APP.openLink(l); }; }
    $('#lC').innerHTML = cats.map(c => '<button class="chip' + (A.lc === c ? ' on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('');
    const L = APP.linkList(), al = A.alive || {};
    $('#lL').innerHTML = L.map((l, i) => { const s = al[String(l.name).toLowerCase()]; return '<div class="li" data-i="' + i + '"><em>' + (l.hub ? '🛰' : /excel/i.test(l.cat) ? '📗' : /share|point/i.test(l.cat) ? '📁' : '🔗') + '</em><div><b>' + (s ? '<span class="dot" style="background:' + (s === 'on' ? 'var(--ok)' : 'var(--warn)') + '" title="' + (s === 'on' ? 'Active today' : 'Sleeping') + '"></span>' : '') + esc(l.name) + '</b><small>' + esc([l.cat, l.city].filter(Boolean).join(' · ')) + '</small></div>' + (l.hub ? '' : '<button class="btn ghost" data-ed="1" title="Edit">✎</button>') + '</div>'; }).join('') || '<p class="note" style="padding:12px">No tools yet. Drop Links.xlsx (passwords in it are never read or saved).</p>';
  };

  /* ---- JARVIS ---- */
  const QUICK = ['Hours saved', 'How many projects', 'Top projects', 'Tools active today', 'How many people', 'Open report', 'Download excel'];
  function chatHtml(mini) {
    return '<div class="tb"><b style="letter-spacing:.14em;color:var(--a1)">◎ ' + esc(A.set.jarvis.name || 'JARVIS') + '</b><span class="note" id="' + (mini ? 'jmN' : 'jN') + '"></span><span style="flex:1"></span>' + (mini ? '<button class="btn ghost" data-j="out" title="Open outside">⧉</button><button class="btn ghost" data-j="x">✕</button>' : '<select class="inp" id="jT" title="Only this topic" style="max-width:150px"><option value="">All knowledge</option>' + (A.topics || []).map(t => '<option>' + esc(t.t) + '</option>').join('') + '</select><button class="btn ghost" data-j="out" title="Open Jarvis outside (own window)">⧉</button>') + '<button class="btn ghost" data-j="voice" title="Voice on / off">' + (A.set.jarvis.voice ? '🔊' : '🔈') + '</button></div>' +
      '<div class="qk">' + QUICK.map(q => '<button class="chip" data-q="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div><div class="chat"></div><div class="ask"><button class="btn" data-j="mic" title="Speak">🎙</button><input class="inp" placeholder="Ask anything · teach: question = answer"><button class="btn pri" data-j="send">SEND</button></div>';
  }
  function chatPaint(box) { const c = $('.chat', box); if (!c) return; c.innerHTML = A.chat.map(m => '<div class="msg ' + m.w + '">' + esc(m.t) + (m.src ? '<small>📚 ' + esc(m.src) + '</small>' : '') + '</div>').join(''); c.scrollTop = c.scrollHeight; const n = JARVIS.counts(); $$('#jN,#jmN').forEach(e => { e.textContent = (n.brain + n.reply) ? fmt(n.brain) + ' facts · ' + fmt(n.reply) + ' replies' : 'loading brain…'; }); }
  async function say(text, box) {
    text = String(text || '').trim(); if (!text) return; A.chat.push({ w: 'me', t: text });
    const D = { proj: A.proj, emp: A.emp, link: APP.linkList(), sites: A.sites, set: A.set, hub: A.hub };
    const r = JARVIS.ask(text, D, ($('#jT') || {}).value || ''); A.chat.push({ w: 'jv', t: r.text, src: r.src }); if (A.chat.length > 200) A.chat.splice(0, A.chat.length - 200);
    $$('#vJarvis,#mini').forEach(chatPaint); JARVIS.speak(r.text, A.set.jarvis); if (window.SCN) SCN.talk();
    if (r.miss) APP.api('log', { topic: 'JARVIS', act: 'UNKNOWN', tgt: text.slice(0, 120), detail: 'Jarvis had no answer' }).catch(() => {});
    const a = r.act; if (!a) return;
    if (a[0] === 'screen') go(a[1]); else if (a[0] === 'pop') APP.pop(a[1]); else if (a[0] === 'excel') APP.excel(); else if (a[0] === 'ppt') APP.ppt(); else if (a[0] === 'proj') APP.edit('proj', a[1]); else if (a[0] === 'link') APP.openLink(a[1]);
    else if (a[0] === 'teach') { try { await APP.api('put', { kind: 'brain', rows: [a[1]], file: 'Jarvis chat' }); JARVIS.add(a[1]); A.topics = JARVIS.topics(); } catch (e) { toast(e.message, 1); } }
  }
  APP.say = say;
  function chatBind(box, mini) {
    box.onclick = (e) => { const q = e.target.closest('[data-q]'); if (q) return say(q.dataset.q, box); const j = e.target.closest('[data-j]'); if (!j) return; const k = j.dataset.j;
      if (k === 'send') { const i = $('.ask .inp', box); say(i.value, box); i.value = ''; i.focus(); }
      else if (k === 'voice') APP.saveSet({ jarvis: { voice: A.set.jarvis.voice ? 0 : 1 } });
      else if (k === 'mic') JARVIS.listen((t) => say(t, box), (m) => toast(m, 1));
      else if (k === 'out') { window.open(location.pathname + '?jarvis=1' + (DEMO ? '&demo=1' : ''), 'eclipseJarvis', 'width=440,height=700'); if (mini) box.classList.remove('on'); }
      else if (k === 'x') box.classList.remove('on'); };
    box.onkeydown = (e) => { if (e.key === 'Enter' && e.target.matches('.ask .inp')) { say(e.target.value, box); e.target.value = ''; } };
  }
  APP.screens.jarvis = function () {
    const v = $('#vJarvis'); if (v._k !== 'j' + (A.topics || []).length + A.set.jarvis.voice + A.set.jarvis.name) { const tp = ($('#jT') || {}).value; v._k = 'j' + (A.topics || []).length + A.set.jarvis.voice + A.set.jarvis.name; v.innerHTML = '<div class="glass">' + chatHtml(0) + '</div>'; chatBind(v, 0); if (tp) $('#jT').value = tp; }
    if (!A.chat.length) A.chat.push({ w: 'jv', t: A.set.jarvis.greet || 'Good day, sir. All systems are online.' }); chatPaint(v);
  };
  /* floating orb: drag anywhere, click = mini chat */
  (function orb() {
    const o = $('#orb'), m = $('#mini'); let d = null; try { const p = JSON.parse(ss('trk_orb') || 'null'); if (p) { o.style.right = p.r + 'px'; o.style.bottom = p.b + 'px'; } } catch (e) {}
    o.onpointerdown = (e) => { d = { x: e.clientX, y: e.clientY, r: parseFloat(getComputedStyle(o).right), b: parseFloat(getComputedStyle(o).bottom), m: 0 }; o.setPointerCapture(e.pointerId); };
    o.onpointermove = (e) => { if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.m = Math.abs(dx) + Math.abs(dy); o.style.right = Math.max(4, Math.min(innerWidth - 70, d.r - dx)) + 'px'; o.style.bottom = Math.max(4, Math.min(innerHeight - 70, d.b - dy)) + 'px'; };
    o.onpointerup = () => { if (!d) return; const moved = d.m > 6; d = null; ss('trk_orb', JSON.stringify({ r: parseFloat(o.style.right) || 22, b: parseFloat(o.style.bottom) || 84 })); if (moved) return;
      if (m.classList.toggle('on')) { m.innerHTML = chatHtml(1); chatBind(m, 1); if (!A.chat.length) A.chat.push({ w: 'jv', t: A.set.jarvis.greet }); chatPaint(m); m.style.right = o.style.right || '22px'; m.style.bottom = (parseFloat(getComputedStyle(o).bottom) + 76) + 'px'; $('.ask .inp', m).focus(); } };
  })();

  /* ---------------- header, clock, keys ---------------- */
  function clock() { const n = new Date(), f = (z) => n.toLocaleTimeString('en-IN', { timeZone: z, hour: '2-digit', minute: '2-digit' }); $('#clock').innerHTML = '<b>' + f('Asia/Kolkata') + '</b> IST · ' + n.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short' }) + '<br>' + f('America/Chicago') + ' CST · ' + f('America/New_York') + ' EST'; }
  setInterval(clock, 15000); clock();
  $('#dock').onclick = (e) => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); };
  document.addEventListener('click', (e) => { const p = e.target.closest('[data-pop]'); if (p) { if (p.dataset.pop === 'links') return go('links'); APP.pop(p.dataset.pop); } const pj = e.target.closest('[data-proj]'); if (pj) APP.edit('proj', A.proj.find(x => x._k === pj.dataset.proj)); });
  $('#bXl').onclick = () => APP.excel(); $('#bPpt').onclick = () => APP.ppt(); $('#bDrop').onclick = () => APP.pop('drop'); $('#bRep').onclick = () => APP.pop('report'); $('#bLog').onclick = () => APP.pop('log'); $('#bSet').onclick = () => APP.pop('settings');
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return APP.pop('pal'); }
    if (e.key === 'Escape') { APP.close && APP.close(); $('#pal').classList.remove('on'); $('#mini').classList.remove('on'); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || $('#modal').classList.contains('on')) return;
    const m = { 1: 'arena', 2: 'projects', 3: 'links', 4: 'jarvis' }[e.key]; if (m) return go(m);
    if (e.key === 'r') APP.pop('report'); if (e.key === 'd') APP.pop('drop'); if (e.key === 'j') go('jarvis');
  });
  /* drag & drop anywhere */
  let dc = 0; addEventListener('dragenter', (e) => { if (![...(e.dataTransfer.types || [])].includes('Files')) return; dc++; $('#dropAll').classList.add('on'); });
  addEventListener('dragleave', () => { if (--dc <= 0) { dc = 0; $('#dropAll').classList.remove('on'); } });
  addEventListener('dragover', (e) => e.preventDefault());
  addEventListener('drop', (e) => { e.preventDefault(); dc = 0; $('#dropAll').classList.remove('on'); const f = [...(e.dataTransfer.files || [])]; if (f.length) APP.importFiles(f); });
  $('#fIn').onchange = (e) => { const f = [...e.target.files]; e.target.value = ''; if (f.length) APP.importFiles(f); };

  /* ---------------- settings save ---------------- */
  APP.saveSet = async (part) => { const old = A.set; A.set = TK.DEF_SET && JSON.parse(JSON.stringify(Object.assign({}, A.set))); const mg = (a, b) => { Object.keys(b).forEach(k => { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k]) mg(a[k], b[k]); else a[k] = b[k]; }); }; mg(A.set, part); A.ver++; applySet(); paint();
    try { A.set = await APP.api('set', { set: part }); applySet(); } catch (e) { A.set = old; applySet(); paint(); toast(e.message, 1); } };

  /* ---------------- login (same as Control Room) ---------------- */
  function showLogin(msg) { $('#login').classList.add('on'); $('#lErr').textContent = msg || ''; $('#lId').value = ss('cr_last') || ''; setTimeout(() => ($('#lId').value ? $('#lPw') : $('#lId')).focus(), 50); }
  $('#lGo').onclick = () => APP.busy($('#lGo'), async () => {
    const r = await fetch('/api/x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ a: 'login', p: { msid: $('#lId').value.trim(), pw: $('#lPw').value, rem: $('#lRem').checked } }) }).then(r => r.json());
    if (!r.ok) { $('#lErr').textContent = r.err; return; } A.t = r.r.t; tokSet(A.t, $('#lRem').checked); ss('cr_last', $('#lId').value.trim()); $('#lPw').value = ''; $('#login').classList.remove('on'); await load();
  });
  $('#lPw').onkeydown = (e) => { if (e.key === 'Enter') $('#lGo').click(); };

  /* ---------------- start ---------------- */
  function start3d() { if (!window.THREE || !window.SCN || SCN.ok) return; if (SCN.init($('#gl'), (it) => APP.picked(it))) { $('#fallback').style.display = 'none'; SCN.quality(A.set || TK.DEF_SET); if (A.set) paint(); } }
  const tip = document.createElement('div'); tip.id = 'tip'; document.body.appendChild(tip);
  const tipTxt = (it) => it.type === 'proj' ? '🚀 ' + (it.p.name || it.p.seg) + ' · ' + (it.p.loc || '') + ' · ' + fmt(it.p.annHrs) + ' h/yr · ' + APP.status(it.p) : it.type === 'group' ? '🏙 ' + it.name + ' · ' + it.items.length + ' projects' : it.type === 'link' ? '🔗 ' + it.l.name + ' · click to open' : it.type === 'jarvis' ? '◎ Talk to Jarvis' : it.type === 'topic' ? '🧠 ' + it.t : '';
  if (window.SCN) SCN.onHover = (it, x, y) => { if (!it) { tip.style.display = 'none'; return; } tip.textContent = tipTxt(it); tip.style.display = 'block'; tip.style.left = Math.min(innerWidth - 320, x + 14) + 'px'; tip.style.top = (y + 14) + 'px'; };
  APP.picked = (it) => { if (it.type === 'proj') APP.edit('proj', it.p); else if (it.type === 'group') APP.pop('group', it); else if (it.type === 'link') APP.openLink(it.l); else if (it.type === 'jarvis') go('jarvis'); else if (it.type === 'topic') { go('jarvis'); setTimeout(() => { const s = $('#jT'); if (s) s.value = it.t; }, 30); } };
  addEventListener('three-ready', start3d); if (window.THREE) start3d();
  addEventListener('DOMContentLoaded', () => {});
  (async () => {
    A.set = JSON.parse(JSON.stringify(TK.DEF_SET)); A.proj = []; A.emp = []; A.loc = []; A.link = []; A.deck = []; A.snap = []; derive();
    if (SOLO) { go('jarvis', 1); }
    if (!DEMO && !A.t) return showLogin();
    try { await load(); } catch (e) { if (e.code !== 401) toast(e.message, 1); }
  })();
})();
