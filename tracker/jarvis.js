/* OPTUM · Alpha NextGen Eclipse · TRACKER · JARVIS
   Knows: your Replies sheet, every Brain topic, live tracker data (projects, people, links, decks, savings)
   and the Control Room (which tools are live today). Talks back (voice), listens (mic), learns ("teach ...="). */
(function () {
  'use strict';
  const low = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  const STOP = new Set('a an the is are was of to in on for and or what who how why when which me my i you your please tell show give do does can kya hai ka ki ke ko se me mein bhai batao bata'.split(' '));
  const toks = (s) => low(s).split(' ').filter(w => w && !STOP.has(w));
  const fmt = (n) => Math.round(n || 0).toLocaleString('en-IN');
  let B = { brain: [], reply: [] }, idx = [], lastQ = '', loaded = false;
  function build() {
    idx = B.brain.map(r => ({ r, t: new Set(toks(r.q + ' ' + (r.kw || '').replace(/,/g, ' '))), q: low(r.q) }));
  }
  function score(qt, it) { let s = 0; qt.forEach(w => { if (it.t.has(w)) s += 2; else for (const x of it.t) { if (x.length > 3 && (x.startsWith(w) || w.startsWith(x))) { s += 1; break; } } }); return s / Math.max(2, Math.sqrt(it.t.size)); }
  function replies(text) {
    const L = low(text);
    for (const r of B.reply) {
      if (/^no$/i.test(String(r.on || '').trim())) continue;
      if (r.after && !low(lastQ).includes(low(r.after))) continue;
      const alts = String(r.say || '').split('|').map(low).filter(Boolean), m = String(r.match || 'CONTAINS').toUpperCase();
      if (alts.some(a => m === 'EXACT' ? L === a : m === 'STARTS' ? L.startsWith(a) : (L === a || (' ' + L + ' ').includes(' ' + a + ' ')))) return r.a;
    }
    return null;
  }
  /* live data answers */
  function data(text, D) {
    const L = low(text), P = D.proj || [], E = D.emp || [], K = D.link || [];
    const site = Object.keys(D.sites || {}).find(s => (' ' + L + ' ').includes(' ' + s.toLowerCase() + ' ') || L.includes(String(D.sites[s]).toLowerCase()));
    const inSite = (p) => !site || String(p.loc).toUpperCase() === site;
    if (/^(open|go to|show) (arena|live)/.test(L)) return { text: 'Opening the Live Arena.', act: ['screen', 'arena'] };
    if (/^(open|go to|show) (projects?|timeline|wall)/.test(L)) return { text: 'Opening Projects.', act: ['screen', 'projects'] };
    if (/^(open|go to|show) (links?|tools?|portal)/.test(L)) return { text: 'Opening the Tool Portal.', act: ['screen', 'links'] };
    if (/^(open|show) (people|employees?|team)/.test(L)) return { text: 'Here is the team.', act: ['pop', 'people'] };
    if (/^(open|show) (decks?|presentations?|ppt list)/.test(L)) return { text: 'Here are the decks.', act: ['pop', 'decks'] };
    if (/^(open|show|make) (report|final report)/.test(L)) return { text: 'Report builder is open.', act: ['pop', 'report'] };
    if (/^(open|show) (settings?|setting)/.test(L)) return { text: 'Settings are open.', act: ['pop', 'settings'] };
    if (/^(open|show) (log|admin log|history)/.test(L)) return { text: 'Admin log is open.', act: ['pop', 'log'] };
    if (/(download|export|give).*(excel|xlsx|sheet)/.test(L)) return { text: 'Preparing the Excel file.', act: ['excel'] };
    if (/(download|export|make|give).*(ppt|powerpoint|slides?|deck)/.test(L)) return { text: 'Building the PowerPoint.', act: ['ppt'] };
    if (/hours? saved|time saved|saving|bach/.test(L)) { const h = P.filter(inSite).reduce((a, p) => a + (+p.annHrs || 0), 0); return { text: (site ? D.sites[site] + ': ' : '') + fmt(h) + ' hours saved a year · ' + (D.set.cur || '₹') + fmt(h * (+D.set.rate || 0)) + ' value at ' + (D.set.cur || '₹') + D.set.rate + ' per hour.' }; }
    if (/(how many|kitne|count|total).*(project|tool)/.test(L) || /^projects?( in| at)?/.test(L)) { const ps = P.filter(inSite); const live = ps.filter(p => p.end).length; return { text: ps.length + ' projects' + (site ? ' in ' + D.sites[site] : '') + ' · ' + live + ' deployed · ' + (ps.length - live) + ' in progress.' }; }
    if (/(how many|kitne|count|total).*(people|employee|member|log)/.test(L)) { const es = E.filter(e => !site || String(e.loc).toUpperCase() === site); return { text: es.length + ' people' + (site ? ' in ' + D.sites[site] : '') + '.' }; }
    if (/(active|live|running|chal).*(today|aaj|now)|tools? (status|health)/.test(L) && D.hub) { const on = (D.hub.today || []).reduce((o, x) => { o[x.tool] = (o[x.tool] || 0) + x.n; return o; }, {}); const names = D.hub.tools.filter(t => on[t.id]).map(t => t.name + ' (' + on[t.id] + ')'); return { text: names.length ? 'Active today: ' + names.join(', ') + '.' : 'No tool activity yet today. All servers are waiting.' }; }
    if (/top|best|highest|sabse/.test(L) && /project|saving|hours/.test(L)) { const t = P.filter(inSite).sort((a, b) => (+b.annHrs || 0) - (+a.annHrs || 0)).slice(0, 5); return { text: 'Top savings: ' + t.map((p, i) => (i + 1) + '. ' + (p.name || p.seg) + ' — ' + fmt(p.annHrs) + 'h').join(' · ') }; }
    /* a project / person / tool by name */
    const qt = toks(text); if (!qt.length) return null;
    const hitP = P.map(p => ({ p, s: qt.filter(w => w.length > 2 && low([p.name, p.seg, p.proc, p.idea].join(' ')).includes(w)).length })).filter(x => x.s).sort((a, b) => b.s - a.s)[0];
    const hitE = E.map(e => ({ e, s: qt.filter(w => w.length > 2 && low([e.name, e.id, e.msid].join(' ')).split(' ').includes(w)).length })).filter(x => x.s).sort((a, b) => b.s - a.s)[0];
    const hitK = K.map(k => ({ k, s: qt.filter(w => w.length > 2 && low(k.name).includes(w)).length })).filter(x => x.s).sort((a, b) => b.s - a.s)[0];
    const best = [hitP && ['p', hitP.s], hitE && ['e', hitE.s], hitK && ['k', hitK.s]].filter(Boolean).sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] >= Math.min(2, qt.length)) {
      if (best[0] === 'p') { const p = hitP.p; return { text: (p.name || p.seg) + ' · ' + (p.loc || '') + ' · ' + (p.ver || '') + ' · HOD ' + (p.hod || '—') + ' · ' + (p.end ? 'deployed ' + p.end : 'started ' + (p.start || '—')) + ' · saves ' + fmt(p.annHrs) + ' hours a year (' + (D.set.cur || '₹') + fmt((+p.annHrs || 0) * (+D.set.rate || 0)) + ').', act: ['proj', p] }; }
      if (best[0] === 'e') { const e = hitE.e; return { text: e.name + ' · ' + (e.role || 'Team member') + ' · ' + (e.loc || '') + (e.proc ? ' · ' + e.proc : '') + (e.skills ? ' · Skills: ' + e.skills : '') + '.' }; }
      if (best[0] === 'k') { const k = hitK.k; return { text: 'Opening ' + k.name + '.', act: ['link', k] }; }
    }
    return null;
  }
  function brain(text, topic) {
    const qt = toks(text); if (!qt.length) return null; const L = low(text);
    let best = null, bs = 0;
    for (const it of idx) { if (topic && it.r.topic !== topic) continue; let s = it.q === L ? 99 : score(qt, it); if (s > bs) { bs = s; best = it.r; } }
    return bs >= 1.1 ? best : null;
  }
  const J = {
    get loaded() { return loaded; },
    load(b) { B = { brain: b.brain || [], reply: b.reply || [] }; build(); loaded = true; },
    add(row) { B.brain.push(row); build(); },
    topics() { const o = {}; B.brain.forEach(r => { o[r.topic || 'General'] = (o[r.topic || 'General'] || 0) + 1; }); return Object.keys(o).sort().map(t => ({ t, n: o[t] })); },
    counts() { return { brain: B.brain.length, reply: B.reply.length }; },
    rows(topic) { return B.brain.filter(r => !topic || r.topic === topic); },
    /* main: answer anything */
    ask(text, D, topic) {
      text = String(text || '').trim(); if (!text) return { text: '' };
      const tm = /^teach[: ]+(.+?)\s*=\s*(.+)$/i.exec(text); if (tm) return { text: 'Learned. Next time you ask "' + tm[1] + '", I will answer that.', act: ['teach', { topic: 'My Notes', q: tm[1], a: tm[2], kw: '' }] };
      if (/^(time|samay|what time)/i.test(text)) return { text: 'India ' + new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }) + ' · US Central ' + new Date().toLocaleTimeString('en-US', { timeZone: 'America/Chicago', hour: '2-digit', minute: '2-digit' }) + '.' };
      if (/^(date|today|aaj kya date)/i.test(text)) return { text: new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '.' };
      const r = replies(text); lastQ = text; if (r) return { text: r };
      const d = data(text, D); if (d) return d;
      const b = brain(text, topic); if (b) return { text: b.a, src: b.topic };
      const m = /^[\d\s+\-*/().%]+$/.test(text) && /\d/.test(text) ? (() => { try { const v = Function('"use strict";return (' + text.replace(/%/g, '/100') + ')')(); return isFinite(v) ? v : null; } catch (e) { return null; } })() : null;
      if (m !== null) return { text: text + ' = ' + (+m.toFixed(6)).toLocaleString('en-IN') };
      return { text: 'I do not know that yet. Teach me: type  teach: your question = the answer', miss: 1 };
    },
    speak(text, set) {
      if (!set.voice || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(text).slice(0, 400)); u.rate = +set.rate || 1; u.pitch = +set.pitch || 1; u.lang = 'en-IN'; const v = speechSynthesis.getVoices().find(v => /en-(IN|GB)/.test(v.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) { /* no voice */ }
    },
    listen(cb, fail) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) { fail('Voice input is not available in this browser.'); return; }
      const r = new SR(); r.lang = 'en-IN'; r.interimResults = false; r.onresult = (e) => cb(e.results[0][0].transcript); r.onerror = (e) => fail('Mic: ' + e.error); r.start();
    }
  };
  window.JARVIS = J;
})();
