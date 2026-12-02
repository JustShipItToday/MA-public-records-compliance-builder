/* Shared page chrome and helpers. */
window.PR = (function () {
  'use strict';
  const D = window.PRDATA;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const PAGES = [
    ['index.html', 'builder', '🏗️ Complaint Builder'],
    ['spr.html', 'spr', '📨 SPR Appeal Builder'],
    ['primer.html', 'primer', '📚 Public Records Law Primer'],
    ['guide.html', 'guide', '🧭 Filing, Service & Tracking'],
    ['motions.html', 'motions', '⚖️ Motions & Filings'],
    ['court.html', 'court', '🎤 Court Day'],
    ['faq.html', 'faq', '❓ FAQ']
  ];

  function chrome(active, title, lede) {
    const header = document.createElement('header');
    header.className = 'site-header';
    header.innerHTML = `<div class="wrap">
      <button class="theme-toggle" type="button" id="themeToggle" aria-label="Toggle light or dark theme">◐ Theme</button>
      <div class="eyebrow">Massachusetts · Public Records Law enforcement toolkit</div>
      <h1>${esc(title)}</h1>
      <p class="lede">${lede}</p>
      <span class="updated">Last updated ${esc(D.LAST_UPDATED)}</span>
      <nav class="tabs" aria-label="Toolkit sections">${PAGES.map(([href, key, label]) => `<a href="${href}"${key === active ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
    </div>`;
    document.body.prepend(header);
    const foot = document.createElement('footer');
    foot.className = 'site';
    foot.innerHTML = `<p><strong>You must review every document this toolkit produces and sign your own name before filing.</strong> Do not fill in anything reserved for the court, including the docket number, the clerk's signature, or the court seal on a summons. Last updated ${esc(D.LAST_UPDATED)}. Everything you type stays in your browser; nothing is uploaded anywhere.</p>
      <p>Sources: <a href="${D.LINKS.s10}" target="_blank" rel="noopener">G.L. c. 66, § 10</a> · <a href="${D.LINKS.s10A}" target="_blank" rel="noopener">§ 10A</a> · <a href="${D.LINKS.c4s7}" target="_blank" rel="noopener">G.L. c. 4, § 7(26)</a> · <a href="${D.LINKS.sprGuide}" target="_blank" rel="noopener">Secretary of the Commonwealth's Guide to the Public Records Law</a> · <a href="${D.LINKS.sprMirror}" target="_blank" rel="noopener">Searchable SPR determinations</a></p>`;
    document.body.append(foot);
    initTheme();
  }

  function initTheme() {
    let t = null; try { t = localStorage.getItem('pr-theme'); } catch (e) { /* storage unavailable */ }
    if (t) document.documentElement.setAttribute('data-theme', t);
    const btn = $('#themeToggle');
    if (btn) btn.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      const dark = cur ? cur === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      const next = dark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('pr-theme', next); } catch (e) { /* ignore */ }
    });
  }

  /* Help popovers: any element with data-help gets a "?" button after its label text. */
  let helpSeq = 0;
  function helpButton(text) {
    const id = 'help-' + (++helpSeq);
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'help-btn'; btn.textContent = '?';
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', id);
    btn.setAttribute('aria-label', 'What is this? What should I put here?');
    const pop = document.createElement('div');
    pop.className = 'help-pop'; pop.id = id; pop.innerHTML = text;
    btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const open = pop.classList.toggle('open'); btn.setAttribute('aria-expanded', String(open)); });
    return [btn, pop];
  }
  function initHelp(root) {
    $$('[data-help]', root).forEach(el => {
      if (el.dataset.helpReady) return; el.dataset.helpReady = '1';
      const [btn, pop] = helpButton(el.dataset.help);
      el.append(btn);
      const field = el.closest('.field, .check, .card, .repeat-item') || el.parentElement;
      if (el.classList.contains('check-label')) el.closest('.check').after(pop);
      else if (el.tagName === 'LABEL' || el.classList.contains('lbl')) el.after(pop);
      else field.append(pop);
    });
  }

  /* Storage that never breaks the page. */
  const store = {
    get(k, fallback) { try { const v = localStorage.getItem(k); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };

  /* Dates */
  function parseISO(v) { if (!v) return null; const [y, m, d] = v.split('-').map(Number); if (!y || !m || !d) return null; return new Date(y, m - 1, d); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function longDate(v) { const d = typeof v === 'string' ? parseISO(v) : v; return d ? d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''; }
  function isHoliday(d, suffolk) { return D.holidays(d.getFullYear(), suffolk).some(([, h]) => h.getTime() === new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()); }
  function isBusinessDay(d, suffolk) { const w = d.getDay(); return w !== 0 && w !== 6 && !isHoliday(d, suffolk); }
  // Count N business days after the start date (the start date itself is not counted).
  function addBusinessDays(start, n, suffolk) { const d = new Date(start); let c = 0; while (c < n) { d.setDate(d.getDate() + 1); if (isBusinessDay(d, suffolk)) c++; } return d; }
  function addCalendarDays(start, n) { const d = new Date(start); d.setDate(d.getDate() + n); return d; }
  function businessDaysBetween(a, b, suffolk) { if (!a || !b || b <= a) return 0; const d = new Date(a); let c = 0; while (d < b) { d.setDate(d.getDate() + 1); if (isBusinessDay(d, suffolk)) c++; } return c; }

  function download(name, blobOrText, type) {
    const blob = blobOrText instanceof Blob ? blobOrText : new Blob([blobOrText], { type: type || 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'document'; }
  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:#123659;color:#fff;padding:10px 16px;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.25);z-index:50;font-weight:600;max-width:90vw'; document.body.append(t); }
    t.textContent = msg; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => { t.style.display = 'none'; }, 3500);
  }
  function list(items, conj) { const a = items.filter(Boolean); if (a.length <= 1) return a.join(''); if (a.length === 2) return a.join(' ' + (conj || 'and') + ' '); return a.slice(0, -1).join('; ') + '; ' + (conj || 'and') + ' ' + a[a.length - 1]; }

  return { $, $$, esc, chrome, initHelp, store, parseISO, iso, longDate, isBusinessDay, addBusinessDays, addCalendarDays, businessDaysBetween, download, slug, toast, list };
})();
