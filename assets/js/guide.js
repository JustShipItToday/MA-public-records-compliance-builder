/* Filing, Service & Tracking page: personalized plan from the Complaint Builder draft, a case timeline, calendar export, and a case log. */
(function () {
  'use strict';
  const { $, $$, esc, chrome, initHelp, store, parseISO, iso, longDate, addCalendarDays, addBusinessDays, download, toast } = window.PR;
  const D = window.PRDATA, P = window.PRPlan, C = window.PRComplaint;
  chrome('guide', 'Filing, Service & Tracking', 'Your step-by-step plan: where to file, e-filing or in person, getting the summons, serving by sheriff or certified mail, and what to watch every day once the case is moving. Things are slow, and then they happen very fast.');

  const s = store.get('pr-builder-v1', null);
  const g = Object.assign({ filed: '', served: '', docket: '', motion: '', mailed: false, log: [] }, store.get('pr-guide-v1', {}));
  if (!g.filed && s && s.plannedFileDate) g.filed = s.plannedFileDate;
  const save = () => store.set('pr-guide-v1', g);

  const di = s ? C.defInfo(s) : null;
  $('#gIntro').innerHTML = s && s.defName
    ? `<div class="good" style="margin-top:0"><p><b>Personalized for:</b> ${esc(s.isMinor ? (s.minorInitials || '') + ', a minor, by next friend ' + (s.nextFriendName || '') : s.plaintiffName || 'you')} v. ${esc(s.defName)}${di && di.county ? ` · <b>${esc(di.county)} Superior Court</b>` : ''}. This plan reads your Complaint Builder answers saved in this browser. Change them in the <a href="index.html">🏗️ Complaint Builder</a>.</p></div>`
    : '<div class="notice" style="margin-top:0"><p><b>No Complaint Builder draft found in this browser,</b> so this is the general plan. Fill in Steps 1–2 of the <a href="index.html">🏗️ Complaint Builder</a> (who you are and who the defendant is) to get the exact courthouse, sheriff and service method for your case.</p></div>';

  const plan = P.plan(s || { repMode: 'self', defType: '', requests: [] });
  const ids = plan.map((sec, i) => 'p' + i);
  $('#gPlan').innerHTML = plan.map((sec, i) => `<section class="card" id="${ids[i]}"><h2 style="margin-top:0">${esc(['📍', '✅', '💻', '🏛️', '📬', '⚡', '📆', '🆘'][i] || '•')} ${esc(sec.h)}</h2><ol>${sec.items.map(t => `<li>${linkify(esc(t))}</li>`).join('')}</ol></section>`).join('');
  $('#gnav').innerHTML = '<div class="navtitle">Your plan</div><a href="#gIntro"><span class="n">🗓️</span>At a glance</a>' + plan.map((sec, i) => `<a href="#${ids[i]}"><span class="n">${i + 1}</span>${esc(sec.h.replace(/\s*\(.*\)$/, ''))}</a>`).join('') + '<a href="#log"><span class="n">📒</span>Case log</a>';
  function linkify(t) { return t.replace(/(https?:\/\/[^\s<)]+[^\s<).,;:])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>'); }

  /* Timeline */
  function dates() {
    const out = []; const f = parseISO(g.filed), sv = parseISO(g.served), m = parseISO(g.motion);
    if (f) { out.push(['Complaint filed', f, 'Keep the clerk-stamped first page or the eFileMA acceptance email.']); out.push(['Last day to serve the defendant (Rule 4(j))', addCalendarDays(f, 90), 'File proof of service right after. If service is not made within 90 days, the case can be dismissed unless you show good cause; ask for more time before the deadline if needed.']); }
    if (sv) { out.push(['Defendant served', sv, 'File the return of service or your affidavit of service with the green card / USPS proof.']); out.push(['Answer or Rule 12 motion due (20 days after service, Rule 12(a))', addCalendarDays(sv, 20), 'If nothing arrives and nothing is on the docket, you may request a default under Rule 55(a). Expect a lawyer for the defendant to appear first and perhaps ask for more time.']); }
    if (m) out.push([`Your Rule 9A opposition must be SERVED on the other side (10 days${g.mailed ? ' + 3 for mail' : ''})`, addCalendarDays(m, 10 + (g.mailed ? 3 : 0)), 'Serve it on the moving party, not the court; the moving party files the whole package. Read Superior Court Rule 9A for the details, including the longer schedule for summary judgment.']);
    return out.sort((a, b) => a[1] - b[1]);
  }
  function renderTimeline() {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const d = dates();
    $('#gTimeline').innerHTML = d.length ? d.map(([h, dt, note]) => { const days = Math.round((dt - now) / 864e5); return `<div class="t"><b>${esc(longDate(dt))} · ${esc(h)}</b><span class="opt" style="font-size:13px">${days === 0 ? 'Today' : days > 0 ? 'In ' + days + ' day' + (days === 1 ? '' : 's') : Math.abs(days) + ' day' + (days === -1 ? '' : 's') + ' ago'}</span><div>${esc(note)}</div></div>`; }).join('') : '<p class="opt">Enter a filing date to start your timeline.</p>';
    $('#gDocket').value = g.docket;
  }
  const bind = (id, key, prop) => { const el = $('#' + id); el[prop || 'value'] = g[key] || (prop ? false : ''); el.addEventListener(prop ? 'change' : 'input', () => { g[key] = el[prop || 'value']; save(); renderTimeline(); }); };
  bind('gFiled', 'filed'); bind('gServed', 'served'); bind('gDocket', 'docket'); bind('gMotion', 'motion'); bind('gMailed', 'mailed', 'checked');
  renderTimeline();

  /* Calendar export (.ics), all-day events */
  const icsDate = d => iso(d).replace(/-/g, '');
  const icsEsc = t => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  $('#gIcs').addEventListener('click', () => {
    const d = dates(); if (!d.length) { toast('Enter a filing date first.'); return; }
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const ev = d.map(([h, dt, note], i) => { const end = addCalendarDays(dt, 1); return ['BEGIN:VEVENT', `UID:pr-${icsDate(dt)}-${i}@ma-public-records-toolkit`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${icsDate(dt)}`, `DTEND;VALUE=DATE:${icsDate(end)}`, `SUMMARY:${icsEsc((g.docket ? g.docket + ': ' : '') + h)}`, `DESCRIPTION:${icsEsc(note)}`, 'BEGIN:VALARM', 'TRIGGER:-P3D', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(h)}`, 'END:VALARM', 'END:VEVENT'].join('\r\n'); });
    download('public-records-case-dates.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MA Public Records Toolkit//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n', 'text/calendar');
    toast('Calendar file downloaded 📅 (each date has a 3-day reminder)');
  });
  $('#gTxt').addEventListener('click', () => download('filing-service-tracking-plan.txt', P.toText(s || { repMode: 'self', requests: [] })));

  /* Case log */
  function renderLog() {
    const rows = g.log.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    $('#lRows').innerHTML = rows.length ? rows.map(r => `<tr><td>${esc(longDate(r.date) || '')}</td><td>${esc(r.what)}</td><td>${esc(longDate(r.due) || '')}</td><td><button type="button" class="btn small danger" data-del="${esc(r.id)}">Delete</button></td></tr>`).join('') : '<tr><td colspan="4" class="opt">Nothing logged yet.</td></tr>';
  }
  $('#lDate').value = iso(new Date());
  $('#lAdd').addEventListener('click', () => { const what = $('#lWhat').value.trim(); if (!what) { toast('Describe what happened first.'); return; } g.log.push({ id: String(Date.now()), date: $('#lDate').value, what, due: $('#lDue').value }); save(); $('#lWhat').value = ''; $('#lDue').value = ''; renderLog(); });
  $('#lRows').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; g.log = g.log.filter(r => r.id !== b.dataset.del); save(); renderLog(); });
  $('#lCsv').addEventListener('click', () => { const q = v => '"' + String(v || '').replace(/"/g, '""') + '"'; download('case-log.csv', 'Date,What happened,Next due\n' + g.log.map(r => [r.date, r.what, r.due].map(q).join(',')).join('\n'), 'text/csv'); });
  renderLog();
  initHelp(document);
})();
