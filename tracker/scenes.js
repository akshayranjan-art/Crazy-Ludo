/* OPTUM · Alpha NextGen Eclipse · TRACKER · 3D screens (three.js / WebGL)
   4 screens: arena · projects · links · jarvis. Built when first opened, rebuilt when data changes.
   2000 projects: arena groups them by site + process, projects wall uses one point cloud. */
(function () {
  'use strict';
  let T, rd, cv, cam, cur = null, raf = 0, last = 0, paused = false, Q = { px: 1.5, fps: 60, motion: 1 };
  const built = {}, sig = {};
  let pick = [], onPick = null, hover = null;
  const drag = { on: false, x: 0, y: 0, yaw: 0, pitch: 0, vy: 0, auto: 1, zoom: 1 };
  const SITES = { BLR: ['Bengaluru', 77.59, 12.97, '#00e5ff'], GGN: ['Gurugram', 77.03, 28.46, '#ff2bd6'], HYD: ['Hyderabad', 78.49, 17.39, '#ffd24a'], PUNE: ['Pune', 73.86, 18.52, '#3dff8a'], PUN: ['Pune', 73.86, 18.52, '#3dff8a'], CHN: ['Chennai', 80.27, 13.08, '#ff9a2e'], MAA: ['Chennai', 80.27, 13.08, '#ff9a2e'], NOIDA: ['Noida', 77.39, 28.53, '#c05aff'], NOI: ['Noida', 77.39, 28.53, '#c05aff'], MNL: ['Manila', 121, 14.6, '#7fe3ff'], MANILA: ['Manila', 121, 14.6, '#7fe3ff'] };
  const US = [[-120.5, 47.4], [-119.5, 37.2], [-99.3, 31.3], [-81.6, 28.3], [-75.5, 42.9], [-89.2, 40], [-94.3, 46.3], [-105.5, 39], [-83.4, 32.7], [-72.7, 41.6], [-111.9, 33.4], [-77, 38.9], [-87.6, 41.9], [-93.3, 44.9]];
  const ST = (s) => /deploy|live|done|complete/i.test(s) ? '#22e39a' : /hold|block|delay/i.test(s) ? '#ff4f6d' : /test|uat|soon/i.test(s) ? '#38e1ff' : /progress|dev|wip/i.test(s) ? '#a855f7' : '#ffb020';
  const status = (p) => p.status || (p.end ? 'Deployed' : p.start ? 'In progress' : 'Planned');
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------- helpers ---------- */
  let glowTex = null;
  const gTex = () => glowTex || (glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })());
  const glow = (par, col, s, x, y, z, o) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: gTex(), color: new T.Color(col), transparent: true, opacity: o || .8, blending: 2, depthWrite: false })); sp.scale.set(s, s, 1); sp.position.set(x, y, z); par.add(sp); return sp; };
  const ctex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const tx = new T.CanvasTexture(c); const a = { c, g: c.getContext('2d'), tx, draw, up(t) { draw(a.g, w, h, t || 0); tx.needsUpdate = true; } }; a.up(0); return a; };
  const label = (par, txt, col, size, x, y, z, font, bg) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'); const f = font || '800 44px Segoe UI, Arial'; g.font = f; const w = Math.ceil(g.measureText(txt).width) + 40; c.width = w; c.height = 72; g.font = f;
    if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(2, 6, w - 4, 60, 14); g.fill(); }
    g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 14; g.textBaseline = 'middle'; g.fillText(txt, 20, 37);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); sp.scale.set(size * w / 72, size, 1); sp.position.set(x, y, z); par.add(sp); return sp;
  };
  const panel = (par, api, pw, ph, x, y, z, ry, col) => {
    const g = new T.Group(); g.add(new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshBasicMaterial({ map: api.tx, transparent: true, opacity: .96, depthWrite: false, side: 2 })));
    const fr = new T.Mesh(new T.BoxGeometry(pw + .08, ph + .08, .04), new T.MeshBasicMaterial({ color: col || 0x4fb4ff, transparent: true, opacity: .25, depthWrite: false })); fr.position.z = -.04; g.add(fr);
    g.position.set(x, y, z); g.rotation.y = ry || 0; par.add(g); return g;
  };
  const stars = (par, n, r0) => { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = r0 + R() * r0 * 1.4, a = R() * 6.283, b = (R() - .35) * 2; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = b * r0 * .5; p[i * 3 + 2] = Math.sin(a) * r; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.Points(g, new T.PointsMaterial({ color: 0x9cc8ff, size: .3, transparent: true, opacity: .85 })); par.add(m); return m; };
  const lights = (sc) => { sc.add(new T.HemisphereLight(0x7aa8ff, 0x10061a, .9)); const k = new T.DirectionalLight(0xffffff, 1.3); k.position.set(10, 22, 16); sc.add(k); const a = new T.PointLight(0xff4fa3, 50, 60); a.position.set(-14, 6, -6); sc.add(a); const b = new T.PointLight(0x38e1ff, 50, 60); b.position.set(14, 6, 4); sc.add(b); };
  const fmt = (n) => Math.round(n || 0).toLocaleString('en-IN');
  let MAPDOTS = null;
  function mapDots() {
    if (MAPDOTS) return MAPDOTS; MAPDOTS = []; const LAND = window.EARTH_LAND || [];
    const ip = (x, y, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c; } return c; };
    for (let la = -56; la <= 76; la += 1.7) for (let lo = -168; lo <= 172; lo += 1.7) if (LAND.some(pl => ip(lo, la, pl))) { const hot = (lo > 66 && lo < 98 && la > 6 && la < 36) || (lo > -126 && lo < -66 && la > 24 && la < 50) || (lo > 118 && lo < 127 && la > 5 && la < 20); MAPDOTS.push([lo, la, hot ? 1 : (Math.sin(lo * 3.1 + la * 1.7) > .4 ? .55 : .25)]); }
    return MAPDOTS;
  }
  function siteList(D) { const s = {}; D.proj.forEach(p => { const k = String(p.loc || '').toUpperCase().trim(); if (k) s[k] = (s[k] || 0) + 1; }); (D.loc || []).forEach(l => { const k = String(l.code || '').toUpperCase(); if (k && !(k in s)) s[k] = 0; }); return Object.keys(s).map(k => ({ k, n: s[k], i: SITES[k] || [k, 77 + (k.length * 3) % 9, 20 - (k.charCodeAt(0) % 10), '#9fc4ff'] })); }

  /* ======================= LIVE ARENA ======================= */
  function arena(D) {
    const sc = new T.Scene(), A = { sc, tick: [], cam: { r: 34, y: 15, ty: 4, ox: -.09 } }; lights(sc); stars(sc, 1500, 80);
    const P = D.proj, tot = D.T, sites = siteList(D);
    const pod = new T.Group(); sc.add(pod);
    { const m = new T.Mesh(new T.CylinderGeometry(13, 13.6, 1.2, 96), new T.MeshStandardMaterial({ color: 0x0b1024, metalness: .7, roughness: .35 })); m.position.y = -.6; pod.add(m); }
    { const m = new T.Mesh(new T.CylinderGeometry(10.2, 10.2, .06, 96), new T.MeshStandardMaterial({ color: 0x141b3a, metalness: .5, roughness: .4, emissive: 0x0a1438, emissiveIntensity: .6 })); m.position.y = .02; pod.add(m); }
    [[11.6, .08, 0x38e1ff], [10.25, .05, 0xff4fa3]].forEach(([r, t, c]) => { const m = new T.Mesh(new T.TorusGeometry(r, t, 8, 160), new T.MeshBasicMaterial({ color: c })); m.rotation.x = Math.PI / 2; m.position.y = .06; pod.add(m); });
    const tiles = []; const TC = [0xff4f6d, 0xff7a2f, 0xffb020, 0xfacc15, 0x22e39a, 0x38e1ff, 0x3b82f6, 0xa855f7, 0xff4fa3];
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; const m = new T.Mesh(new T.BoxGeometry(1.6, .22, .9), new T.MeshStandardMaterial({ color: TC[i % 9], emissive: TC[i % 9], emissiveIntensity: 1.1 })); m.position.set(Math.cos(a) * 12.4, .12, Math.sin(a) * 12.4); m.rotation.y = -a + Math.PI / 2; pod.add(m); tiles.push(m); }
    A.tick.push((t) => tiles.forEach((m, i) => { m.material.emissiveIntensity = .5 + .9 * Math.max(0, Math.sin(t * 2.2 - i * .35)); }));
    /* project city: one building per project; above 240 projects -> one tower per site+process group */
    const city = new T.Group(); pod.add(city); A.pickSet = [];
    let units = P.map(p => ({ name: p.name || p.seg || p.proc, loc: p.loc, h: +p.annHrs || 20, st: status(p), items: [p] }));
    if (units.length > 240) { const g = {}; P.forEach(p => { const k = (p.loc || '—') + ' · ' + (p.proc || '—'); (g[k] = g[k] || { name: k, loc: p.loc, h: 0, items: [], c: {} }); g[k].h += +p.annHrs || 20; g[k].items.push(p); const s2 = status(p); g[k].c[s2] = (g[k].c[s2] || 0) + 1; }); units = Object.values(g); units.forEach(u => { u.st = Object.keys(u.c).sort((a, b) => u.c[b] - u.c[a])[0]; }); }
    const mxH = Math.max(1, ...units.map(u => u.h));
    units.forEach((u, i) => {
      const h = .5 + 3.2 * Math.sqrt(u.h / mxH), col = new T.Color(ST(u.st)), ang = i / units.length * 6.283, rad = 4.4 + (i % 4) * 1.35, w = units.length > 120 ? .55 : .85;
      const b = new T.Mesh(new T.BoxGeometry(w, h, w), new T.MeshStandardMaterial({ color: 0x0e1430, emissive: col, emissiveIntensity: .3, metalness: .8, roughness: .2, transparent: true, opacity: .85 }));
      b.position.set(Math.cos(ang) * rad, h / 2 + .05, Math.sin(ang) * rad); city.add(b);
      const cap = new T.Mesh(new T.BoxGeometry(w + .04, .08, w + .04), new T.MeshBasicMaterial({ color: col })); cap.position.set(b.position.x, h + .09, b.position.z); city.add(cap);
      A.pickSet.push({ obj: cap, item: u.items.length === 1 ? { type: 'proj', p: u.items[0] } : { type: 'group', name: u.name, items: u.items }, r: 18 });
    });
    A.tick.push((t) => { city.rotation.y = t * .04; });
    /* hours-saved towers: top 6 */
    const top = P.slice().sort((a, b) => (+b.annHrs || 0) - (+a.annHrs || 0)).slice(0, 6), tw = new T.Group(); tw.position.set(-17, 0, 2); sc.add(tw);
    const mx = Math.max(1, ...top.map(p => +p.annHrs || 0)), GR = [0xffd23f, 0xffb020, 0xff8a1f, 0xff5a3c, 0xff3f8f, 0xc026d3];
    top.forEach((p, i) => { const h = .8 + 5.5 * Math.sqrt((+p.annHrs || 0) / mx); const m = new T.Mesh(new T.BoxGeometry(1.1, h, 1.1), new T.MeshStandardMaterial({ color: GR[i], emissive: GR[i], emissiveIntensity: .55, transparent: true, opacity: .92 })); m.position.set(i * 1.3, h / 2, -i * .4); tw.add(m); glow(tw, GR[i], 2, i * 1.3, h + .2, -i * .4, .5); label(tw, fmt(p.annHrs) + 'h', '#fff1c2', .5, i * 1.3, h + .75, -i * .4, '900 40px Segoe UI'); label(tw, String(p.name || p.seg || '').slice(0, 16), '#ffd08a', .32, i * 1.3, -.1, .9 - i * .4, '700 34px Segoe UI'); A.pickSet.push({ obj: m, item: { type: 'proj', p }, r: 26 }); });
    label(tw, 'TOP HOURS SAVED', '#ffd23f', .7, 3.2, 8.2, -1, '900 48px Segoe UI');
    /* neon ribbon */
    const pts = []; for (let i = 0; i <= 14; i++) { const a = -0.9 + i / 14 * 2.4; pts.push(new T.Vector3(Math.cos(a) * 8.6, 3 + Math.sin(i * .9) * 1.1 + i * .22, Math.sin(a) * 8.6 - 1)); }
    const curve = new T.CatmullRomCurve3(pts); sc.add(new T.Mesh(new T.TubeGeometry(curve, 200, .08, 8, false), new T.MeshBasicMaterial({ color: 0xff4fa3 })));
    sc.add(new T.Mesh(new T.TubeGeometry(curve, 200, .24, 8, false), new T.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: .18, blending: 2, depthWrite: false })));
    const run = glow(sc, '#ffffff', 1.5, 0, 0, 0, 1); A.tick.push((t) => { run.position.copy(curve.getPoint((t * .08) % 1)); });
    /* main HUD: live world map + site rings + list */
    const map = mapDots(), byS = sites.slice().sort((a, b) => b.n - a.n);
    const hud = ctex(1400, 1300, (g, w, h, t) => {
      g.clearRect(0, 0, w, h); let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(6,12,32,.9)'); gr.addColorStop(1, 'rgba(2,4,14,.92)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.font = '900 46px Segoe UI'; g.fillStyle = '#e0f2fe'; g.fillText(D.set.arena.title || 'LIVE ARENA', 40, 68); g.textAlign = 'right'; g.fillStyle = '#fb923c'; g.fillText(fmt(tot.hrs) + ' HRS / YEAR', w - 40, 68); g.textAlign = 'left';
      const X0 = 0, Y0 = 100, MW = w, MH = 600, px = (lo) => X0 + (lo + 170) / 342 * MW, py = (la) => Y0 + 40 + (78 - la) / 140 * (MH - 40);
      g.save(); g.beginPath(); g.rect(X0, Y0, MW, MH); g.clip(); let bg = g.createRadialGradient(w * .55, Y0 + 120, 20, w * .5, Y0 + 300, w * .8); bg.addColorStop(0, '#16123a'); bg.addColorStop(1, '#02030c'); g.fillStyle = bg; g.fillRect(X0, Y0, MW, MH);
      map.forEach(([lo, la, b]) => { g.fillStyle = b > .9 ? 'rgba(255,200,120,' + (.7 + .3 * Math.sin(t * 2 + lo)) + ')' : 'rgba(150,180,255,' + Math.min(1, b * 1.4) + ')'; g.fillRect(px(lo), py(la), b > .9 ? 4 : 3, b > .9 ? 4 : 3); });
      const sx = w * .72, sy = Y0 + 70, sb = g.createRadialGradient(sx, sy, 0, sx, sy, 120); sb.addColorStop(0, 'rgba(255,255,255,1)'); sb.addColorStop(.12, 'rgba(255,190,90,.9)'); sb.addColorStop(1, 'rgba(255,90,60,0)'); g.fillStyle = sb; g.fillRect(sx - 120, sy - 120, 240, 240);
      g.globalCompositeOperation = 'lighter';
      US.forEach((u, i) => { const s = byS[i % Math.max(1, byS.length)]; if (!s) return; const x1 = px(s.i[1]), y1 = py(s.i[2]), x2 = px(u[0]), y2 = py(u[1]), cx2 = (x1 + x2) / 2, cy2 = Math.min(y1, y2) - 120 - (i % 4) * 30, col = ['255,79,163', '56,225,255', '168,85,247'][i % 3];
        g.strokeStyle = 'rgba(' + col + ',.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx2, cy2, x2, y2); g.stroke();
        const k = (t * .22 + i * .13) % 1, qx = (1 - k) * (1 - k) * x1 + 2 * (1 - k) * k * cx2 + k * k * x2, qy = (1 - k) * (1 - k) * y1 + 2 * (1 - k) * k * cy2 + k * k * y2, pg = g.createRadialGradient(qx, qy, 0, qx, qy, 14); pg.addColorStop(0, '#fff'); pg.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = pg; g.fillRect(qx - 14, qy - 14, 28, 28);
        g.strokeStyle = 'rgba(' + col + ',.9)'; g.beginPath(); g.arc(x2, y2, 6 + 4 * Math.sin(t * 3 + i), 0, 7); g.stroke(); });
      byS.forEach(s => { const x = px(s.i[1]), y = py(s.i[2]), gg = g.createRadialGradient(x, y, 0, x, y, 26); gg.addColorStop(0, '#fff'); gg.addColorStop(.3, 'rgba(255,150,60,.9)'); gg.addColorStop(1, 'rgba(255,80,40,0)'); g.fillStyle = gg; g.fillRect(x - 26, y - 26, 52, 52); });
      g.globalCompositeOperation = 'source-over'; g.font = '900 22px Segoe UI'; g.fillStyle = '#ffd08a'; g.fillText('LIVE DELIVERY MAP · ' + byS.map(s => s.k).join(' · ') + ' → USA', 30, Y0 + 34); g.restore();
      g.fillStyle = '#ff3fa4'; g.shadowColor = '#ff3fa4'; g.shadowBlur = 18; g.fillRect(0, Y0 + MH + 4, w, 5); g.shadowBlur = 0;
      const ring = (x, y, r, v, k, l, n) => { g.lineWidth = 12; g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.strokeStyle = k; g.shadowColor = k; g.shadowBlur = 14; g.beginPath(); g.arc(x, y, r, -1.57, -1.57 + 6.283 * v); g.stroke(); g.shadowBlur = 0; g.font = '900 30px Segoe UI'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(n, x, y + 10); g.font = '800 17px Segoe UI'; g.fillStyle = k; g.fillText(l, x, y + r + 30); g.textAlign = 'left'; };
      ring(130, 830, 74, tot.n ? tot.live / tot.n : 0, '#ff7a2f', 'DEPLOYED', tot.live); byS.slice(0, 4).forEach((s, i) => ring(330 + i * 160, 830, 58, tot.n ? s.n / tot.n : 0, s.i[3], s.i[0].toUpperCase(), s.n));
      g.font = '900 22px Segoe UI'; g.fillStyle = '#7dd3fc'; g.fillText('PROJECTS · ' + tot.n, 1000, 740); const hl = Math.floor(t * 1.2) % Math.max(1, Math.min(12, P.length));
      P.slice().sort((a, b) => (b.end || b.start || '').localeCompare(a.end || a.start || '')).slice(0, 12).forEach((p, i) => { const y = 780 + i * 36; g.font = '600 18px Segoe UI'; g.fillStyle = i === hl ? '#fbbf24' : '#cfe0ff'; g.fillText(String(p.name || p.seg || '').slice(0, 24), 1000, y); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(1250, y - 12, 110, 10); g.fillStyle = ST(status(p)); g.fillRect(1250, y - 12, 110 * Math.min(1, (+p.annHrs || 0) / Math.max(1, mx)), 10); });
      g.font = '900 20px Segoe UI'; g.fillStyle = '#ffd08a'; g.fillText('MONTHLY HOURS SAVED (SNAPSHOTS)', 40, 1010);
      const S2 = (D.snap || []).slice(-24); const sm = Math.max(1, ...S2.map(s => s.hrs || 0)); const bw = Math.min(50, 1300 / Math.max(1, S2.length));
      S2.forEach((s, i) => { const v = (s.hrs || 0) / sm; g.fillStyle = ['#38e1ff', '#a855f7', '#ff4fa3', '#ffb020'][i % 4]; g.globalAlpha = .9; g.fillRect(40 + i * bw, 1260 - v * 220, bw - 10, v * 220); g.globalAlpha = 1; g.font = '600 13px Segoe UI'; g.fillStyle = '#9fb3d9'; g.fillText(String(s.m).slice(2), 40 + i * bw, 1282); });
      if (!S2.length) { g.font = '600 20px Segoe UI'; g.fillStyle = '#7086b6'; g.fillText('Trend fills itself month by month.', 40, 1150); }
    });
    panel(sc, hud, 12, 11.14, 1, 8.4, -8.5, -.1); A.tick.push((t, k) => { if (k % 2 === 0) hud.up(t); });
    /* LED ring ticker */
    const news = '  ◆  OPTUM · ALPHA NEXTGEN ECLIPSE  ◆  ' + tot.n + ' PROJECTS  ◆  ' + fmt(tot.hrs) + ' HOURS SAVED A YEAR  ◆  ' + (D.set.cur || '₹') + fmt(tot.hrs * (+D.set.rate || 0)) + ' VALUE  ◆  ' + (D.emp || []).length + ' PEOPLE  ◆  ' + (D.link || []).length + ' TOOLS  ◆  ' + sites.map(s => s.i[0].toUpperCase() + ' ' + s.n).join('  ◆  ');
    const led = ctex(4096, 128, (g, w, h, t) => { g.fillStyle = '#05060f'; g.fillRect(0, 0, w, h); g.font = '900 78px Segoe UI'; g.fillStyle = '#ffb347'; g.shadowColor = '#ff7a1a'; g.shadowBlur = 18; const tw2 = g.measureText(news).width, off = -(t * 140) % tw2; for (let x = off; x < w; x += tw2) g.fillText(news, x, 92); g.shadowBlur = 0; });
    const ledM = new T.Mesh(new T.CylinderGeometry(14.2, 14.2, 1, 96, 1, true), new T.MeshBasicMaterial({ map: led.tx, side: 0, transparent: true, opacity: .95 })); ledM.position.y = 1.4; if (D.set.arena.ticker) sc.add(ledM); A.tick.push((t, k) => { if (k % 3 === 0 && D.set.arena.ticker) led.up(t); });
    /* people constellation per site */
    if (D.set.arena.crowd) { const by = {}; (D.emp || []).forEach(e => { const k = String(e.loc || '').toUpperCase(); by[k] = (by[k] || 0) + 1; }); Object.keys(by).forEach((k, si) => { const n = Math.min(400, by[k]), p = new Float32Array(n * 3), r = 15.6 + si * .8; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + si; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = 3.2 + si * .9 + Math.sin(i) * .15; p[i * 3 + 2] = Math.sin(a) * r; } const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.Points(gg, new T.PointsMaterial({ color: new T.Color((SITES[k] || [0, 0, 0, '#9fc4ff'])[3]), size: .28, transparent: true, opacity: .95, blending: 2, depthWrite: false })); sc.add(m); A.tick.push((t) => { m.rotation.y = t * (.03 + si * .012) * (si % 2 ? -1 : 1); }); }); }
    /* big number */
    label(sc, fmt(tot.hrs) + ' HOURS SAVED', '#ffd27a', 1.1, 1, 14.6, -9, '900 64px Segoe UI');
    /* jarvis orb */
    const orb = new T.Group(); orb.position.set(16, 6, -2); sc.add(orb); orb.add(new T.Mesh(new T.SphereGeometry(1.1, 32, 32), new T.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: .25 }))); glow(orb, '#38e1ff', 5, 0, 0, 0, .7);
    const rs = [0, 1, 2].map(i => { const m = new T.Mesh(new T.TorusGeometry(1.6 + i * .45, .03, 6, 96), new T.MeshBasicMaterial({ color: [0x7df9ff, 0xff4fa3, 0xffd24a][i] })); orb.add(m); return m; });
    label(orb, (D.set.jarvis.name || 'JARVIS') + ' ONLINE', '#7df9ff', .5, 0, -2.6, 0, '900 40px Segoe UI'); A.pickSet.push({ obj: orb, item: { type: 'jarvis' }, r: 60 });
    A.tick.push((t) => { rs.forEach((m, i) => { m.rotation.x = t * (.4 + i * .3); m.rotation.y = t * (.3 - i * .2); }); });
    return A;
  }

  /* ======================= PROJECTS: data wall (1 cell = 1 project, fine up to 2000+) ======================= */
  function projects(D) {
    const sc = new T.Scene(), A = { sc, tick: [], cam: { r: 30, y: 4, ty: 4, oy: .2 }, pickSet: [] }; lights(sc); stars(sc, 900, 70);
    const P = D.list || D.proj, n = Math.max(1, P.length), cols = Math.max(12, Math.ceil(Math.sqrt(n * 2.6))), rows = Math.ceil(n / cols);
    const cell = Math.min(2, 28 / cols), R0 = 24, arc = Math.min(2.3, cols * cell / R0);
    const pos = new Float32Array(n * 3), colr = new Float32Array(n * 3); A.cells = [];
    P.forEach((p, i) => { const c = i % cols, r = Math.floor(i / cols), a = -arc / 2 + (c + .5) / cols * arc, x = Math.sin(a) * R0, z = -Math.cos(a) * R0 + R0 - 6, y = 9 - r * cell * 1.05;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; const k = new T.Color(ST(status(p))); colr[i * 3] = k.r; colr[i * 3 + 1] = k.g; colr[i * 3 + 2] = k.b; A.cells.push(new T.Vector3(x, y, z)); if (n <= 2400) A.pickSet.push({ v: A.cells[i], item: { type: 'proj', p }, r: Math.max(6, cell * 18) }); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(colr, 3));
    const pts = new T.Points(g, new T.PointsMaterial({ size: cell * .82, vertexColors: true, transparent: true, opacity: .95 })); sc.add(pts);
    const halo = new T.Points(g, new T.PointsMaterial({ size: cell * 2.2, vertexColors: true, map: gTex(), transparent: true, opacity: .35, blending: 2, depthWrite: false })); sc.add(halo);
    const scan = new T.Mesh(new T.PlaneGeometry(cols * cell * 1.08, .06), new T.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: .8, blending: 2 })); scan.position.set(0, 9, R0 - 6 - R0 * Math.cos(arc / 2) + .3); sc.add(scan);
    A.tick.push((t) => { scan.position.y = 9.5 - ((t * 2.2) % (rows * cell * 1.05 + 1)); halo.material.opacity = .25 + .12 * Math.sin(t * 2); });
    A.sel = glow(sc, '#ffffff', 2.4, 0, -99, 0, 1);
    label(sc, 'PROJECT DATA WALL · ' + P.length, '#7df9ff', .9, 0, 11.2, 6, '900 52px Segoe UI');
    const fl = new T.Mesh(new T.RingGeometry(3, 26, 96, 1, Math.PI * 1.15, Math.PI * .7), new T.MeshBasicMaterial({ color: 0x1f6feb, transparent: true, opacity: .12, side: 2 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -7, 18); sc.add(fl);
    A.focus = (i) => { if (A.cells[i]) A.sel.position.copy(A.cells[i]); };
    return A;
  }

  /* ======================= LINKS: hex tool portal ======================= */
  function links(D) {
    const sc = new T.Scene(), A = { sc, tick: [], cam: { r: 26, y: 2, ty: 2, ox: -.08 }, pickSet: [] }; lights(sc); stars(sc, 900, 70);
    const L = D.link || [], n = Math.max(L.length + 3, 12), cols = Math.max(5, Math.ceil(Math.sqrt(n * 1.7))), HR = 1.35, alive = D.alive || {};
    const C = ['#7df9ff', '#ffd08a', '#ff8fc8', '#a7f3d0', '#c4b5fd', '#ffb347'];
    for (let i = 0; i < n; i++) {
      const c = i % cols, r = Math.floor(i / cols), x = (c - (cols - 1) / 2) * HR * 1.75 + (r % 2 ? HR * .875 : 0), y = 5 - r * HR * 1.52, a = x / 26, z = -Math.cos(a) * 3 + Math.abs(x) * .18;
      const l = L[i], col = l ? C[i % C.length] : '#22305a';
      const hex = new T.Mesh(new T.CylinderGeometry(HR * .93, HR * .93, .2, 6), new T.MeshStandardMaterial({ color: 0x0c1430, emissive: new T.Color(col), emissiveIntensity: l ? .35 : .08, metalness: .7, roughness: .25, transparent: true, opacity: l ? .95 : .4 }));
      hex.rotation.x = Math.PI / 2; hex.rotation.y = Math.PI / 6; hex.position.set(x, y, z); sc.add(hex);
      const rim = new T.Mesh(new T.TorusGeometry(HR * .93, .03, 4, 6), new T.MeshBasicMaterial({ color: new T.Color(col), transparent: true, opacity: l ? .9 : .3 })); rim.position.set(x, y, z + .12); rim.rotation.z = Math.PI / 6; sc.add(rim);
      if (l) {
        const st = alive[String(l.name).toLowerCase()];
        const tx = ctex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.font = '64px Segoe UI Emoji, Segoe UI'; g.fillText(/excel|xls/i.test(l.cat) ? '📗' : /share|point/i.test(l.cat) ? '📁' : /vercel|web|http/i.test(l.cat + l.url) ? '🛰' : '🔧', 128, 92); g.fillStyle = '#fff'; g.font = '800 26px Segoe UI'; const words = String(l.name).split(' '); let line = '', y = 140; words.forEach(wd => { if (g.measureText(line + wd).width > 220) { g.fillText(line, 128, y); y += 30; line = ''; } line += wd + ' '; }); g.fillText(line, 128, y); g.font = '700 18px Segoe UI'; g.fillStyle = col; g.fillText((l.cat || '') + (l.city ? ' · ' + l.city : ''), 128, 226); if (st) { g.fillStyle = st === 'on' ? '#3dff8a' : '#ffb347'; g.beginPath(); g.arc(214, 52, 10, 0, 7); g.fill(); } });
        const pl = new T.Mesh(new T.PlaneGeometry(HR * 1.45, HR * 1.45), new T.MeshBasicMaterial({ map: tx.tx, transparent: true, depthWrite: false })); pl.position.set(x, y, z + .13); sc.add(pl);
        A.pickSet.push({ obj: hex, item: { type: 'link', l }, r: 46, hex });
        const ph = R(); A.tick.push((t) => { hex.material.emissiveIntensity = (A.hot === hex ? .9 : .3) + .12 * Math.sin(t * 2 + ph * 6); });
      }
    }
    label(sc, 'TOOL PORTAL · ' + L.length, '#ffd08a', .9, 0, 7.6, 0, '900 52px Segoe UI');
    const beam = new T.Mesh(new T.CylinderGeometry(.04, .04, cols * HR * 1.8, 8), new T.MeshBasicMaterial({ color: 0xff4fa3, transparent: true, opacity: .6, blending: 2 })); beam.rotation.z = Math.PI / 2; sc.add(beam);
    A.tick.push((t) => { beam.position.y = 6 - ((t * 1.6) % (Math.ceil(n / cols) * HR * 1.52 + 1)); beam.position.z = .6; });
    return A;
  }

  /* ======================= JARVIS core ======================= */
  function jarvis(D) {
    const sc = new T.Scene(), A = { sc, tick: [], cam: { r: 22, y: 2, ty: 1, ox: .07 }, pickSet: [] }; lights(sc); stars(sc, 1400, 60);
    const core = new T.Group(); core.position.set(-3, 1, 0); sc.add(core);
    core.add(new T.Mesh(new T.SphereGeometry(2.2, 48, 48), new T.MeshStandardMaterial({ color: 0x0a2a4a, emissive: 0x1aa7ff, emissiveIntensity: .6, metalness: .3, roughness: .2, transparent: true, opacity: .55 })));
    const inner = new T.Mesh(new T.SphereGeometry(1.2, 32, 32), new T.MeshBasicMaterial({ color: 0xbff4ff })); core.add(inner); const gl = glow(core, '#38e1ff', 11, 0, 0, 0, .8);
    const rings = [0, 1, 2, 3, 4].map(i => { const m = new T.Mesh(new T.TorusGeometry(3 + i * .7, .035 + (i % 2) * .02, 6, 160), new T.MeshBasicMaterial({ color: [0x7df9ff, 0xff4fa3, 0xffd24a, 0xa855f7, 0x3dff8a][i], transparent: true, opacity: .85 })); m.rotation.x = 1 + i * .5; core.add(m); return m; });
    const topics = (D.topics || []).slice(0, 40), orb = new T.Group(); core.add(orb);
    topics.forEach((tp, i) => { const a = i / Math.max(1, topics.length) * 6.283, r = 6.6 + (i % 4) * 1.5, y = Math.sin(i * 1.7) * 3.6; const s = label(orb, tp.t + ' · ' + tp.n, ['#7df9ff', '#ffd08a', '#ff8fc8', '#a7f3d0', '#c4b5fd'][i % 5], .42, Math.cos(a) * r, y, Math.sin(a) * r, '800 36px Segoe UI', 'rgba(8,16,40,.7)'); A.pickSet.push({ obj: s, item: { type: 'topic', t: tp.t }, r: 30 }); });
    const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = R() * 6.283, r = 3 + R() * 9; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = (R() - .5) * 8; p[i * 3 + 2] = Math.sin(a) * r; }
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(p, 3)); const dust = new T.Points(gg, new T.PointsMaterial({ color: 0x7df9ff, size: .09, transparent: true, opacity: .8, blending: 2, depthWrite: false })); core.add(dust);
    label(core, (D.set.jarvis.name || 'JARVIS'), '#e6fbff', 1.2, 0, 4.2, 0, '900 64px Segoe UI');
    A.talk = 0;
    A.tick.push((t) => { rings.forEach((m, i) => { m.rotation.z = t * (.15 + i * .08) * (i % 2 ? -1 : 1); m.rotation.y = t * .1 * i; }); orb.rotation.y = t * .06; dust.rotation.y = -t * .04; const pulse = 1 + (A.talk > 0 ? .18 * Math.abs(Math.sin(t * 14)) : .04 * Math.sin(t * 2)); inner.scale.set(pulse, pulse, pulse); gl.material.opacity = .6 + (A.talk > 0 ? .35 : .1 * Math.sin(t * 2)); if (A.talk > 0) A.talk -= 1 / 60; });
    return A;
  }
  const MAKE = { arena, projects, links, jarvis };

  /* ---------- engine ---------- */
  function size() { if (!rd) return; const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight; rd.setPixelRatio(Math.min(Q.px, devicePixelRatio || 1)); rd.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  let t0 = performance.now(), frame = 0;
  function render(now) {
    if (!cur) return; const S = built[cur]; const t = (now - t0) / 1000 * (Q.motion ? 1 : 0); frame++;
    S.tick.forEach(f => f(t, frame));
    if (!drag.on) { drag.yaw += drag.vy; drag.vy *= .94; if (Q.motion && drag.auto) drag.yaw += .0009; }
    const c = S.cam, r = c.r * drag.zoom, w = (cv.clientWidth || innerWidth) / (cv.clientHeight || innerHeight), rr = r * (w < 1.2 ? 1.5 : 1);
    cam.position.set(Math.sin(drag.yaw) * rr, c.y + drag.pitch * 10, Math.cos(drag.yaw) * rr); cam.lookAt(0, c.ty, 0);
    const W2 = cv.clientWidth || innerWidth, H2 = cv.clientHeight || innerHeight, ox = w < 1.2 ? 0 : (c.ox || 0), oy = w < 1.2 ? 0 : (c.oy || 0); if (ox || oy) cam.setViewOffset(W2, H2, ox * W2, oy * H2, W2, H2); else if (cam.view) cam.clearViewOffset();
    rd.render(S.sc, cam);
  }
  function loop(now) { raf = requestAnimationFrame(loop); if (paused || document.hidden) return; if (now - last < 1000 / Q.fps - 2) return; last = now; render(now); }
  function screenPos(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * cv.clientWidth, (1 - p.y) / 2 * cv.clientHeight, p.z]; }
  function hit(x, y) {
    const S = built[cur]; if (!S || !S.pickSet) return null; let best = null, bd = 1e9; const v = new T.Vector3();
    S.pickSet.forEach(o => { if (o.v) v.copy(o.v); else o.obj.getWorldPosition(v); const [sx, sy, sz] = screenPos(v); if (sz > 1) return; const d = Math.hypot(sx - x, sy - y); if (d < o.r && d < bd) { bd = d; best = o; } });
    return best;
  }
  function bind() {
    cv.addEventListener('pointerdown', (e) => { drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.m = 0; });
    addEventListener('pointerup', (e) => { if (!drag.on) return; drag.on = false; if (drag.m < 6) { const h = hit(e.clientX - cv.getBoundingClientRect().left, e.clientY - cv.getBoundingClientRect().top); if (h && onPick) onPick(h.item); } });
    addEventListener('pointermove', (e) => {
      if (drag.on) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; drag.vy = -dx * .0025; drag.yaw += -dx * .004; drag.pitch = Math.max(-.6, Math.min(.8, drag.pitch + dy * .002)); drag.auto = 0; clearTimeout(drag.tm); drag.tm = setTimeout(() => { drag.auto = 1; }, 8000); return; }
      if (e.target !== cv || !cur) return; const r = cv.getBoundingClientRect(), h = hit(e.clientX - r.left, e.clientY - r.top); cv.style.cursor = h ? 'pointer' : 'grab'; const S = built[cur]; if (S) S.hot = h && h.hex; if (window.SCN.onHover) window.SCN.onHover(h && h.item, e.clientX, e.clientY);
    });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); drag.zoom = Math.max(.55, Math.min(1.8, drag.zoom * (e.deltaY > 0 ? 1.08 : .93))); }, { passive: false });
    addEventListener('resize', size);
  }
  function dispose(sc) { sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material.map !== glowTex) o.material.map.dispose(); o.material.dispose(); } }); }
  window.SCN = {
    ok: false,
    init(canvas, cb) {
      cv = canvas; onPick = cb; T = window.THREE; if (!T) return false;
      try { rd = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance' }); } catch (e) { return false; }
      rd.setClearColor(0x02040c, 1); cam = new T.PerspectiveCamera(42, 1, .1, 500); size(); bind(); this.ok = true; raf = requestAnimationFrame(loop); return true;
    },
    quality(q) { const lowGpu = (navigator.hardwareConcurrency || 4) <= 4; Q.px = q.quality === 'low' ? 1 : q.quality === 'high' ? 2 : lowGpu ? 1 : 1.5; Q.fps = +q.fps || 60; Q.motion = q.motion ? 1 : 0; size(); },
    show(name, D, s) {
      if (!this.ok) return; const k = name + '|' + s;
      if (sig[name] !== k) { if (built[name]) dispose(built[name].sc); seed = 7; built[name] = MAKE[name](D); sig[name] = k; }
      if (cur !== name) { drag.yaw = 0; drag.pitch = 0; drag.zoom = 1; } cur = name; render(performance.now());
    },
    pause(b) { paused = !!b; },
    focus(i) { const S = built.projects; if (S && S.focus) S.focus(i); },
    talk() { const S = built.jarvis; if (S) S.talk = 2; },
    frame(t) { t0 = performance.now() - t * 1000; render(performance.now()); },
    drop(name) { if (built[name]) { dispose(built[name].sc); delete built[name]; delete sig[name]; } }
  };
})();
