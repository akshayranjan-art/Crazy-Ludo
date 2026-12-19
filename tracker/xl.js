/* OPTUM · Alpha NextGen Eclipse · TRACKER · Excel engine (read any .xlsx / .csv / .json, write styled .xlsx) */
(function () {
  'use strict';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u) => { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) {
    const parts = [], cd = []; let off = 0;
    files.forEach(([name, data]) => {
      const nb = enc.encode(name), d = typeof data === 'string' ? enc.encode(data) : data, c = crc32(d);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(8, 0, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nb.length, true);
      parts.push(new Uint8Array(h.buffer), nb, d);
      const e = new DataView(new ArrayBuffer(46)); e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint32(16, c, true); e.setUint32(20, d.length, true); e.setUint32(24, d.length, true); e.setUint16(28, nb.length, true); e.setUint32(42, off, true);
      cd.push(new Uint8Array(e.buffer), nb); off += 30 + nb.length + d.length;
    });
    const cdLen = cd.reduce((n, a) => n + a.length, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdLen, true); end.setUint32(16, off, true);
    return new Blob(parts.concat(cd, [new Uint8Array(end.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  /* ---------- read ---------- */
  async function unzip(buf) {
    const u = new Uint8Array(buf), v = new DataView(buf); let e = u.length - 22; while (e > 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e <= 0) throw new Error('Not an Excel file');
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const out = {};
    for (let i = 0; i < n; i++) {
      const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
      const name = dec.decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
      const ds = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = u.subarray(ds, ds + cs);
      out[name] = async () => { if (m === 0) return dec.decode(raw); const s = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return await new Response(s).text(); };
    }
    return out;
  }
  const X = (s) => new DOMParser().parseFromString(s, 'application/xml');
  const cIdx = (r) => { const m = /^([A-Z]+)/.exec(r || ''); let n = 0; if (m) for (const ch of m[1]) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  const serialDate = (n) => { const d = new Date(Math.round((n - 25569) * 864e5)); return d.toISOString().slice(0, 10); };
  async function readXlsx(buf) {
    const z = await unzip(buf);
    const sst = z['xl/sharedStrings.xml'] ? [...X(await z['xl/sharedStrings.xml']()).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
    const wb = X(await z['xl/workbook.xml']()), rels = X(await z['xl/_rels/workbook.xml.rels']());
    const rm = {}; [...rels.getElementsByTagName('Relationship')].forEach(r => { rm[r.getAttribute('Id')] = r.getAttribute('Target'); });
    const dateSt = new Set(); if (z['xl/styles.xml']) { const st = X(await z['xl/styles.xml']()); const xfs = st.getElementsByTagName('cellXfs')[0]; if (xfs) [...xfs.getElementsByTagName('xf')].forEach((x, i) => { const f = +x.getAttribute('numFmtId'); if ((f >= 14 && f <= 22) || (f >= 164 && /[dmy]/i.test((st.querySelector('numFmt[numFmtId="' + f + '"]') || { getAttribute: () => '' }).getAttribute('formatCode')))) dateSt.add(i); }); }
    const sheets = [];
    for (const s of [...wb.getElementsByTagName('sheet')]) {
      let t = rm[s.getAttribute('r:id')] || rm[s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')] || ''; t = t.replace(/^\/?xl\//, ''); const f = z['xl/' + t]; if (!f) continue;
      const doc = X(await f()), rows = [];
      [...doc.getElementsByTagName('row')].forEach(r => { const ri = +r.getAttribute('r') - 1; const row = rows[ri] = [];
        [...r.getElementsByTagName('c')].forEach(c => { const ty = c.getAttribute('t'), vEl = c.getElementsByTagName('v')[0]; let val = vEl ? vEl.textContent : '';
          if (ty === 's') val = sst[+val] || ''; else if (ty === 'inlineStr') val = [...c.getElementsByTagName('t')].map(t => t.textContent).join(''); else if (ty !== 'str' && ty !== 'b' && val !== '' && dateSt.has(+c.getAttribute('s'))) val = serialDate(+val);
          row[cIdx(c.getAttribute('r'))] = val; }); });
      sheets.push({ name: s.getAttribute('name'), rows: Array.from(rows, r => Array.from(r || [], x => x == null ? '' : String(x))) });
    }
    return sheets;
  }
  function readCsv(t) {
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < t.length; i++) { const ch = t[i];
      if (q) { if (ch === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ',' || ch === '\t') { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else if (ch !== '\r') cur += ch; }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return [{ name: 'CSV', rows }];
  }
  /* any file -> [{name, rows[][]}] */
  async function readAny(file) {
    const n = file.name.toLowerCase();
    if (/\.(xlsx|xlsm)$/.test(n)) return readXlsx(await file.arrayBuffer());
    if (/\.(csv|tsv|txt)$/.test(n)) return readCsv(await file.text());
    if (/\.json$/.test(n)) {
      const j = JSON.parse(await file.text()); const items = Array.isArray(j) ? j : (j.items || j.rows || []);
      if (j.topic && Array.isArray(j.items)) return [{ name: j.topic, rows: [['Topic', 'Question', 'Answer', 'Keywords (comma)']].concat(j.items.map(x => [j.topic, x.q || '', x.a || '', x.k || ''])) }];
      if (!items.length) return [];
      const hs = Object.keys(items[0]); return [{ name: 'JSON', rows: [hs].concat(items.map(o => hs.map(h => o[h] == null ? '' : String(o[h])))) }];
    }
    throw new Error(file.name + ': only Excel (.xlsx), CSV or JSON files');
  }

  /* ---------- write (banner, frozen header, colours, filters) ---------- */
  const x = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const col = (n) => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  const FILLS = ['0B1530', '1F6FEB', 'E8F1FF', 'F4F7FB', 'D9FBE8', 'FFF4D6', 'FFE1E6', 'EDE4FF', 'FF7A1A', '0E9A6A'];
  /* style ids: 0 normal,1 header,2 band,3 number,4 green chip,5 amber chip,6 red chip,7 violet chip,8 total row,9 title,10 sub,11 band number,12 total number,13 link */
  const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts>' +
    '<fonts count="7"><font><sz val="10"/><color rgb="FF1C2A3D"/><name val="Segoe UI"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Segoe UI"/></font><font><b/><sz val="10"/><color rgb="FF0B1530"/><name val="Segoe UI"/></font><font><b/><sz val="16"/><color rgb="FFFF7A1A"/><name val="Segoe UI"/></font><font><sz val="9"/><color rgb="FF5D6F86"/><name val="Segoe UI"/></font><font><u/><sz val="10"/><color rgb="FF1F6FEB"/><name val="Segoe UI"/></font><font><b/><sz val="10"/><color rgb="FF0E5A3E"/><name val="Segoe UI"/></font></fonts>' +
    '<fills count="' + (FILLS.length + 2) + '"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' + FILLS.map(c => '<fill><patternFill patternType="solid"><fgColor rgb="FF' + c + '"/></patternFill></fill>').join('') + '</fills>' +
    '<borders count="2"><border/><border><left style="thin"><color rgb="FFD6DFEB"/></left><right style="thin"><color rgb="FFD6DFEB"/></right><top style="thin"><color rgb="FFD6DFEB"/></top><bottom style="thin"><color rgb="FFD6DFEB"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="14">' +
    '<xf fontId="0" borderId="1" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf>' +
    '<xf fontId="1" fillId="3" borderId="1" applyFont="1" applyFill="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    '<xf fontId="0" fillId="5" borderId="1" applyFill="1"><alignment vertical="center" wrapText="1"/></xf>' +
    '<xf fontId="0" numFmtId="164" borderId="1" applyNumberFormat="1"><alignment horizontal="right" vertical="center"/></xf>' +
    '<xf fontId="6" fillId="6" borderId="1" applyFont="1" applyFill="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf fontId="2" fillId="7" borderId="1" applyFont="1" applyFill="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf fontId="2" fillId="8" borderId="1" applyFont="1" applyFill="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf fontId="2" fillId="9" borderId="1" applyFont="1" applyFill="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1"><alignment vertical="center"/></xf>' +
    '<xf fontId="3" applyFont="1"><alignment vertical="center"/></xf><xf fontId="4" applyFont="1"><alignment vertical="center"/></xf>' +
    '<xf fontId="0" fillId="5" numFmtId="164" borderId="1" applyFill="1" applyNumberFormat="1"><alignment horizontal="right" vertical="center"/></xf>' +
    '<xf fontId="1" fillId="2" numFmtId="164" borderId="1" applyFont="1" applyFill="1" applyNumberFormat="1"><alignment horizontal="right" vertical="center"/></xf>' +
    '<xf fontId="5" borderId="1" applyFont="1"><alignment vertical="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const chip = (v) => { const s = String(v).toLowerCase(); if (/live|deployed|done|yes|active|complete/.test(s)) return 4; if (/progress|plan|wip|pending|testing/.test(s)) return 5; if (/hold|no|block|exit|late|absent/.test(s)) return 6; if (/new|idea|admin/.test(s)) return 7; return 0; };
  async function banner(title, sub) {
    const c = document.createElement('canvas'); c.width = 1400; c.height = 150; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 1400, 0); gr.addColorStop(0, '#0b1530'); gr.addColorStop(.55, '#142a5c'); gr.addColorStop(1, '#3b1a5e'); g.fillStyle = gr; g.fillRect(0, 0, 1400, 150);
    for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(160,200,255,' + (Math.random() * .5) + ')'; g.fillRect(Math.random() * 1400, Math.random() * 150, 1.5, 1.5); }
    g.beginPath(); g.arc(78, 75, 42, 0, 7); const rg = g.createRadialGradient(70, 68, 6, 78, 75, 46); rg.addColorStop(0, '#ffd27a'); rg.addColorStop(.6, '#ff7a1a'); rg.addColorStop(1, '#a8300a'); g.fillStyle = rg; g.fill();
    g.beginPath(); g.arc(92, 66, 36, 0, 7); g.fillStyle = '#0b1530'; g.fill();
    g.fillStyle = '#ff7a1a'; g.font = '700 46px Georgia, serif'; g.fillText('OPTUM', 140, 70); g.fillStyle = '#ffd27a'; g.font = '600 17px Segoe UI, Arial'; g.fillText('A L P H A   N E X T G E N   E C L I P S E', 142, 100);
    g.textAlign = 'right'; g.fillStyle = '#ffffff'; g.font = '700 34px Segoe UI, Arial'; g.fillText(title, 1370, 68); g.fillStyle = '#9fc4ff'; g.font = '16px Segoe UI, Arial'; g.fillText(sub, 1370, 100);
    const lg = g.createLinearGradient(0, 0, 1400, 0); ['#00e5ff', '#ff2bd6', '#ffd24a', '#3dff8a'].forEach((cc, i) => lg.addColorStop(i / 3, cc)); g.fillStyle = lg; g.fillRect(0, 144, 1400, 6);
    return new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer());
  }
  /* sheets: [{name, head:[], rows:[[]], widths:[], num:[col idx], chip:[col idx], link:[col idx], total:{label, cols:[idx]}}] */
  async function writeXlsx(fileName, title, sheets) {
    const png = await banner(title, new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }));
    const files = [], wbS = [], wbR = [], ct = [];
    sheets.forEach((S, si) => {
      const n = si + 1, top = 6, head = S.head, H = head.length, num = new Set(S.num || []), ch = new Set(S.chip || []), lk = new Set(S.link || []);
      const pre = [0, 1, 2, 3, 4].map(i => '<row r="' + (i + 1) + '" ht="' + (i === 4 ? 10 : 24) + '" customHeight="1"/>').join('');
      const cell = (r, c, v, s) => { const ref = col(c) + r; if (v === '' || v == null) return '<c r="' + ref + '" s="' + s + '"/>'; if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '" s="' + s + '"><v>' + v + '</v></c>'; return '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>'; };
      let body = '<row r="' + top + '" ht="30" customHeight="1">' + head.map((h, j) => cell(top, j, h, 1)).join('') + '</row>';
      const links = [];
      S.rows.forEach((r, i) => { const rn = top + 1 + i, band = i % 2 === 1;
        body += '<row r="' + rn + '">' + head.map((_, j) => { let v = r[j]; const isN = num.has(j) && v !== '' && v != null && isFinite(+v); if (isN) v = +v;
          const st = ch.has(j) ? chip(v) || (band ? 2 : 0) : lk.has(j) && v ? 13 : isN ? (band ? 11 : 3) : (band ? 2 : 0); if (lk.has(j) && /^https?:/i.test(v || '')) links.push([col(j) + rn, v]); return cell(rn, j, v, st); }).join('') + '</row>'; });
      const last = top + S.rows.length;
      if (S.total) { const rn = last + 1; body += '<row r="' + rn + '" ht="22" customHeight="1">' + head.map((_, j) => j === 0 ? cell(rn, 0, S.total.label || 'TOTAL', 8) : S.total.cols.includes(j) ? '<c r="' + col(j) + rn + '" s="12"><f>SUBTOTAL(9,' + col(j) + (top + 1) + ':' + col(j) + last + ')</f></c>' : cell(rn, j, '', 8)).join('') + '</row>'; }
      const W = (S.widths || head.map(() => 18)).map((w, j) => '<col min="' + (j + 1) + '" max="' + (j + 1) + '" width="' + w + '" customWidth="1"/>').join('');
      const hl = links.length ? '<hyperlinks>' + links.map((l, i) => '<hyperlink ref="' + l[0] + '" r:id="rL' + i + '"/>').join('') + '</hyperlinks>' : '';
      files.push(['xl/worksheets/sheet' + n + '.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><tabColor rgb="FF' + ['FF7A1A', '1F6FEB', '0E9A6A', 'C05AFF', 'FF2BD6', '00B8D9'][si % 6] + '"/></sheetPr><dimension ref="A1:' + col(H - 1) + Math.max(top, last + 1) + '"/><sheetViews><sheetView workbookViewId="0" showGridLines="0" zoomScale="100"><pane ySplit="' + top + '" xSplit="1" topLeftCell="B' + (top + 1) + '" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>' + W + '</cols><sheetData>' + pre + body + '</sheetData>' + (S.rows.length ? '<autoFilter ref="A' + top + ':' + col(H - 1) + last + '"/>' : '') + hl + '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/><drawing r:id="rD"/></worksheet>']);
      files.push(['xl/worksheets/_rels/sheet' + n + '.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rD" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing' + n + '.xml"/>' + links.map((l, i) => '<Relationship Id="rL' + i + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="' + x(l[1]) + '" TargetMode="External"/>').join('') + '</Relationships>']);
      const cx = Math.round(Math.min(Math.max((S.widths || []).reduce((a, b) => a + b, 0), 60), 150) * 7.0 * 9525), cy = Math.round(cx * 150 / 1400);
      files.push(['xl/drawings/drawing' + n + '.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="' + cx + '" cy="' + Math.min(cy, 1150000) + '"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Banner"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rI"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + Math.min(cy, 1150000) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>']);
      files.push(['xl/drawings/_rels/drawing' + n + '.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rI" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/banner.png"/></Relationships>']);
      wbS.push('<sheet name="' + x(String(S.name).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31)) + '" sheetId="' + n + '" r:id="rId' + n + '"/>');
      wbR.push('<Relationship Id="rId' + n + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + n + '.xml"/>');
      ct.push('<Override PartName="/xl/worksheets/sheet' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/drawings/drawing' + n + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>');
    });
    const dn = sheets.map((S, i) => S.rows.length ? '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">\'' + x(String(S.name).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31)) + '\'!$A$6:$' + col(S.head.length - 1) + '$' + (6 + S.rows.length) + '</definedName>' : '').join('');
    files.unshift(['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + ct.join('') + '</Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>' + wbS.join('') + '</sheets>' + (dn ? '<definedNames>' + dn + '</definedNames>' : '') + '</workbook>'],
      ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + wbR.join('') + '<Relationship Id="rS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', STYLES], ['xl/media/banner.png', png]);
    const blob = zip(files);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName.replace(/[^\w .\-()]/g, ' ').replace(/\s+/g, ' ').trim() + '.xlsx'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    return blob.size;
  }
  window.XL = { readAny, writeXlsx };
})();
