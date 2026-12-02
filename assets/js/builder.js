/* Complaint Builder page controller. */
(function () {
  'use strict';
  const { $, $$, esc, chrome, initHelp, store, longDate, iso, download, slug, toast, parseISO, addCalendarDays } = window.PR;
  const D = window.PRDATA, C = window.PRComplaint, O = window.PROut, P = window.PRPlan;
  chrome('builder', 'Public Records Complaint Builder', 'Build a Massachusetts Superior Court complaint to enforce the Public Records Law against any agency or municipality: a prefilled civil action cover sheet, a labeled exhibit binder, and a personalized filing, service and tracking plan.');

  const schema = window.BUILDER_SCHEMA.slice();
  schema.push({
    id: 'generate', no: '9', title: 'Cover sheet choices, review and download',
    hint: 'Everything below is generated in your browser. Review it line by line, then sign your name before filing. Do not fill in anything reserved for the court: the docket number, the clerk\'s signature, or the court seal.',
    fields: [
      { id: 'coverCode', type: 'select', label: 'Cover sheet case type code', blank: false, options: [
        ['AD1', 'AD1 — Equity Action involving Commonwealth, Municipality, MBTA, etc. (Track A) — suggested'],
        ['AE1', 'AE1 — Administrative Action involving Commonwealth, Municipality, MBTA, etc. (Track A)'],
        ['D13', 'D13 — Declaratory Judgment, G.L. c. 231A (Track A)'],
        ['E03', 'E03 — Certiorari Action, G.L. c. 249, § 4 (Track X) — only for challenging an SPR decision; not this complaint']
      ], help: '<p>The cover sheet instructions say to choose an "AC" category (Actions Involving the State/Municipality) when ANY party is the Commonwealth, a municipality, or another governmental entity. A § 10A(c) case asks for injunctive and declaratory (equitable) relief against a government body, so the builder suggests <b>AD1</b>.</p><p>Clerks may prefer another code; this is one of the questions in the Law Library list. The clerk can correct the code; choosing a reasonable one in good faith is what matters.</p>' },
      { id: 'plannedFileDate', type: 'date', label: 'Date you plan to file', optional: true, help: 'Used to compute your 90-day service deadline (Mass. R. Civ. P. 4(j)) in the filing plan.' }
    ],
    after: `<div class="btnrow">
      <button type="button" class="btn" id="btnPreview">👀 Preview complaint text</button>
      <button type="button" class="btn primary" id="btnPdf">📄 Complaint PDF</button>
      <button type="button" class="btn" id="btnDoc">✏️ Editable Word (.doc)</button>
      <button type="button" class="btn" id="btnCover">🗂️ Prefilled cover sheet PDF</button>
      <button type="button" class="btn" id="btnExhibits">📎 Exhibit binder PDF</button>
      <button type="button" class="btn accent" id="btnZip">📦 Full filing package (.zip)</button>
    </div>
    <div id="genStatus" class="info hidden" role="status"></div>
    <div class="notice"><p><b>You must review this and sign your name before filing.</b> Do not fill in anything else reserved for the court, including the civil action (docket) number, the clerk's signature, or the court seal on the summons.</p><p>Then open <a href="guide.html">🧭 Filing, Service &amp; Tracking</a> for your personalized step-by-step plan.</p></div>
    <pre class="preview hidden" id="fullPreview" tabindex="0" aria-label="Complaint preview"></pre>`
  });

  const nav = $('#stepnav');
  nav.innerHTML = '<div class="navtitle">Steps</div>' + schema.map(s => `<a href="#${s.id}" data-nav="${s.id}"><span class="n">${esc(s.no)}</span>${esc(s.title.split(/[,(]/)[0])}</a>`).join('') +
    '<div class="navtitle" style="margin-top:10px">Draft</div><a href="#" id="navSave"><span class="n">💾</span>Save draft file</a><a href="#" id="navLoad"><span class="n">📂</span>Load draft file</a><a href="#" id="navClear"><span class="n">🧹</span>Clear everything</a>';

  const today = iso(new Date());
  const form = window.PRForm.create({
    root: $('#form'), schema, storageKey: 'pr-builder-v1',
    defaults: { minorCaptionMode: 'full', repMode: 'self', asOfDate: today, relief: ['declare', 'produce', 'search', 'index', 'expedite', 'costs'], coverCode: 'AD1', requests: [{}] },
    onChange: s => { if (ready) update(s); },
    onRender: () => { if (ready) renderEvidence(); }
  });
  let ready = false;

  /* County autofill: when the defendant's name (or address) names a Massachusetts city or town, set the county. */
  let autoCounty = null;
  $('#form').addEventListener('change', e => {
    const k = e.target.dataset && e.target.dataset.key; if (k !== 'defName' && k !== 'defAddress') return;
    const st = form.state; const dt = D.DEFENDANT_TYPES.find(d => d.v === st.defType); if (dt && dt.venue === 'suffolk') return;
    const hit = D.countyOf(st.defName) || (k === 'defAddress' ? D.countyOf(st.defAddress) : null); if (!hit) return;
    if (st.defCounty && st.defCounty !== autoCounty) { if (st.defCounty !== hit.county) toast(`Heads up: ${hit.town} is in ${hit.county} County, but ${st.defCounty} is selected.`); return; }
    if (st.defCounty === hit.county) return;
    autoCounty = hit.county; st.defCounty = hit.county; form.save(); form.render(); update(st);
    toast(`📍 ${hit.town} is in ${hit.county} County. County filled in for you.`);
  });

  /* ---------- Evidence (kept in this browser's IndexedDB and carried in the draft file) ---------- */
  const EV = window.PREvidence;
  const persistMeta = () => EV.saveMeta(evidence);
  const evidence = []; // { id, file, label, desc, category, date }
  let evSeq = 0;
  function labelFor(i) { let s = ''; i += 1; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function relabel() { evidence.forEach((e, i) => { e.label = labelFor(i); }); }
  function renderEvidence() {
    const mount = $('#evidenceMount'); if (!mount) return;
    const cats = new Set(evidence.map(e => e.category));
    const recs = [
      ['Original request', 'Your original request (exact copy)'],
      ['Proof of delivery / receipt', 'Proof it was received (portal confirmation, acknowledgment, sent email with date/time)'],
      ['Custodian response', 'Every response from the government body'],
      ['Follow-up correspondence', 'Every follow-up email or letter you sent, and every reply'],
      ['Proof of no response (sent folder / portal status)', 'Screenshots proving no response (sent folder, portal status page showing "open," no reply)'],
      ['Portal screenshot', 'A few portal screenshots (request page, status, message history)'],
      ['SPR appeal petition', 'Your SPR appeal, if any, and the email sending it'],
      ['SPR determination / order', 'Each SPR determination and any later SPR correspondence'],
      ['Fee estimate or invoice', 'Fee estimate or invoice (if fees are at issue)'],
      ['Evidence records exist', 'Anything proving missing records exist'],
      ['Records produced (sample)', 'Samples of what was produced, especially redacted pages']
    ];
    mount.innerHTML = `
      <div class="subhead">Recommended exhibits: attach a PDF of every communication</div>
      <div class="checks one">${recs.map(([c, t]) => `<div class="check" style="cursor:default"><span aria-hidden="true">${cats.has(c) ? '✅' : '⬜'}</span><span>${esc(t)}</span></div>`).join('')}</div>
      <p class="hint" style="margin-top:10px">Tip: in your email program, open each message and use "Print → Save as PDF." For portals, take full-page screenshots (PNG/JPG) that show the date. The builder merges PDFs, PNGs, JPGs and plain-text files; other formats are kept as originals in the ZIP.</p>
      <div class="dropzone" id="drop" tabindex="0" role="button" aria-label="Add exhibit files">Drop files here or <button type="button" class="btn small" id="pick">choose files</button><input type="file" id="fileInput" multiple hidden accept=".pdf,.png,.jpg,.jpeg,.txt,.eml,.csv,.html,.htm,.json,.md,.doc,.docx,.msg,.xlsx,.xls"></div>
      <div id="evList">${evidence.map((e, i) => `
        <div class="evi" data-id="${e.id}">
          <div><div class="tag">Exhibit ${e.label}</div><div class="meta">${esc((e.file.size / 1024).toFixed(0))} KB</div></div>
          <div class="grid">
            <div class="field full"><label for="d${e.id}" data-help="Describe the exhibit the way you will refer to it: for example 'Email from Records Access Officer to Plaintiff, March 4, 2026, denying the Request.' This text appears on the exhibit cover page and in the exhibit list.">Description</label><input type="text" id="d${e.id}" data-ev="desc" value="${esc(e.desc)}"></div>
            <div class="field"><label for="c${e.id}" data-help="Used to check off the recommended-exhibit list and to sort the index.">Category</label><select id="c${e.id}" data-ev="category">${D.EVIDENCE_CATEGORIES.map(c => `<option${c === e.category ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
            <div class="field"><label for="t${e.id}" data-help="The date of the document itself (for example the date the email was sent).">Document date</label><input type="date" id="t${e.id}" data-ev="date" value="${esc(e.date || '')}"></div>
            <div class="field full meta">File: ${esc(e.file.name)}</div>
          </div>
          <div class="btnrow" style="margin:0;flex-direction:column">
            <button type="button" class="btn small" data-mv="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
            <button type="button" class="btn small" data-mv="1" ${i === evidence.length - 1 ? 'disabled' : ''} aria-label="Move down">↓</button>
            <button type="button" class="btn small danger" data-del aria-label="Remove">✕</button>
          </div>
        </div>`).join('')}</div>
      ${evidence.length ? `<p class="hint">💾 Saved on this device: these files, descriptions, categories and dates stay in this browser when you reload, and <b>Save draft file</b> carries them (with every caption and note) to another computer.</p>` : '<p class="hint">No exhibits added yet. Files you add stay on this device: they are kept in this browser between visits and included in your <b>Save draft file</b>.</p>'}`;
    initHelp(mount);
    const input = $('#fileInput'); $('#pick').addEventListener('click', e => { e.stopPropagation(); input.click(); });
    input.addEventListener('change', () => { addFiles(input.files); input.value = ''; });
    const drop = $('#drop');
    drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('drag'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('drag'); }));
    drop.addEventListener('drop', e => addFiles(e.dataTransfer.files));
    $$('#evList .evi').forEach(row => {
      const item = evidence.find(x => x.id === +row.dataset.id);
      row.addEventListener('input', e => { const k = e.target.dataset.ev; if (k) { item[k] = e.target.value; persistMeta(); if (k === 'category') renderEvidence(); update(); } });
      row.addEventListener('change', e => { const k = e.target.dataset.ev; if (k) { item[k] = e.target.value; persistMeta(); } if (k === 'category') renderEvidence(); });
      row.addEventListener('click', e => {
        const mv = e.target.closest('[data-mv]'); const del = e.target.closest('[data-del]');
        const i = evidence.indexOf(item);
        if (mv) { const j = i + +mv.dataset.mv; if (j >= 0 && j < evidence.length) { evidence.splice(i, 1); evidence.splice(j, 0, item); relabel(); persistMeta(); renderEvidence(); update(); } }
        if (del) { evidence.splice(i, 1); EV.delFile(item.id); relabel(); persistMeta(); renderEvidence(); update(); }
      });
    });
  }
  function guessCategory(name) {
    const n = name.toLowerCase();
    if (/spr|supervisor/.test(n)) return /appeal|petition/.test(n) ? 'SPR appeal petition' : 'SPR determination / order';
    if (/screenshot|screen shot|portal|nextrequest|govqa/.test(n)) return 'Portal screenshot';
    if (/request/.test(n)) return 'Original request';
    if (/fee|invoice|estimate/.test(n)) return 'Fee estimate or invoice';
    if (/response|reply|denial/.test(n)) return 'Custodian response';
    return 'Follow-up correspondence';
  }
  function addFiles(list, quiet) {
    const added = Array.from(list || []).map(f => f instanceof File ? { file: f } : f).map(x => ({ id: ++evSeq, file: x.file, desc: x.desc != null ? x.desc : x.file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' '), category: x.category || guessCategory(x.file.name), date: x.date || '' }));
    added.forEach(e => { evidence.push(e); EV.putFile(e.id, e.file); });
    relabel(); persistMeta(); renderEvidence(); update();
    if (!quiet) toast(`${added.length} file${added.length === 1 ? '' : 's'} added as exhibits`);
  }
  async function restoreEvidence() {
    const saved = await EV.loadAll(); if (!saved.length) return;
    evSeq = Math.max(evSeq, ...saved.map(x => x.id || 0));
    saved.forEach(x => evidence.push({ id: x.id, file: x.file, desc: x.desc, category: x.category, date: x.date }));
    relabel(); renderEvidence(); update();
  }
  async function draftJSON() {
    let ev = []; try { ev = await EV.toDraft(evidence); } catch (e) { ev = []; }
    return JSON.stringify({ tool: 'ma-public-records-complaint-builder', version: 2, saved: new Date().toISOString(), state: form.state, evidence: ev }, null, 2);
  }

  /* ---------- Dynamic guidance boxes ---------- */
  function renderVenue(s) {
    const box = $('#venueBox'); if (!box) return;
    if (!s.defType) { box.innerHTML = ''; return; }
    const di = C.defInfo(s); const t = di.type;
    const court = D.COUNTIES[di.county];
    box.innerHTML = `<div class="info"><p><b>Venue:</b> ${di.isAgency ? 'Suffolk Superior Court (required for agencies by § 10A(c))' : di.venueUnclear ? 'Needs confirmation: agency → Suffolk; municipality → county where located.' : (di.county ? di.county + ' County Superior Court (county where the municipality is located, § 10A(c))' : 'choose the county above')}</p>
      ${court ? `<p><b>Courthouse:</b> ${esc(court.court)}, ${esc(court.addr)}. <a href="${D.LINKS.courtLocator}" target="_blank" rel="noopener">Confirm on the official locations page</a>.</p>` : ''}
      <p><b>About this type:</b> ${esc(t.help)}</p>
      <p><b>Production cap in a § 10(b) response:</b> ${di.isAgency ? '15 business days after receipt (agency)' : '25 business days after receipt (municipality)'}, unless you agreed to more time or the Supervisor granted an extension.</p></div>
      <details class="faq"><summary>Bodies the public records law does not cover</summary><ul>${D.NOT_COVERED.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
  }
  function renderMinor(s) {
    const box = $('#minorGuidance'); if (!box) return;
    if (!s.isMinor) { box.innerHTML = ''; return; }
    const g = [];
    g.push(`<p><b>Next friend / guardian ad litem.</b> Under <a href="${D.LINKS.rule17}" target="_blank" rel="noopener">Mass. R. Civ. P. 17(b)</a>, a minor without an appointed representative "may sue by his next friend or by a guardian ad litem," and the court "shall appoint a guardian ad litem" for a minor not otherwise represented, or "make such other order as it deems proper for the protection" of the minor. Expect the judge to look at whether the next friend can fairly protect the minor's interests.</p>`);
    if (s.nextFriendIsLawyer && s.nextFriendIsLawyer !== 'yes') g.push(`<p class="bad"><b>A lawyer is strongly recommended.</b> Federal courts in Massachusetts hold that a non-attorney parent "must be represented by counsel in bringing an action on behalf of his or her child." No reported Massachusetts appellate decision squarely resolves the question in state court, so ask the Law Library (it is on the question list) and plan for a lawyer to sign. ${s.nextFriendIsLawyer === 'yes_inactive' ? 'An inactive Massachusetts license generally does not allow practicing law; check your status with the Board of Bar Overseers.' : ''}${s.nextFriendIsLawyer === 'other_state' ? 'A license from another state does not allow practice in Massachusetts courts without admission (for example, pro hac vice with local counsel).' : ''}</p>`);
    if (s.minorWhoRequested === 'parent') g.push('<p class="good"><b>Simplest route:</b> the parent or guardian who made the request can sue in their own name as the requester. Consider unchecking the minor box.</p>');
    const emp = s.parentEmployed;
    if (emp && emp !== 'no') {
      const roles = s.parentRole || [];
      g.push(`<p><b>Conflict-of-interest law (G.L. c. 268A).</b> ${C.defInfo(s).isAgency ? 'For a state employee, <a href="' + D.LINKS.c268As4 + '" target="_blank" rel="noopener">§ 4</a> restricts acting as agent or attorney for anyone other than the Commonwealth in matters in which the Commonwealth is a party or has a direct and substantial interest, with a similar family exception.' : '<a href="' + D.LINKS.c268As17 + '" target="_blank" rel="noopener">§ 17(c)</a> says no municipal employee shall "act as agent or attorney for anyone other than the city or town or municipal agency in prosecuting any claim against the same city or town."'} The statute contains an exception: it "shall not prevent a municipal employee … from acting, with or without compensation, as agent or attorney for or otherwise aiding or assisting members of his immediate family … except in those matters in which he has participated or which are the subject of his official responsibility; provided, that the official responsible for appointment to his position approves." Violations can carry criminal penalties.</p>`);
      g.push('<ul>' + [
        'Suing in your OWN name, as the person who made the request, is different from acting as agent or attorney for someone else. If the employed parent made the request personally, ask the State Ethics Commission whether § 17/§ 4 is triggered at all.',
        'Serving as next friend for your child is "acting as agent … for … immediate family." Get WRITTEN approval from the official who appointed you to your job, and request free, confidential written advice from the <a href="' + D.LINKS.ethics + '" target="_blank" rel="noopener">State Ethics Commission</a> BEFORE filing.',
        roles.includes('handled') || roles.includes('records') ? '<b>You participated in, or have official responsibility for, this matter or these records.</b> The family exception does not apply to matters you participated in or that are within your official responsibility. Strongly consider having the OTHER parent, another relative, or a court-appointed guardian ad litem serve as next friend.' : 'Make sure you have not participated, and do not participate, in handling this request at work. Do not use work access, systems or confidential information for the case (see also § 23(c)).',
        roles.includes('attorney_legal') ? '<b>Attorney in the body\'s legal office:</b> you cannot represent your child against your own employer or client. The lawyer ethics rules on conflicts (Mass. R. Prof. C. 1.7, and 1.10 imputing conflicts across a legal office) and § 17/§ 4 point the same way. Someone else must be counsel and, ideally, next friend.' : '',
        roles.includes('attorney_other') ? '<b>Licensed attorney in a non-legal role:</b> c. 268A still applies to you as an employee, and representing a family member against your employer requires the approval described above. Consider independent counsel.' : '',
        roles.includes('elected') ? '<b>Elected or appointed official:</b> the State Ethics Commission has found some officials, such as a selectman, ineligible for § 17 exemptions in particular circumstances. Get written advice before acting.' : '',
        roles.includes('special') ? '<b>Special municipal employee:</b> § 17 applies to you only for matters you participated in, that were within your official responsibility within the past year, or that are pending in your agency (with a 60-day-per-year exception for the last category).' : '',
        emp === 'both' ? 'Both parents are employed by the defendant: a relative or a court-appointed guardian ad litem as next friend may be the cleanest path.' : (emp === 'one' ? 'The non-employed parent can serve as next friend, which may avoid most c. 268A issues for the employed parent.' : ''),
        'Separately, protect your job: keep the case off work time and work devices, and document everything. Retaliation for protected activity may have separate remedies; talk to a lawyer if it happens.'
      ].filter(Boolean).map(x => `<li>${x}</li>`).join('') + '</ul>');
      if (s.parentApproval === 'denied') g.push('<p class="bad"><b>Approval was denied.</b> The employed parent should not act as next friend or advocate in this case. Use the other parent, a relative, or ask the court to appoint a guardian ad litem.</p>');
    }
    box.innerHTML = `<div class="notice">${g.join('')}</div>`;
  }

  /* ---------- Sidebar ---------- */
  function update(s) {
    s = s || form.state;
    renderVenue(s); renderMinor(s);
    const miss = C.missing(s);
    const pill = $('#statusPill'); pill.textContent = miss.length ? `${miss.length} item${miss.length === 1 ? '' : 's'} needed` : 'Ready to generate';
    pill.className = 'pill ' + (miss.length ? 'no' : 'ok');
    $('#missingList').innerHTML = miss.slice(0, 12).map(m => `<li>${esc(m)}</li>`).join('') + (miss.length > 12 ? `<li>and ${miss.length - 12} more</li>` : '');
    // Deadlines
    const di = C.defInfo(s); const dls = C.deadlines(s);
    const parts = dls.map(d => `<dt>Request ${d.i + 1}</dt><dd>received ${longDate(d.rec)}<br>10-business-day response due: <b>${longDate(d.resp)}</b><br>Production cap (${di.isAgency ? '15' : '25'} business days): <b>${longDate(d.cap)}</b></dd>`);
    const firstResp = parseISO(s.responseDate) || (dls[0] && dls[0].rec);
    if (firstResp) parts.push(`<dt>SPR appeal</dt><dd>Within 90 days of the response (or of the request if none): by <b>${longDate(addCalendarDays(firstResp, 90))}</b>. You can still sue under § 10A(c) without an SPR appeal.</dd>`);
    $('#deadlines').innerHTML = parts.length ? `<dl class="kv">${parts.join('')}</dl><p class="opt">Estimated with Massachusetts legal holidays${di.county === 'Suffolk' ? ' and Suffolk County holidays' : ''}; confirm any office closures.</p>` : '<p class="opt">Enter the date your request was received (Step 3).</p>';
    // Fee calculator
    const feeOn = (s.issues || []).some(v => v === 'fees' || v === 'fee_waiver');
    $('#feeCard').classList.toggle('hidden', !feeOn);
    if (feeOn) {
      const f = C.feeMax(s);
      $('#feeOut').innerHTML = f.lateBar ? `<p class="big">$0.00</p><p>No fee may be charged: no timely § 10(b) response (§ 10(e)).</p>` :
        `<p class="big">$${f.max.toFixed(2)}</p><p>Max lawful fee from their numbers: ${f.chargeable.toFixed(2)} chargeable hours × $${f.capRate.toFixed(2)}/hr${f.free ? ` (first ${f.free} hours free)` : ''}${f.redact ? `, excluding ${f.redact} redaction hours` : ''}, plus $${f.copies.toFixed(2)} copies.</p>${f.demanded ? `<p>Demanded: <b>$${f.demanded.toFixed(2)}</b>${f.demanded > f.max + 0.005 ? ` — <b>$${(f.demanded - f.max).toFixed(2)} over</b>` : ''}</p>` : ''}${s.feePop === 'unknown' ? '<p class="opt">Population unknown: calculated without the 2 free hours. The records access officer has the burden of providing the population figure.</p>' : ''}`;
    }
    // Step completion marks
    $$('#stepnav [data-nav]').forEach(a => { const sec = document.getElementById(a.dataset.nav); a.classList.toggle('hidden', !!(sec && sec.classList.contains('hidden'))); });
    if (!$('#fullPreview').classList.contains('hidden')) showPreview();
  }

  function exhibitsMeta() { return evidence.map(e => ({ label: e.label, desc: e.desc + (e.date ? ' (' + longDate(e.date) + ')' : '') })); }
  function blocks() { return C.build(form.state); }
  function showPreview() { const pre = $('#fullPreview'); pre.textContent = C.toText(blocks(), exhibitsMeta()); pre.classList.remove('hidden'); }
  function guard() {
    const miss = C.missing(form.state);
    if (miss.length) { alert('Before generating, please complete:\n\n• ' + miss.join('\n• ')); const m = miss[0].match(/Step (\w+)/); if (m) { const sec = schema.find(x => x.no === m[1]); if (sec) document.getElementById(sec.id).scrollIntoView(); } return false; }
    return true;
  }
  function status(msg) { const el = $('#genStatus'); el.textContent = msg; el.classList.remove('hidden'); }
  const baseName = () => 'complaint-' + slug(form.state.defName || 'defendant');

  function coverInfo(s) {
    const di = C.defInfo(s); const atty = ['self_attorney', 'attorney_for_client', 'represented'].includes(s.repMode);
    const code = s.coverCode || 'AD1';
    const types = { AD1: 'Equity v. govt. body: Public Records, c. 66, s. 10A(c)', AE1: 'Admin. action v. govt. body: Public Records, c. 66, s. 10A(c)', D13: 'Declaratory judgment, c. 231A; Public Records, c. 66, s. 10A', E03: 'Certiorari, G.L. c. 249, s. 4' };
    const tracks = { AD1: 'A', AE1: 'A', D13: 'A', E03: 'X' };
    return {
      county: di.county, code, type: types[code], track: tracks[code], jury: false,
      plaintiff: C.captionName(s),
      plaintiffAddress: s.plaintiffAddress,
      defendant: s.defDeptAsParty && s.defDept ? `${s.defName}; ${s.defName} ${s.defDept}` : s.defName,
      defendantAddress: s.defAddress,
      plaintiffAttorney: atty ? s.attyName + (s.attyFirm ? ', ' + s.attyFirm : '') : '',
      plaintiffAttorneyAddress: atty ? [s.attyAddress, s.attyPhone, s.attyEmail].filter(Boolean).join('  ') : '',
      plaintiffBBO: atty ? s.attyBBO : '',
      defendantAttorney: s.defCounsel || '', defendantAttorneyAddress: '',
      damagesNote: 'None. Plaintiff seeks declaratory and injunctive relief and costs' + ((s.relief || []).includes('attyfees') ? ' and attorney fees' : '') + ' under G.L. c. 66, s. 10A. Any punitive damages under s. 10A(d)(4) are payable to the Public Records Assistance Fund, not to Plaintiff.',
      injuryNote: 'Not applicable. This is an action to enforce the Public Records Law; no personal injury is claimed.',
      related: s.relatedActions || 'None.'
    };
  }

  async function makeComplaintPdf() { return O.complaintPDF(blocks(), { title: 'Complaint — ' + (form.state.defName || ''), exhibits: exhibitsMeta() }); }
  async function makeExhibits() {
    if (!evidence.length) return null;
    return O.exhibitBinder(evidence, (k, n, name) => status(`Building exhibit binder: ${k} of ${n} (${name})…`));
  }

  const actions = {
    btnPreview: () => { showPreview(); $('#fullPreview').scrollIntoView({ behavior: 'smooth' }); },
    sidePreview: () => { showPreview(); $('#fullPreview').scrollIntoView({ behavior: 'smooth' }); },
    btnPdf: async () => { if (!guard()) return; status('Building complaint PDF…'); try { download(baseName() + '.pdf', new Blob([await makeComplaintPdf()], { type: 'application/pdf' })); status('Complaint PDF downloaded. Review it carefully, then sign.'); } catch (e) { status('Error: ' + e.message); } },
    btnDoc: () => { if (!guard()) return; download(baseName() + '.doc', new Blob([O.complaintDoc(blocks(), { title: 'Complaint', exhibits: exhibitsMeta() })], { type: 'application/msword' })); status('Editable Word file downloaded. It opens in Word, LibreOffice and Google Docs.'); },
    btnCover: async () => { if (!guard()) return; status('Prefilling the civil action cover sheet…'); try { download('civil-action-cover-sheet-prefilled.pdf', new Blob([await O.coverSheet(coverInfo(form.state))], { type: 'application/pdf' })); status('Cover sheet downloaded. Check every box, then sign and date it by hand.'); } catch (e) { status('Error: ' + e.message); } },
    btnExhibits: async () => { if (!evidence.length) { alert('Add exhibit files in Step 8 first.'); return; } try { const r = await makeExhibits(); download('exhibits-combined.pdf', new Blob([r.bytes], { type: 'application/pdf' })); status('Exhibit binder downloaded.' + (r.problems.length ? ' Notes: ' + r.problems.join(' ') : '')); } catch (e) { status('Error: ' + e.message); } },
    btnZip: async () => {
      if (!guard()) return;
      try {
        status('Building your filing package…');
        const s = form.state; const files = [];
        const B = blocks(); const ex = exhibitsMeta();
        files.push({ path: '01_Complaint/' + baseName() + '.pdf', data: await O.complaintPDF(B, { title: 'Complaint', exhibits: ex }) });
        files.push({ path: '01_Complaint/' + baseName() + '-EDITABLE.doc', data: O.complaintDoc(B, { title: 'Complaint', exhibits: ex }) });
        files.push({ path: '01_Complaint/' + baseName() + '.txt', data: C.toText(B, ex) });
        try { files.push({ path: '02_Civil_Action_Cover_Sheet/civil-action-cover-sheet-prefilled.pdf', data: await O.coverSheet(coverInfo(s)) }); }
        catch (e) { files.push({ path: '02_Civil_Action_Cover_Sheet/READ-ME.txt', data: 'The cover sheet could not be prefilled here: ' + e.message }); }
        let notes = [];
        if (evidence.length) {
          const r = await makeExhibits(); notes = r.problems;
          files.push({ path: '03_Exhibits/exhibits-combined.pdf', data: r.bytes });
          for (const e of evidence) files.push({ path: `03_Exhibits/originals/Exhibit-${e.label}-${e.file.name}`, data: await e.file.arrayBuffer() });
          files.push({ path: '03_Exhibits/exhibit-index.csv', data: 'Exhibit,Description,Category,Document date,File\n' + evidence.map(e => [e.label, e.desc, e.category, e.date, e.file.name].map(v => '"' + String(v || '').replace(/"/g, '""') + '"').join(',')).join('\n') });
        }
        files.push({ path: '04_Filing_Service_Tracking/your-filing-service-and-tracking-plan.txt', data: P.toText(s) });
        // Motions that belong with the complaint, built from these answers (Rule 9A format, pre-appearance Rule 9C certificate).
        const M = window.PRMotions; const early = [];
        if ((s.relief || []).includes('expedite')) early.push('expedite');
        if (s.isMinor) early.push('nextfriend');
        if (s.isMinor && (s.minorImpoundItems || []).length) early.push('impound');
        if (M) for (const id of early) {
          const MB = M.build(id, s, { confHeld: 'prefiling', hearing: 'yes', serviceMethod: 'hand' }, ex.map(x => ({ label: x.label, desc: x.desc })));
          const base = '06_Motions_filed_with_complaint/' + slug(M.DOCS[id].title.split('(')[0]);
          files.push({ path: base + '.pdf', data: await O.complaintPDF(MB, { title: M.DOCS[id].title }) });
          files.push({ path: base + '-EDITABLE.doc', data: O.complaintDoc(MB, { title: M.DOCS[id].title }) });
        }
        files.push({ path: '05_Draft/builder-draft.json', data: await draftJSON() });
        files.push({ path: 'READ-ME-FIRST.txt', data: [
          'MASSACHUSETTS PUBLIC RECORDS COMPLAINT PACKAGE',
          'Last updated ' + D.LAST_UPDATED + ' (toolkit version).', '',
          'YOU MUST REVIEW THIS AND SIGN YOUR NAME BEFORE FILING.',
          'Do not fill in anything else reserved for the court, including the civil action (docket) number, the clerk\'s signature, or the court seal on the summons.', '',
          '01_Complaint: the complaint as a PDF, an editable Word file, and plain text. Edit the Word file if anything needs changing, then save as PDF.',
          '02_Civil_Action_Cover_Sheet: the official Superior Court cover sheet (SC0001), prefilled. Sign and date it.',
          '03_Exhibits: one combined, labeled, page-stamped exhibit PDF; the original files; and an index.',
          '04_Filing_Service_Tracking: where and how to file, how to serve, and how to track the case.',
          '06_Motions_filed_with_complaint (when present): motions that go in with the complaint, such as a Motion to Expedite (you checked "Expedite"), a Motion to Approve Next Friend and a Motion to Impound (minor cases). Serve them with the summons and complaint. More motions, oppositions and notices for later in the case are on the Motions & Filings page.',
          'Official forms you still need from the court: the SUMMONS is issued by the clerk after filing (never fill in its seal or signature), and if you cannot afford the fees, the Affidavit of Indigency: ' + D.LINKS.indigency,
          '05_Draft: your answers and your exhibit files with their descriptions. Load this file in the builder (Load draft file) to keep editing anywhere.', '',
          notes.length ? 'EXHIBIT NOTES:\n- ' + notes.join('\n- ') : ''
        ].join('\n') });
        const blob = await O.zip(files);
        download('public-records-filing-package-' + slug(s.defName) + '.zip', blob);
        status('Filing package downloaded.' + (notes.length ? ' Exhibit notes: ' + notes.join(' ') : ''));
      } catch (e) { status('Error: ' + e.message); }
    },
    navSave: async () => { download('public-records-builder-draft.json', await draftJSON(), 'application/json'); toast(evidence.length ? `Draft saved with ${evidence.length} exhibit file${evidence.length === 1 ? '' : 's'}, captions and notes.` : 'Draft saved to your downloads.'); },
    navLoad: () => $('#draftInput').click(),
    navClear: () => { if (confirm('Clear every answer and every exhibit file? Save a draft file first if you want to keep them.')) { evidence.length = 0; EV.clear(); form.clear(); toast('Cleared.'); } }
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('button[id], a[id]'); if (!el || !actions[el.id]) return;
    e.preventDefault(); actions[el.id]();
  });
  $('#draftInput').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return; const r = new FileReader();
    r.onload = async () => {
      let d, st;
      try { d = JSON.parse(r.result); st = d.state || d; if (!st || typeof st !== 'object') throw new Error('bad'); } catch (err) { alert('That file is not a builder draft.'); return; }
      migrate(st); form.setState(st);
      if (Array.isArray(d.evidence)) {
        evidence.forEach(x => EV.delFile(x.id)); evidence.length = 0;
        addFiles(EV.fromDraft(d.evidence), true);
        toast(`Draft loaded with ${d.evidence.length} exhibit file${d.evidence.length === 1 ? '' : 's'}, captions and notes.`);
      } else toast(evidence.length ? 'Draft loaded. Your exhibit files on this device were kept.' : 'Draft loaded. This older draft file has no exhibit files; add them in Step 8.');
    };
    r.readAsText(f); e.target.value = '';
  });

  /* Older drafts: minors used to be captioned by initials. Massachusetts rules do not require that; use the full name. */
  function migrate(st) {
    if (st && st.minorInitials !== undefined) { if (!st.plaintiffName && st.minorInitials) st.plaintiffName = st.minorInitials; delete st.minorInitials; if (!st.minorCaptionMode) st.minorCaptionMode = 'full'; }
    if (st && st.minorImpound !== undefined) delete st.minorImpound;
    return st;
  }
  if (form.state.minorInitials !== undefined || form.state.minorImpound !== undefined) { migrate(form.state); form.save(); }

  ready = true;
  form.render();
  restoreEvidence();
  initHelp(document.querySelector('.side'));
})();
