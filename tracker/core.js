/* OPTUM · Alpha NextGen Eclipse · TRACKER core
   Same code runs on the server (api/_trk.js) and in the browser demo.
   Data kinds, column names, "no repeat" keys, import merge, settings, admin log. */
function makeTrk(store) {
  'use strict';
  const S = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 400);
  const L = (v) => S(v).toLowerCase();
  const NUM = (v) => { const x = parseFloat(String(v == null ? '' : v).replace(/[,₹$\s%]|hrs?|mins?/gi, '')); return isFinite(x) ? x : 0; };
  const key = (...a) => a.map(x => L(x).replace(/[^a-z0-9]+/g, '')).join('|');

  /* field: [id, Excel header, other names, type] */
  const KINDS = {
    proj: { name: 'Projects', icon: '🚀', key: r => key(r.name || r.seg, r.loc), sheet: 'Tracker', f: [
      ['year', 'Yrs', ['year', 'yr'], 's'], ['proc', 'Process Name', ['process'], 's'], ['idea', 'Idea ID', ['idea no', 'uid'], 's'],
      ['ver', 'Version', [], 's'], ['hod', 'HOD', ['head', 'leader'], 's'], ['loc', 'Location', ['site', 'city'], 's'],
      ['name', 'Category', ['project', 'project name'], 's'], ['seg', 'Segment', [], 's'], ['start', 'Actual Start Date', ['start date', 'start'], 'd'],
      ['end', 'Actual Deployed Date', ['deployed date', 'end date', 'end'], 'd'], ['dev', 'Time to Develop', ['dev time'], 's'],
      ['man', 'Manual (Minutes)', ['manual'], 'n'], ['auto', 'Automation (Minutes)', ['automation'], 'n'], ['save', 'After Implementation Saving', ['saving'], 'n'],
      ['users', 'Total Users', ['users'], 'n'], ['target', 'Target', [], 'n'], ['perDay', 'Per day saving in minutes', ['per day saving'], 'n'],
      ['annMin', 'Annual (240 Days) Saved mits per Claims', ['annual minutes'], 'n'], ['annHrs', 'Annual (240 Days) Saved in Hrs', ['annual hours', 'hours saved'], 'n'],
      ['by', 'Idea Generated', ['idea by'], 's'], ['vendor', 'Tickect Close via Vender management', ['ticket close via vendor management', 'vendor'], 's'],
      ['ppt', 'Project PPT Status', ['ppt status'], 's'], ['status', 'Status', [], 's'], ['prio', 'Priority', [], 's'], ['note', 'Notes', ['remarks'], 's']] },
    emp: { name: 'People', icon: '👥', key: r => key(String(r.id).replace(/^0+/, '')), sheet: 'Employee', f: [
      ['id', 'EMP ID', ['employee id', 'emp no'], 's'], ['name', 'Name', ['employee name'], 's'], ['loc', 'Location', ['site'], 's'],
      ['proc', 'Process', [], 's'], ['msid', 'MSID', [], 's'], ['opid', 'OPID', [], 's'], ['pc', 'Machine Name', ['machine'], 's'],
      ['mail', 'Outlook Mail', ['mail', 'email'], 's'], ['role', 'Role', [], 's'], ['skills', 'Skills', [], 's']] },
    loc: { name: 'Locations', icon: '📍', key: r => key(r.code), sheet: 'Location', f: [
      ['code', 'Location Code', ['code'], 's'], ['name', 'Location Name', ['location'], 's'], ['color', 'Color', ['colour'], 's'], ['on', 'Active (YES/NO)', ['active'], 's']] },
    link: { name: 'Links', icon: '🔗', key: r => key(r.name), sheet: 'Links', f: [
      ['name', 'Name', ['tool'], 's'], ['url', 'URL / Path', ['url', 'link', 'path'], 's'], ['cat', 'Category', [], 's'], ['city', 'City', ['location'], 's'], ['open', 'Open in', [], 's']] },
    deck: { name: 'Decks', icon: '📊', key: r => key(r.project, r.loc, r.ver), sheet: 'INDEX', f: [
      ['uid', 'UID', [], 's'], ['loc', 'Location', [], 's'], ['ver', 'Version', [], 's'], ['project', 'Project', [], 's'], ['nslides', 'Slides', [], 'n']] },
    brain: { name: 'Jarvis Brain', icon: '🧠', key: r => key(r.topic, r.q), sheet: 'Brain', f: [
      ['topic', 'Topic', [], 's'], ['q', 'Question', [], 's'], ['a', 'Answer', [], 'l'], ['kw', 'Keywords (comma)', ['keywords'], 's']] },
    reply: { name: 'Jarvis Replies', icon: '💬', key: r => key(r.say), sheet: 'Replies', f: [
      ['say', 'When I say (use | for OR)', ['when i say', 'question'], 's'], ['a', 'Jarvis replies', ['reply', 'answer'], 'l'],
      ['match', 'Match (EXACT / CONTAINS / STARTS)', ['match'], 's'], ['on', 'Active (YES/NO)', ['active'], 's'], ['after', 'Only after (follow-up of)', ['only after'], 's']] }
  };
  const TOPIC = { proj: 'PROJECTS', emp: 'PEOPLE', loc: 'LOCATIONS', link: 'LINKS', deck: 'DECKS', brain: 'JARVIS', reply: 'JARVIS' };
  const norm = (h) => L(h).replace(/[^a-z0-9]+/g, ' ').trim();
  /* which data is this sheet? (by its header row) */
  function detect(heads) {
    const H = heads.map(norm); let best = null, bs = 0;
    Object.keys(KINDS).forEach(k => {
      const f = KINDS[k].f; let s = 0;
      f.forEach(([, h, al]) => { if ([h].concat(al).some(n => H.includes(norm(n)))) s++; });
      const sc = s / Math.min(f.length, 6);
      if (s >= 2 && sc > bs) { bs = sc; best = k; }
    });
    return best;
  }
  function colMap(kind, heads) {
    const H = heads.map(norm), m = {};
    KINDS[kind].f.forEach(([id, h, al]) => { const i = [h].concat(al).map(norm).map(n => H.indexOf(n)).find(i => i >= 0); if (i !== undefined) m[id] = i; });
    return m;
  }
  function clean(kind, r) {
    const o = {};
    KINDS[kind].f.forEach(([id, , , t]) => { const v = r[id]; o[id] = t === 'n' ? NUM(v) : S(v, t === 'l' ? 4000 : 400); });
    if (kind === 'deck') o.slides = Array.isArray(r.slides) ? r.slides.slice(0, 80).map(s => ({ type: S(s.type, 30), title: S(s.title, 200), pts: (s.pts || []).slice(0, 8).map(x => S(x, 400)).filter(Boolean), notes: S(s.notes, 2000), show: s.show !== false })) : [];
    if (kind === 'proj') { if (!o.annHrs && o.annMin) o.annHrs = Math.round(o.annMin / 60); if (!o.save && o.man) o.save = Math.max(0, o.man - o.auto); }
    if (kind === 'emp') o.id = o.id.replace(/\.0$/, '');
    return o;
  }
  const empty = (v) => v === '' || v === 0 || v == null || (Array.isArray(v) && !v.length);
  const DEF_SET = {
    theme: 'neon', cur: '₹', rate: 400, quality: 'auto', fps: 60, motion: 1, sound: 0,
    arena: { map: 1, towers: 1, ticker: 1, crowd: 1, spin: 1, title: 'LIVE ARENA' },
    projects: { view: 'wall', group: 'auto', today: 1, cols: ['name', 'loc', 'hod', 'ver', 'start', 'end', 'annHrs', 'status'] },
    links: { open: 'new', health: 1, layout: 'hex' },
    jarvis: { name: 'JARVIS', voice: 0, rate: 1, pitch: 1, float: 1, greet: 'Good day, sir. All systems are online.' },
    report: { to: '', cc: '', title: 'Automation Savings Report', note: '' },
    ann: { on: 0, text: '' }
  };
  const merge = (a, b) => { const o = Array.isArray(a) ? a.slice() : Object.assign({}, a); Object.keys(b || {}).forEach(k => { const v = b[k]; o[k] = (v && typeof v === 'object' && !Array.isArray(v) && a && typeof a[k] === 'object') ? merge(a[k], v) : v; }); return o; };
  async function getSet() { return merge(DEF_SET, (await store.getSet()) || {}); }
  function totals(P) {
    const t = { n: P.length, hrs: 0, man: 0, users: 0, live: 0, sites: {} };
    P.forEach(p => { t.hrs += +p.annHrs || 0; t.users += +p.users || 0; if (p.end) t.live++; const s = p.loc || '—'; t.sites[s] = (t.sites[s] || 0) + 1; });
    t.hrs = Math.round(t.hrs); return t;
  }
  const ok = (k) => { if (!KINDS[k]) { const e = new Error('Unknown data type'); e.code = 400; throw e; } return k; };
  const ACT = {
    async boot(p) {
      const [set, proj, emp, loc, link, deck, n, snap] = await Promise.all([getSet(), store.all('proj'), store.all('emp'), store.all('loc'), store.all('link'), store.all('deck'), store.counts(), store.all('snap')]);
      return { set, proj, emp, loc, link, deck, n, snap };
    },
    async brain() { const [brain, reply] = await Promise.all([store.all('brain'), store.all('reply')]); return { brain, reply }; },
    /* import / edit: same key = update, never a second row */
    async put(p, who) {
      const kind = ok(p.kind), K = KINDS[kind];
      const rows = (p.rows || []).slice(0, 5000).map(r => clean(kind, r)).filter(r => K.key(r).replace(/\|/g, ''));
      const seen = {}; const list = []; rows.forEach(r => { const k = K.key(r); if (seen[k] !== undefined) list[seen[k]] = merge(list[seen[k]], r); else { seen[k] = list.length; list.push(r); } });
      const keys = list.map(r => K.key(r)); const old = await store.get(kind, keys);
      let add = 0, upd = 0, same = 0; const out = [];
      list.forEach((r, i) => {
        const k = keys[i], o = old[k];
        if (!o) { add++; out.push({ k, v: r }); return; }
        let v;
        if (p.mode === 'replace' || p.edit) v = Object.assign({}, o, r);
        else { v = Object.assign({}, o); Object.keys(r).forEach(f => { if (!empty(r[f])) v[f] = r[f]; }); }
        if (JSON.stringify(v) === JSON.stringify(o)) same++; else { upd++; out.push({ k, v }); }
      });
      if (p.dry) return { add, upd, same, n: list.length, dry: 1 };
      if (p.rename && p.edit && list.length === 1 && p.rename !== keys[0]) await store.del(kind, [p.rename]);
      if (out.length) await store.put(kind, out);
      if (kind === 'proj') await snapNow();
      await store.log({ topic: TOPIC[kind], act: p.edit ? 'EDIT' : 'IMPORT', who, tgt: S(p.file || '', 120), detail: K.name + ': ' + add + ' new · ' + upd + ' updated · ' + same + ' same', n: add + upd });
      return { add, upd, same, n: list.length };
    },
    async del(p, who) {
      const kind = ok(p.kind), ks = (p.keys || []).map(String).slice(0, 5000); if (!ks.length) return { n: 0 };
      await store.del(kind, ks); if (kind === 'proj') await snapNow();
      await store.log({ topic: TOPIC[kind], act: 'DELETE', who, tgt: '', detail: KINDS[kind].name + ': ' + ks.length + ' removed', n: ks.length });
      return { n: ks.length };
    },
    async set(p, who) {
      const cur = (await store.getSet()) || {}; const nx = merge(cur, p.set || {});
      if (JSON.stringify(nx).length > 200000) { const e = new Error('Settings too big'); e.code = 400; throw e; }
      await store.putSet(nx);
      await store.log({ topic: 'SETTINGS', act: 'SETTINGS', who, tgt: Object.keys(p.set || {}).join(', ').slice(0, 120), detail: S(JSON.stringify(p.set), 400), n: 0 });
      return merge(DEF_SET, nx);
    },
    /* the page tells the server what left the tool: Excel, PPT, mail, report */
    async log(p, who) {
      await store.log({ topic: S(p.topic, 30).toUpperCase() || 'EXPORT', act: S(p.act, 30).toUpperCase() || 'EXCEL', who, tgt: S(p.tgt, 200), detail: S(p.detail, 400), n: Math.max(0, p.n | 0) });
      return {};
    },
    async logs(p) { return await store.logs({ page: Math.max(0, p.page | 0), size: Math.min(500, Math.max(10, p.size | 0 || 100)), q: S(p.q, 80), topic: S(p.topic, 30), act: S(p.act, 30), from: S(p.from, 10), to: S(p.to, 10) }); },
    async logStats() { return await store.logStats(); }
  };
  async function snapNow() {
    const P = await store.all('proj'); const t = totals(P); const d = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 7);
    await store.put('snap', [{ k: d, v: { m: d, n: t.n, hrs: t.hrs, live: t.live, users: t.users } }]);
  }
  return { KINDS, TOPIC, DEF_SET, detect, colMap, clean, totals, key, NUM,
    async run(a, p, who) { if (!Object.prototype.hasOwnProperty.call(ACT, a)) { const e = new Error('Unknown action'); e.code = 400; throw e; } return ACT[a](p || {}, who || 'owner'); } };
}
if (typeof module !== 'undefined') module.exports = makeTrk;
