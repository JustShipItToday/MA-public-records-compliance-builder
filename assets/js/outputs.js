/* Document generation: complaint PDF, editable Word (.doc), prefilled civil action cover sheet, exhibit binder, ZIP package.
   Uses pdf-lib 1.17.1 and JSZip 3.10.1, vendored in assets/vendor. Everything runs in the browser. */
window.PROut = (function () {
  'use strict';
  const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
  const WIN = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
  function safe(str) {
    return String(str == null ? '' : str).replace(/\t/g, '    ').split('').map(ch => {
      const c = ch.charCodeAt(0);
      if (ch === '\n') return ch;
      if ((c >= 32 && c <= 126) || (c >= 160 && c <= 255) || WIN.includes(ch)) return ch;
      if (ch === '‑' || ch === '‐') return '-';
      if (ch === ' ') return ' ';
      const n = ch.normalize('NFKD').replace(/[̀-ͯ]/g, '');
      return /^[\x20-\x7e]+$/.test(n) ? n : '?';
    }).join('');
  }
  function wrap(text, font, size, width) {
    const out = [];
    safe(text).split('\n').forEach(para => {
      const words = para.split(/ +/); let line = '';
      words.forEach(w => {
        const t = line ? line + ' ' + w : w;
        if (font.widthOfTextAtSize(t, size) <= width) { line = t; return; }
        if (line) out.push(line);
        // Hard-break very long tokens (URLs, email addresses).
        let rest = w;
        while (font.widthOfTextAtSize(rest, size) > width) { let k = rest.length; while (k > 1 && font.widthOfTextAtSize(rest.slice(0, k), size) > width) k--; out.push(rest.slice(0, k)); rest = rest.slice(k); }
        line = rest;
      });
      out.push(line);
    });
    return out;
  }

  /* ---------- Complaint PDF ---------- */
  async function complaintPDF(blocks, meta) {
    const doc = await PDFDocument.create();
    doc.setTitle(safe(meta.title || 'Complaint')); doc.setCreator('Massachusetts Public Records Enforcement Toolkit'); doc.setProducer('pdf-lib');
    const R = await doc.embedFont(StandardFonts.TimesRoman), Bd = await doc.embedFont(StandardFonts.TimesRomanBold), It = await doc.embedFont(StandardFonts.TimesRomanItalic);
    const W = 612, H = 792, M = 72, CW = W - 2 * M, size = 12, dbl = 24, sgl = 14.5;
    let page, y; const pages = [];
    const newPage = () => { page = doc.addPage([W, H]); pages.push(page); y = H - M; };
    newPage();
    const need = h => { if (y - h < M + 10) newPage(); };
    const draw = (t, x, font, sz) => page.drawText(safe(t), { x, y, size: sz || size, font: font || R, color: rgb(0, 0, 0) });
    const center = (t, font, sz) => { const w = (font || R).widthOfTextAtSize(safe(t), sz || size); draw(t, (W - w) / 2, font, sz); };
    const para = (text, opts) => {
      const o = Object.assign({ indent: 0, first: 36, lh: dbl, font: R, gapAfter: 0 }, opts || {});
      const lines = wrap(text, o.font, size, CW - o.indent - 0);
      lines.forEach((ln, i) => { need(o.lh); y -= (i === 0 && o.noLead ? 0 : 0); draw(ln, M + o.indent + (i === 0 ? o.first : 0) - (i === 0 && o.first < 0 ? 0 : 0), o.font); y -= o.lh; });
      y -= o.gapAfter;
    };
    for (const b of blocks) {
      if (b.t === 'caption') {
        center('COMMONWEALTH OF MASSACHUSETTS', Bd); y -= 30;
        draw(`${(b.county || '').toUpperCase()}, ss.`, M); draw('SUPERIOR COURT DEPARTMENT', W - M - Bd.widthOfTextAtSize('SUPERIOR COURT DEPARTMENT', size), Bd); y -= sgl;
        const dk = 'CIVIL ACTION NO. ' + (b.docket || '____________'); draw(dk, W - M - R.widthOfTextAtSize(safe(dk), size)); y -= 26;
        const left = []; wrap(b.plaintiff.toUpperCase() + ',', R, size, 260).forEach(l => left.push(l)); left.push('            Plaintiff,'); left.push(''); left.push('v.'); left.push('');
        b.defendants.forEach((d, i) => wrap(d.toUpperCase() + (i < b.defendants.length - 1 ? ' and' : ','), R, size, 260).forEach(l => left.push(l)));
        left.push('            ' + (b.plural ? 'Defendants.' : 'Defendant.'));
        left.forEach(l => { need(sgl); draw(l, M); draw(')', M + 275); y -= sgl; });
        y -= 18; continue;
      }
      if (b.t === 'title') { wrap(b.text, Bd, size, CW - 40).forEach(l => { need(sgl); center(l, Bd); y -= sgl; }); y -= 4; continue; }
      if (b.t === 'p' && b.center) { wrap(b.text, b.bold ? Bd : R, size, CW).forEach(l => { need(sgl); center(l, b.bold ? Bd : R); y -= sgl; }); y -= 12; continue; }
      if (b.t === 'pb') { newPage(); continue; }
      if (b.t === 'p' && (b.flush || b.single)) { para(b.text, { first: b.flush ? 0 : 36, lh: b.single ? sgl : dbl, font: b.bold ? Bd : R, gapAfter: b.single ? 8 : 0 }); continue; }
      if (b.t === 'h') { need(dbl * 2); y -= 6; center(b.text, Bd); y -= dbl; continue; }
      if (b.t === 'sub') { need(dbl * 2); wrap(b.text, Bd, size, CW).forEach(l => { draw(l, M, Bd); y -= sgl + 4; }); y -= 6; continue; }
      if (b.t === 'np') { para(`${b.n}.  ${b.text}`, { first: 36 }); continue; }
      if (b.t === 'p') { para(b.text, { first: 36 }); continue; }
      if (b.t === 'li') { const lines = wrap(b.text, R, size, CW - 72); lines.forEach((l, i) => { need(dbl); if (i === 0) draw(b.mark + '.', M + 36); draw(l, M + 72); y -= dbl; }); continue; }
      if (b.t === 'sig') {
        need(200); y -= 10;
        const x = M + 252;
        const lead = b.lead == null ? 'Respectfully submitted,' : b.lead;
        if (lead) { wrap(lead, R, size, W - M - x).forEach(l => { draw(l, x); y -= sgl; }); y -= sgl * 0.5; }
        (b.by || '').split('\n').filter(Boolean).forEach(l => { draw(l, x); y -= sgl; });
        y -= 26; page.drawLine({ start: { x, y: y + 10 }, end: { x: W - M, y: y + 10 }, thickness: 0.7, color: rgb(0, 0, 0) });
        b.lines.forEach(l => { wrap(l, R, size, W - M - x).forEach(w => { need(sgl); draw(w, x); y -= sgl; }); });
        y -= 8; if (b.noDate !== true) draw('Dated: ' + (b.date || '____________________'), x); y -= sgl * 2;
        continue;
      }
      if (b.t === 'verify') {
        newPage();
        center('VERIFICATION', Bd); y -= dbl;
        para(`I, ${b.name}, declare under the penalties of perjury that I have read the foregoing Verified Complaint and that the facts stated in it are true to the best of my personal knowledge, except for those facts stated on information and belief, which I believe to be true.`, { first: 36 });
        y -= 30; const x = M + 252;
        page.drawLine({ start: { x, y }, end: { x: W - M, y }, thickness: 0.7, color: rgb(0, 0, 0) }); y -= sgl;
        draw(b.name, x); y -= sgl; draw('Dated: ____________________', x); y -= sgl;
        continue;
      }
    }
    if (meta.exhibits && meta.exhibits.length) {
      newPage(); center('EXHIBITS', Bd); y -= dbl;
      meta.exhibits.forEach(e => { wrap(`Exhibit ${e.label}:  ${e.desc}`, R, size, CW - 20).forEach((l, i) => { need(sgl); draw(l, M + (i ? 20 : 0)); y -= sgl; }); y -= 6; });
    }
    pages.forEach((p, i) => { const t = `${i + 1}`; p.drawText(t, { x: (W - R.widthOfTextAtSize(t, 10)) / 2, y: 36, size: 10, font: R }); });
    return doc.save();
  }

  /* ---------- Editable Word document (.doc via HTML) ---------- */
  function complaintDoc(blocks, meta) {
    const e = window.PR.esc; const parts = [];
    blocks.forEach(b => {
      if (b.t === 'caption') {
        parts.push(`<p align=center><b>COMMONWEALTH OF MASSACHUSETTS</b></p><table width="100%" style="border-collapse:collapse"><tr><td>${e((b.county || '').toUpperCase())}, ss.</td><td align=right><b>SUPERIOR COURT DEPARTMENT</b><br>CIVIL ACTION NO. ${e(b.docket || '____________')}</td></tr></table><br>`);
        parts.push(`<table style="border-collapse:collapse"><tr><td width="330" style="border-right:1px solid #000;padding-right:12px">${e(b.plaintiff.toUpperCase())},<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Plaintiff,<br><br>v.<br><br>${b.defendants.map(d => e(d.toUpperCase())).join(' and<br>')},<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${b.plural ? 'Defendants.' : 'Defendant.'}</td><td></td></tr></table><br>`);
      } else if (b.t === 'title') parts.push(`<p align=center><b>${e(b.text)}</b></p>`);
      else if (b.t === 'h') parts.push(`<p align=center><b>${e(b.text)}</b></p>`);
      else if (b.t === 'sub') parts.push(`<p><b>${e(b.text)}</b></p>`);
      else if (b.t === 'np') parts.push(`<p class=body>${b.n}.&nbsp;&nbsp;${e(b.text)}</p>`);
      else if (b.t === 'pb') parts.push('<br style="page-break-before:always">');
      else if (b.t === 'p' && b.center) parts.push(`<p align=center>${b.bold ? '<b>' + e(b.text) + '</b>' : e(b.text)}</p>`);
      else if (b.t === 'p' && (b.flush || b.single)) parts.push(`<p style="margin:0 0 8pt 0;${b.flush ? '' : 'text-indent:.5in;'}line-height:${b.single ? '115%' : '200%'}">${b.bold ? '<b>' + e(b.text) + '</b>' : e(b.text)}</p>`);
      else if (b.t === 'p') parts.push(`<p class=body>${e(b.text)}</p>`);
      else if (b.t === 'li') parts.push(`<p class=li>${b.mark}.&nbsp;&nbsp;${e(b.text)}</p>`);
      else if (b.t === 'sig') { const lead = b.lead == null ? 'Respectfully submitted,' : b.lead; parts.push(`<p style="margin-left:3.5in">${lead ? e(lead) + '<br>' : ''}${b.by ? e(b.by).replace(/\n/g, '<br>') + '<br>' : ''}<br><br>______________________________<br>${b.lines.map(e).join('<br>')}${b.noDate === true ? '' : '<br>Dated: ' + e(b.date || '____________________')}</p>`); }
      else if (b.t === 'verify') parts.push(`<br style="page-break-before:always"><p align=center><b>VERIFICATION</b></p><p class=body>I, ${e(b.name)}, declare under the penalties of perjury that I have read the foregoing Verified Complaint and that the facts stated in it are true to the best of my personal knowledge, except for those facts stated on information and belief, which I believe to be true.</p><p style="margin-left:3.5in"><br><br>______________________________<br>${e(b.name)}<br>Dated: ____________________</p>`);
    });
    if (meta.exhibits && meta.exhibits.length) parts.push(`<br style="page-break-before:always"><p align=center><b>EXHIBITS</b></p>${meta.exhibits.map(x => `<p>Exhibit ${e(x.label)}: ${e(x.desc)}</p>`).join('')}`);
    return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${e(meta.title || 'Complaint')}</title><style>@page{size:8.5in 11in;margin:1in}body{font-family:"Times New Roman",serif;font-size:12pt}p.body{text-indent:.5in;line-height:200%;margin:0}p.li{margin:0 0 0 .5in;line-height:200%}</style></head><body>${parts.join('\n')}</body></html>`;
  }

  /* ---------- Prefilled civil action cover sheet (overlay on the official form) ---------- */
  async function coverSheet(info) {
    let bytes;
    if (window.COVER_SHEET_B64) bytes = Uint8Array.from(atob(window.COVER_SHEET_B64), c => c.charCodeAt(0));
    else {
      const res = await fetch('assets/forms/superior-court-civil-action-cover-sheet-SC0001.pdf');
      if (!res.ok) throw new Error('Could not load the cover sheet form (' + res.status + ').');
      bytes = await res.arrayBuffer();
    }
    const doc = await PDFDocument.load(bytes);
    const F = await doc.embedFont(StandardFonts.Helvetica), FB = await doc.embedFont(StandardFonts.HelveticaBold);
    const p = doc.getPage(0); const H = p.getHeight();
    const put = (t, x, top, sz, font, maxW) => { if (!t) return; const s = sz || 8; wrap(t, font || F, s, maxW || 240).slice(0, 4).forEach((ln, i) => p.drawText(ln, { x, y: H - top - i * (s + 2), size: s, font: font || F, color: rgb(0.05, 0.1, 0.45) })); };
    const X = (x, top) => p.drawText('X', { x, y: H - top, size: 10, font: FB, color: rgb(0.05, 0.1, 0.45) });
    put(info.county, 400, 61, 9, FB, 100);
    put(info.plaintiff, 52, 75, 8, F, 250);
    put(info.plaintiffAddress, 24, 104, 8, F, 275);
    put(info.defendant, 349, 75, 8, F, 250);
    put(info.defendantAddress, 312, 104, 8, F, 275);
    put(info.plaintiffAttorney, 84, 133, 8, F, 215);
    put(info.plaintiffAttorneyAddress, 24, 161, 8, F, 275);
    put(info.plaintiffBBO, 40, 190, 8, F, 120);
    put(info.defendantAttorney, 380, 133, 8, F, 215);
    put(info.defendantAttorneyAddress, 312, 161, 8, F, 275);
    put(info.code, 52, 228, 9, FB, 60);
    put(info.type, 124, 228, 6.5, F, 215);
    put(info.track, 357, 228, 9, FB, 30);
    X(info.jury ? 418 : 470, 230);
    if (info.otherDescribe) put(info.otherDescribe, 128, 244, 7, F, 300);
    X(184, 270); X(434, 270);
    put(info.damagesNote, 26, 526, 5.5, F, 420);
    put(info.injuryNote, 26, 574, 7, F, 470);
    put(info.related, 26, 712, 7, F, 540);
    // A visible reminder in the margin, outside the form fields.
    p.drawText('Prefilled by the MA Public Records Enforcement Toolkit. Review, then sign and date by hand.', { x: 150, y: 783, size: 6, font: F, color: rgb(0.45, 0.45, 0.45) });
    return doc.save();
  }

  /* ---------- Exhibit binder ---------- */
  async function exhibitBinder(items, onProgress) {
    const out = await PDFDocument.create();
    const F = await out.embedFont(StandardFonts.Helvetica), FB = await out.embedFont(StandardFonts.HelveticaBold), Mono = await out.embedFont(StandardFonts.Courier);
    const problems = []; let bates = 0; const ranges = [];
    const stamp = (pg, label, i, n) => {
      const { width } = pg.getSize(); bates++;
      const t = `Exhibit ${label} - page ${i} of ${n}    PL-${String(bates).padStart(4, '0')}`;
      const w = F.widthOfTextAtSize(t, 8);
      pg.drawRectangle({ x: width - w - 22, y: 8, width: w + 12, height: 14, color: rgb(1, 1, 1), opacity: 0.85 });
      pg.drawText(t, { x: width - w - 16, y: 12, size: 8, font: F, color: rgb(0.1, 0.1, 0.1) });
    };
    for (let k = 0; k < items.length; k++) {
      const it = items[k]; if (onProgress) onProgress(k + 1, items.length, it.file.name);
      const slip = out.addPage([612, 792]);
      const big = `EXHIBIT ${it.label}`;
      slip.drawText(big, { x: (612 - FB.widthOfTextAtSize(big, 40)) / 2, y: 470, size: 40, font: FB });
      wrap(it.desc || it.file.name, F, 13, 440).slice(0, 8).forEach((l, i) => slip.drawText(l, { x: (612 - F.widthOfTextAtSize(l, 13)) / 2, y: 430 - i * 18, size: 13, font: F }));
      if (it.date) { const d = 'Date: ' + window.PR.longDate(it.date); slip.drawText(safe(d), { x: (612 - F.widthOfTextAtSize(safe(d), 11)) / 2, y: 260, size: 11, font: F }); }
      const fname = safe('File: ' + it.file.name); slip.drawText(fname, { x: (612 - F.widthOfTextAtSize(fname, 9)) / 2, y: 240, size: 9, font: F, color: rgb(0.35, 0.35, 0.35) });
      const bytes = new Uint8Array(await it.file.arrayBuffer());
      const type = (it.file.type || '').toLowerCase(); const name = it.file.name.toLowerCase();
      let added = [];
      try {
        if (type === 'application/pdf' || name.endsWith('.pdf')) {
          const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
          const copied = await out.copyPages(src, src.getPageIndices()); copied.forEach(pg => { out.addPage(pg); added.push(pg); });
        } else if (/image\/(png|jpe?g)/.test(type) || /\.(png|jpe?g)$/.test(name)) {
          const img = /png/.test(type) || name.endsWith('.png') ? await out.embedPng(bytes) : await out.embedJpg(bytes);
          const pg = out.addPage([612, 792]); const s = Math.min(540 / img.width, 690 / img.height, 1.5);
          pg.drawImage(img, { x: (612 - img.width * s) / 2, y: 792 - 50 - img.height * s, width: img.width * s, height: img.height * s }); added.push(pg);
        } else if (/^text\//.test(type) || /\.(txt|eml|csv|md|json|html?)$/.test(name)) {
          let text = new TextDecoder().decode(bytes); if (/\.html?$/.test(name)) text = text.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
          const lines = wrap(text, Mono, 9, 500); for (let i = 0; i < lines.length; i += 66) { const pg = out.addPage([612, 792]); lines.slice(i, i + 66).forEach((l, j) => pg.drawText(l, { x: 56, y: 740 - j * 10.5, size: 9, font: Mono })); added.push(pg); }
        } else {
          problems.push(`${it.file.name}: this file type cannot be merged into a PDF. Open it and "Print to PDF," then add the PDF instead. It is still included as an original file in the ZIP.`);
          const pg = out.addPage([612, 792]); wrap('This exhibit is a ' + (type || 'non-PDF') + ' file (' + it.file.name + ') that could not be converted automatically. Print it to PDF and replace this page before filing.', F, 12, 480).forEach((l, i) => pg.drawText(l, { x: 66, y: 700 - i * 16, size: 12, font: F })); added.push(pg);
        }
      } catch (err) {
        problems.push(`${it.file.name}: could not be read (${err.message}). If it is password-protected, print it to a new PDF and try again.`);
        const pg = out.addPage([612, 792]); wrap('This exhibit (' + it.file.name + ') could not be read automatically. Replace this page with a printed copy before filing.', F, 12, 480).forEach((l, i) => pg.drawText(l, { x: 66, y: 700 - i * 16, size: 12, font: F })); added.push(pg);
      }
      const first = bates + 1; added.forEach((pg, i) => stamp(pg, it.label, i + 1, added.length)); ranges.push({ label: it.label, range: added.length > 1 ? `PL-${String(first).padStart(4, '0')} to PL-${String(bates).padStart(4, '0')}` : `PL-${String(first).padStart(4, '0')}` });
    }
    return { bytes: await out.save(), problems, ranges };
  }

  /* ---------- Letters (SPR appeal, compliance letters): single-spaced business letter ---------- */
  // paras: array of strings or { text, bold, indent, gap }
  async function letterPDF(paras, meta) {
    const doc = await PDFDocument.create();
    doc.setTitle(safe((meta && meta.title) || 'Letter')); doc.setCreator('Massachusetts Public Records Enforcement Toolkit');
    const R = await doc.embedFont(StandardFonts.TimesRoman), Bd = await doc.embedFont(StandardFonts.TimesRomanBold);
    const W = 612, H = 792, M = 72, size = 12, lh = 14.5; let page, y; const pages = [];
    const newPage = () => { page = doc.addPage([W, H]); pages.push(page); y = H - M; };
    newPage();
    paras.forEach(p0 => {
      const p = typeof p0 === 'string' ? { text: p0 } : p0;
      const font = p.bold ? Bd : R; const ind = p.indent || 0;
      const lines = wrap(p.text || '', font, size, W - 2 * M - ind);
      lines.forEach(ln => { if (y < M + 20) newPage(); page.drawText(ln, { x: M + ind, y, size, font, color: rgb(0, 0, 0) }); y -= lh; });
      y -= p.gap == null ? lh * 0.6 : p.gap;
    });
    if (pages.length > 1) pages.forEach((pg, i) => { const t = `Page ${i + 1} of ${pages.length}`; pg.drawText(t, { x: (W - R.widthOfTextAtSize(t, 10)) / 2, y: 36, size: 10, font: R }); });
    return doc.save();
  }
  function letterDoc(paras, meta) {
    const e = window.PR.esc;
    const body = paras.map(p0 => { const p = typeof p0 === 'string' ? { text: p0 } : p0; const t = e(p.text || '').replace(/\n/g, '<br>'); return `<p style="margin:0 0 ${p.gap === 0 ? 0 : 9}pt ${p.indent ? (p.indent / 72) + 'in' : '0'}">${p.bold ? '<b>' + t + '</b>' : t}</p>`; }).join('\n');
    return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${e((meta && meta.title) || 'Letter')}</title><style>@page{size:8.5in 11in;margin:1in}body{font-family:"Times New Roman",serif;font-size:12pt}</style></head><body>${body}</body></html>`;
  }
  function letterText(paras) { return paras.map(p => typeof p === 'string' ? p + '\n\n' : (p.text || '') + (p.gap === 0 ? '\n' : '\n\n')).join('').trim(); }

  async function zip(files) {
    const z = new window.JSZip();
    files.forEach(f => z.file(f.path, f.data));
    return z.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  }

  return { complaintPDF, complaintDoc, coverSheet, exhibitBinder, letterPDF, letterDoc, letterText, zip, safe };
})();
