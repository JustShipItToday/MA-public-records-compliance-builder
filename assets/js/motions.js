/* Motions & Filings page: personalized, rule-compliant papers built from the Complaint Builder answers. */
(function () {
  'use strict';
  const { $, $$, esc, chrome, initHelp, store, longDate, parseISO, addCalendarDays, isBusinessDay, download, slug, toast } = window.PR;
  const D = window.PRDATA, C = window.PRComplaint, O = window.PROut, M = window.PRMotions;
  chrome('motions', 'Motions & Filings', 'Ready-to-sign motions, oppositions, affidavits and notices for your public records case, written from your Complaint Builder answers and the Superior Court rules: Rule 9A format and timing, the Rule 9C conference certificate, and the Rule 9B certificate of service.');

  const s = store.get('pr-builder-v1', {});
  const di = C.defInfo(s);
  const haveCase = !!(s.plaintiffName && s.defName);

  /* Rule 6(a): count calendar days for periods of 7 days or more; if the last day is a weekend or legal holiday, roll to the next business day. */
  function due(startISO, n) { const st = parseISO(startISO); if (!st) return null; let d = addCalendarDays(st, n); while (!isBusinessDay(d, di.county === 'Suffolk')) d = addCalendarDays(d, 1); return d; }
  const mailAdds = mm => ['mail', 'email', 'efile'].includes(mm) ? 3 : 0;

  const common = [
    { id: 'docket', label: 'Civil action (docket) number', help: 'The number the clerk assigned, for example 2677CV00123. It goes in the caption of every paper. Leave it empty only for papers you file together with the Complaint, before a number exists; the caption then shows a blank line for the clerk.' },
    { id: 'affiant', label: 'Who signs the affidavits (the person with personal knowledge)', help: 'Affidavits must be made on personal knowledge (Mass. R. Civ. P. 56(e)). Usually the person who sent the request and received the replies. Leave empty to use the builder\'s choice.' },
    { id: 'oppName', label: 'Opposing counsel\'s name', help: 'From their Notice of Appearance or their first filing. Before anyone appears for the defendant, leave this empty and papers are served on the defendant itself at its address.' },
    { id: 'oppFirm', label: 'Opposing counsel\'s office or firm', optional: true, help: 'For example "Office of the Attorney General, Government Bureau" or a town counsel firm.' },
    { id: 'oppAddress', label: 'Opposing counsel\'s mailing address', help: 'Used in the certificate of service when you serve by mail or by hand.' },
    { id: 'oppEmail', type: 'email', label: 'Opposing counsel\'s email', help: 'Mass. R. Civ. P. 5(b) allows service by email on a party represented by counsel. Superior Court Rule 9A(b)(3) and Mass. R. Civ. P. 6(d) add 3 days to the other side\'s response time when you serve by mail or email.' },
    { id: 'serviceMethod', type: 'select', label: 'How you will serve these papers', blank: false, options: [['email', 'Email'], ['mail', 'First-class mail'], ['hand', 'Hand delivery'], ['efile', 'eFileMA electronic service']], help: 'Service of motions on a party\'s lawyer can be made by email, mail, hand delivery, or through eFileMA. (Service of the original summons and complaint is different: never by e-service. See the Filing guide.) Your certificate of service (Superior Court Rule 9B) states the date and method.' },
    { id: 'serviceDate', type: 'date', label: 'Date you will serve them', optional: true, help: 'Fills in the certificate of service. Leave empty to write the date by hand when you serve.' },
    { id: 'hearing', type: 'radio', label: 'Do you want a hearing on your motions?', options: [['yes', 'Yes, request a hearing (recommended)'], ['no', 'No, decide on the papers']], help: '<p>Under Superior Court Rule 9A(c)(2), a party who wants a hearing must ask for it in the motion or opposition; otherwise the judge may decide on the papers. Hearings are presumptively held on motions to dismiss (Rule 12), for summary judgment (Rule 56) and for injunctions (Rule 65) when requested (Rule 9A(c)(3)).</p><p>A hearing is your chance to answer the judge\'s questions in person. The Court Day page prepares you for it.</p>' }
  ];
  const conf = [
    { id: 'confHeld', type: 'radio', label: 'The Rule 9C conference', req: true, options: [['held', 'We talked (by phone or in person)'], ['tried', 'I tried, but they did not respond'], ['prefiling', 'Filed with the Complaint: no defendant has appeared yet']],
      help: '<p><b>Superior Court Rule 9C</b> requires the moving party to start a conference with the other side, by telephone or in person, before filing a motion, and to try in good faith to narrow the disagreement. The motion must include a certificate giving the date and time of the conference and who took part, or describing the efforts made if it did not happen. Motions without the certificate are denied without prejudice (you would have to refile).</p><p>Rule 9A(a)(1) and (a)(8) apply it to every dispositive and discovery motion; this toolkit puts it on every motion because it costs nothing and judges expect it.</p>' },
    { id: 'confDate', type: 'date', label: 'Date of the conference', show: x => x.confHeld === 'held', req: true, help: 'Write down the date and time the moment you hang up.' },
    { id: 'confTime', label: 'Time (for example 2:15 p.m.)', show: x => x.confHeld === 'held', help: 'The certificate must state the time.' },
    { id: 'confHow', type: 'select', label: 'How', blank: false, show: x => x.confHeld === 'held', options: [['phone', 'By telephone'], ['person', 'In person']], help: 'Rule 9C says by telephone or in person. Email alone is not a conference.' },
    { id: 'confWith', label: 'Who took part for the defendant', show: x => x.confHeld === 'held', help: 'Name and role, for example "Assistant Town Counsel Jamie Lee."' },
    { id: 'confResult', type: 'select', label: 'Result', blank: false, show: x => x.confHeld === 'held', options: [['opposes', 'They oppose'], ['assents', 'They agree (assent)'], ['none', 'They take no position'], ['partial', 'We narrowed some issues']], help: 'If they assent, title the motion "Assented-to Motion" (the Continue motion does this automatically).' },
    { id: 'confNarrowed', type: 'textarea', label: 'What was narrowed', show: x => x.confHeld === 'held' && x.confResult === 'partial', help: 'One or two sentences.' },
    { id: 'confEfforts', type: 'textarea', label: 'Your efforts to confer', show: x => x.confHeld === 'tried', req: true, help: 'Dates, times and how: for example "Called Attorney Lee on May 2 at 10:05 a.m. and left a voicemail; emailed May 2 and May 5 asking for a call; no response."' }
  ];

  const per = {
    expedite: [{ id: 'expediteReason', type: 'textarea', label: 'Why speed matters in your case', help: 'One to three factual sentences: an upcoming vote or meeting the records concern, a news story, a deadline. Facts, not adjectives.' }, { id: 'expediteDays', type: 'number', min: 1, label: 'Days to give them to produce and serve an index', help: 'Thirty days is a common, reasonable ask. Shorter is fine if the records are few.' }],
    incamera: [{ id: 'indexDays', type: 'number', min: 1, label: 'Days to serve the index', help: 'Fourteen days is typical.' }],
    sj: [{ id: 'filingDate', type: 'date', label: 'Date you will file the Rule 9A package', optional: true, help: 'For the Notice of Filing. You file it after the opposition comes in (within 10 days of service of the opposition), or 3 business days after their deadline if none arrives (Rule 9A(b)(2)(ii)).' }],
    opposition: [{ id: 'oppMotionKind', type: 'select', label: 'Their motion', blank: false, options: [['dismiss', 'Motion to dismiss (Rule 12)'], ['moot', 'Motion to dismiss as moot (they produced records)'], ['sj', 'Motion for summary judgment (Rule 56)'], ['other', 'Something else']], help: 'Pick the closest. The opposition adds the matching legal arguments.' }, { id: 'oppMotionOther', label: 'Title of their motion', show: x => x.oppMotionKind === 'other', help: 'Copy their title.' }, { id: 'oppMotionDate', type: 'date', label: 'Date their motion was served on you', help: 'Starts your clock. 10 days to serve your opposition (21 for summary judgment), plus 3 days if it came by mail or email.' }, { id: 'oppMotionHow', type: 'select', label: 'How it reached you', blank: false, options: [['hand', 'By hand'], ['mail', 'By mail'], ['email', 'By email'], ['efile', 'eFileMA']], help: 'Mail or email adds 3 days (Rule 9A(b)(3); Mass. R. Civ. P. 6(d)).' }, { id: 'oppExtra', type: 'textarea', label: 'Your answers to anything specific they argued', help: 'Point-by-point responses in plain sentences. Each one becomes part of the argument.' }],
    noopp: [{ id: 'nooppMotion', label: 'Title of your motion', help: 'For example "Plaintiff\'s Motion to Expedite Proceedings."' }, { id: 'nooppServed', type: 'date', label: 'Date you served it', help: 'From your certificate of service.' }, { id: 'nooppDocs', type: 'textarea', label: 'Other papers you served with it (one per line)', help: 'For example the memorandum and the affidavit.' }],
    impound: [{ id: 'impoundWhat', type: 'textarea', label: 'Exactly what to impound (one item per line)', help: 'Leave empty to use your Step 1b choices. Be narrow: "Exhibit F (the minor\'s school attendance record)," not "everything."' }, { id: 'impoundReason', type: 'textarea', label: 'Specific reason (good cause)', help: 'Concrete harm, not general embarrassment. Trial Court Rule VIII, Rule 8 requires the judge to weigh the nature of the parties and the controversy, the type of information and privacy interests, community interest, constitutional rights, and the reason for the request.' }, { id: 'impoundDuration', label: 'How long', help: 'For a minor, "until the minor plaintiff turns eighteen, or further order" is common. The order must state a duration.' }],
    nextfriend: [],
    default: [{ id: 'servedDate', type: 'date', label: 'Date the defendant was served', help: 'From the sheriff\'s return or your affidavit of service. They had 20 days to respond (Rule 12(a)).' }, { id: 'defaultHearing', label: 'Hearing date and time, once the session clerk gives you one', optional: true, help: 'Rule 55(b)(2): the notice of a default judgment hearing must go out at least 14 days before the hearing by first-class mail.' }],
    costs: [{ id: 'reliefHow', type: 'select', label: 'How you obtained relief', blank: false, options: [['order', 'A court order or judgment'], ['consent', 'A consent decree'], ['produced', 'They produced records after I sued']], help: 'Any of these three triggers the § 10A(d)(2) presumption in favor of fees and costs.' }, { id: 'reliefDate', type: 'date', label: 'Date', help: 'The date of the order, decree, or production.' }, { id: 'costItems', type: 'textarea', label: 'Your costs, one per line with the amount', help: 'For example:\nFiling fee $240\nSheriff service fee $45.50\nCertified mail $9.85\nCopies $12.00\nThe total is computed for you. Keep every receipt.' }],
    continue: [{ id: 'contEvent', label: 'What is being continued', help: 'For example "hearing on Plaintiff\'s Motion for Summary Judgment" or "Rule 16 conference."' }, { id: 'contFrom', label: 'Currently scheduled for', help: 'Date and time from the court\'s notice.' }, { id: 'contTo', label: 'Requested new date (or "a date after June 15, 2027")', help: 'Check the other side\'s availability first if you can.' }, { id: 'contReason', type: 'textarea', label: 'Reason', help: 'Specific and honest: a medical appointment, a family emergency, a conflict. You may be asked for proof.' }, { id: 'contPrior', type: 'number', min: 0, label: 'Number of prior continuances of this event', help: 'Judges want to know. Zero is common.' }, { id: 'contAssented', type: 'radio', label: 'Does the other side agree?', options: [['yes', 'Yes (assented)'], ['no', 'No or unknown']], help: 'An assented motion is usually allowed quickly. Ask them first.' }],
    reconsider: [{ id: 'reconRuling', label: 'Which ruling', help: 'For example "Memorandum and Order on Defendant\'s Motion to Dismiss."' }, { id: 'reconDate', type: 'date', label: 'Date it was entered on the docket', help: 'For an error-based motion, serve within 21 days of this date (Rule 9D).' }, { id: 'reconGround', type: 'select', label: 'Ground (Rule 9D allows only these three)', blank: false, options: [['error', 'A particular and demonstrable error'], ['evidence', 'Newly discovered evidence'], ['law', 'A change in the relevant law']], help: 'Rule 9D forbids new grounds and repeating arguments already made.' }, { id: 'reconWhy', type: 'textarea', label: 'The error, evidence, or change, with record citations', help: 'Short and precise. The whole motion, including argument, must fit in 10 pages.' }],
    amend: [{ id: 'amendWhy', type: 'textarea', label: 'What changed and why amendment is needed', help: 'For example: "After the Complaint was filed, Defendant produced 40 pages with redactions citing Exemption (c), which the original Complaint could not address."' }],
    affservice: [{ id: 'mailedDate', type: 'date', label: 'Date you mailed it', help: 'From the post office receipt.' }, { id: 'certNo', label: 'Certified mail article number', help: 'The 20- or 22-digit number on the receipt.' }, { id: 'servedOn', label: 'Exactly who and where you addressed it to', help: 'For a town: "Treasurer, Town of Saugus, 298 Central Street, Saugus, MA 01906" (Rule 4(d)(4)). For an agency: the agency AND the Attorney General (Rule 4(d)(3)).' }, { id: 'servedDate', type: 'date', label: 'Date delivered', help: 'From the green card or USPS tracking.' }, { id: 'signedBy', label: 'Name signed on the return receipt', optional: true, help: 'Copy it from the green card.' }],
    appeal: [{ id: 'appealFrom', label: 'What you are appealing', help: 'Usually "final judgment." Name the specific order if it is separately appealable.' }, { id: 'judgmentDate', type: 'date', label: 'Date the judgment was entered on the docket', help: 'Rule 4(a)(1): 60 days from entry when the Commonwealth, an officer, or an agency is a party; otherwise 30. A city, town or other municipal body is not "the Commonwealth or an officer or agency thereof," so the 30-day period applies to municipal cases.' }, { id: 'appealScope', label: 'Specific rulings included (optional)', optional: true, help: 'For example "the order of March 3, 2027 denying Plaintiff\'s motion for in camera review."' }],
    stipdismiss: [{ id: 'dismissWith', type: 'select', label: 'Dismissal', blank: false, options: [['with', 'With prejudice (case is over for good)'], ['without', 'Without prejudice']], help: 'Settlements usually dismiss with prejudice, but only after the defendant has done what it promised.' }, { id: 'dismissCosts', type: 'select', label: 'Costs', blank: false, options: [['agreement', 'As the settlement agreement provides'], ['paid', 'Each side bears its own, except as the agreement provides']], help: 'Do not give up costs you are owed without getting them in the agreement.' }, { id: 'settleDate', type: 'date', label: 'Date of the settlement agreement', help: 'The stipulation keeps the Court\'s power to enforce it.' }]
  };
  // Agency defendants: 60-day appeal clock applies.
  if (di.isAgency) per.appeal[1].help = 'Rule 4(a)(1): because a Commonwealth agency or officer is a party, the notice of appeal is due within 60 days after entry of judgment.';

  const schema = [
    { id: 'case', no: '1', title: 'Your case details for the caption and certificates', hint: haveCase ? `Caption: <b>${esc(C.captionName(s))}</b> v. <b>${esc(s.defName)}</b> · ${esc(di.county || 'county not chosen')} County Superior Court. Change names and facts in the <a href="index.html">Complaint Builder</a>; they flow into every paper here.` : 'Fill in the <a href="index.html">🏗️ Complaint Builder</a> first. Every paper on this page uses its names, dates, facts and exhibits.', fields: common },
    { id: 'conf', no: '2', title: 'Rule 9C conference (talk to the other side first)', hint: 'Do this before you serve any motion. It often solves the problem, and the judge will ask whether you tried.', fields: conf }
  ];
  let n = 3;
  M.GROUPS.forEach(([g, gt]) => {
    Object.entries(M.DOCS).filter(([, d]) => d.group === g).forEach(([id, d]) => {
      schema.push({ id: 'doc_' + id, no: String(n++), title: d.title, show: d.show ? () => d.show(s) : undefined,
        hint: `<span class="pill">${esc(gt)}</span> <b>Rule:</b> ${esc(d.rule)}. <b>When:</b> ${esc(d.when)}`,
        fields: [{ id: 'pick_' + id, type: 'check', label: 'Include in my ZIP package', sub: 'Or download it by itself with the buttons below.' }].concat(per[id] || []),
        after: `<div class="calc-out" id="due_${id}"></div><div class="btnrow"><button type="button" class="btn primary" data-pdf="${id}">📄 PDF</button><button type="button" class="btn" data-doc="${id}">✏️ Word (.doc)</button><button type="button" class="btn" data-txt="${id}">👀 Preview text</button></div><pre class="preview hidden" id="pre_${id}" tabindex="0"></pre>` });
    });
  });
  schema.push({ id: 'zip', no: '★', title: 'Download everything you checked', hint: 'Each paper comes as a PDF, an editable Word file and plain text, with a READ-ME explaining when and how to serve and file it.', fields: [],
    after: '<div class="btnrow"><button type="button" class="btn accent" id="mZip">📦 Download my motions package (.zip)</button></div><div id="mStatus" class="info hidden" role="status"></div><div class="notice"><p><b>You must review this and sign your name before filing.</b> Do not fill in anything else reserved for the court, including the clerk\'s or judge\'s signature, the docket entries, or a seal.</p></div>' });

  const nav = $('#mnav');
  nav.innerHTML = '<div class="navtitle">Sections</div><a href="#how"><span class="n">📘</span>How motions work</a>' + schema.map(x => `<a href="#${x.id}" data-nav="${x.id}"><span class="n">${esc(x.no)}</span>${esc(x.title.split(/[(,]/)[0])}</a>`).join('');

  let ex = [];
  const form = window.PRForm.create({ root: $('#mform'), schema, storageKey: 'pr-motions-v1', defaults: { serviceMethod: 'email', hearing: 'yes', confHeld: 'held', confHow: 'phone', confResult: 'opposes', expediteDays: 30, indexDays: 14, oppMotionKind: 'dismiss', oppMotionHow: 'email', reliefHow: 'order', contAssented: 'no', contPrior: 0, reconGround: 'error', dismissWith: 'with', dismissCosts: 'agreement' }, onChange: m => updateDue(m) });

  function updateDue(m) {
    const set = (id, html) => { const el = $('#due_' + id); if (el) el.innerHTML = html; };
    const fmt = d => d ? `<b>${longDate(d)}</b>` : '';
    if (m.oppMotionDate) { const days = (m.oppMotionKind === 'sj' ? 21 : 10) + mailAdds(m.oppMotionHow); set('opposition', `⏰ Serve your opposition by ${fmt(due(m.oppMotionDate, days))} (${m.oppMotionKind === 'sj' ? 21 : 10} days${mailAdds(m.oppMotionHow) ? ' + 3 for mail/email service' : ''}; Rule 9A(b)(4)–(5), Mass. R. Civ. P. 6(a), (d)). Serve it on them. They file the package.`); } else set('opposition', '');
    if (m.servedDate) set('default', `⏰ Their answer or Rule 12 motion was due ${fmt(due(m.servedDate, 20))} (Rule 12(a)). If nothing was served by then, you may request a default.`); else set('default', '');
    if (m.reconDate) set('reconsider', `⏰ Serve an error-based motion by ${fmt(due(m.reconDate, 21))} (Rule 9D).`); else set('reconsider', '');
    if (m.judgmentDate) set('appeal', `⏰ Notice of appeal due by ${fmt(due(m.judgmentDate, di.isAgency ? 60 : 30))} (${di.isAgency ? '60' : '30'} days, Mass. R. App. P. 4(a)(1)). A Rule 59 motion served within 10 days, by ${fmt(due(m.judgmentDate, 10))}, extends this time.`); else set('appeal', '');
    if (m.nooppServed) set('noopp', `⏰ Their opposition was due ${fmt(due(m.nooppServed, 10 + mailAdds(m.serviceMethod)))} (10 days${mailAdds(m.serviceMethod) ? ' + 3' : ''}; 21 for summary judgment). Wait 3 more business days, then file with this affidavit.`); else set('noopp', '');
  }

  async function exhibits() {
    try { const meta = await window.PREvidence.loadMeta(); return meta.map((e, i) => ({ label: lab(i), desc: e.desc + (e.date ? ' (' + longDate(e.date) + ')' : ''), category: e.category })); } catch (e) { return []; }
  }
  function lab(i) { let s2 = ''; i += 1; while (i > 0) { const k = (i - 1) % 26; s2 = String.fromCharCode(65 + k) + s2; i = Math.floor((i - 1) / 26); } return s2; }
  const fileBase = id => slug(M.DOCS[id].title.split('(')[0]);
  const blocksFor = id => M.build(id, s, form.state, ex);

  function guard() { if (!haveCase) { alert('Please fill in the Complaint Builder first (plaintiff, defendant, county, request). Every paper here is built from it.'); return false; } return true; }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-pdf],[data-doc],[data-txt],#mZip'); if (!b) return;
    if (!guard()) return;
    ex = await exhibits();
    try {
      if (b.dataset.pdf) { const id = b.dataset.pdf; download(fileBase(id) + '.pdf', new Blob([await O.complaintPDF(blocksFor(id), { title: M.DOCS[id].title })], { type: 'application/pdf' })); toast('PDF downloaded. Review it, then sign.'); }
      else if (b.dataset.doc) { const id = b.dataset.doc; download(fileBase(id) + '.doc', new Blob([O.complaintDoc(blocksFor(id), { title: M.DOCS[id].title })], { type: 'application/msword' })); toast('Word file downloaded.'); }
      else if (b.dataset.txt) { const id = b.dataset.txt; const pre = $('#pre_' + id); pre.textContent = C.toText(blocksFor(id)); pre.classList.toggle('hidden'); }
      else if (b.id === 'mZip') await zipAll();
    } catch (err) { alert('Something went wrong building that document: ' + err.message); }
  });

  async function zipAll() {
    const st = $('#mStatus'); const say = t => { st.textContent = t; st.classList.remove('hidden'); };
    const ids = Object.keys(M.DOCS).filter(id => form.state['pick_' + id] && (!M.DOCS[id].show || M.DOCS[id].show(s)));
    if (!ids.length) { alert('Check "Include in my ZIP package" on at least one paper first.'); return; }
    const files = []; const readme = ['MOTIONS & FILINGS PACKAGE', `${C.captionName(s)} v. ${s.defName} (${di.county} County Superior Court${form.state.docket ? ', No. ' + form.state.docket : ''})`, 'Last updated ' + D.LAST_UPDATED + ' (toolkit version).', '', 'YOU MUST REVIEW THIS AND SIGN YOUR NAME BEFORE FILING.', 'Do not fill in anything else reserved for the court, including the clerk\'s or judge\'s signature or a seal.', '', 'HOW SUPERIOR COURT RULE 9A WORKS (in short):', '1. Confer with the other side first (Rule 9C) and fill in the conference certificate.', '2. SERVE (do not file) your motion, memorandum and affidavits on the other side. Keep proof of when and how.', '3. They have 10 days to serve an opposition (21 for summary judgment), plus 3 days if you served by mail or email.', '4. Within 10 days after their opposition arrives, FILE the whole "Rule 9A package" with the clerk, with a Notice of Filing listing every document. If no opposition arrives, wait 3 business days after their deadline, then file your papers with the Affidavit of No Opposition.', '5. Papers: 8.5 x 11, 12-point, double-spaced; memoranda up to 20 pages; your email address on every paper.', ''];
    let k = 1;
    let ranges = null;
    if (ids.includes('sj')) {
      try { const evs = await window.PREvidence.loadAll(); if (evs.length) { say('Building the exhibit appendix…'); const items = evs.map((x, i) => ({ label: lab(i), file: x.file, desc: x.desc, date: x.date })); const r = await O.exhibitBinder(items); ranges = r.ranges; files.push({ path: 'Appendix/appendix-exhibits.pdf', data: r.bytes }); } } catch (err) { /* evidence optional */ }
    }
    for (const id of ids) {
      say(`Building ${M.DOCS[id].title}…`);
      const exx = ranges ? ex.map(x => Object.assign({}, x, { range: (ranges.find(r => r.label === x.label) || {}).range })) : ex;
      const B = M.build(id, s, form.state, exx); const dir = String(k).padStart(2, '0') + '_' + fileBase(id) + '/'; k++;
      files.push({ path: dir + fileBase(id) + '.pdf', data: await O.complaintPDF(B, { title: M.DOCS[id].title }) });
      files.push({ path: dir + fileBase(id) + '-EDITABLE.doc', data: O.complaintDoc(B, { title: M.DOCS[id].title }) });
      files.push({ path: dir + fileBase(id) + '.txt', data: C.toText(B) });
      readme.push(`${dir}  ${M.DOCS[id].title}`, `   Rule: ${M.DOCS[id].rule}`, `   When: ${M.DOCS[id].when}`, '');
      const dueEl = $('#due_' + id); if (dueEl && dueEl.textContent.trim()) readme.push('   ' + dueEl.textContent.trim(), '');
    }
    files.push({ path: 'READ-ME-FIRST.txt', data: readme.join('\n') });
    download('motions-package-' + slug(s.defName) + '.zip', await O.zip(files));
    say(`Done: ${ids.length} paper${ids.length === 1 ? '' : 's'} downloaded. Review each one, then sign.`);
  }

  form.render();
  initHelp($('#how'));
  if (!haveCase) $('#mform').insertAdjacentHTML('afterbegin', '<div class="notice"><p><b>Start with the Complaint Builder.</b> This page reads your saved answers from the <a href="index.html">🏗️ Complaint Builder</a> in this browser.</p></div>');
})();
