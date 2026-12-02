/* SPR Appeal Builder: petitions to the Supervisor of Records (G.L. c. 66, § 10A(a); 950 CMR 32.08),
   noncompliance letters after an SPR order (§ 10A(b)), and a pre-suit notice letter to the records access officer. */
(function () {
  'use strict';
  const { $, $$, esc, chrome, store, longDate, iso, parseISO, addBusinessDays, addCalendarDays, download, slug, toast, list } = window.PR;
  const D = window.PRDATA, O = window.PROut, F = window.PRForm;
  chrome('spr', 'SPR Appeal Builder', 'Petition the Supervisor of Records when a records access officer ignores your request, withholds records, or overcharges. It is free, it is usually decided within 10 business days, and the paper trail it creates is powerful evidence if you later go to court.');

  const SPR = {
    name: 'Manza Arthur',
    title: 'Supervisor of Records',
    office: 'Division of Public Records, Office of the Secretary of the Commonwealth',
    addr: ['One Ashburton Place, Room 1719', 'Boston, MA 02108'],
    email: 'pre@sec.state.ma.us',
    phone: '(617) 727-2832'
  };

  const ISSUE_OPTS = D.ISSUES.filter(i => !['spr_noncompliance', 'retaliation', 'other'].includes(i.v)).map(i => ({ v: i.v, label: i.label, help: i.help }));

  const schema = [
    { id: 'kind', no: '1', title: 'What do you want to send?', fields: [
      { id: 'docType', type: 'radio', label: 'Document type', req: true, help: 'Most people start with a petition (appeal). If you already won an SPR order and the custodian ignored it, choose the noncompliance letter. The notice letter is an optional, polite last warning to the records access officer before you file in Superior Court.', options: [
        { v: 'appeal', label: 'Petition for appeal to the Supervisor of Records', sub: 'G.L. c. 66, § 10A(a); 950 CMR 32.08(1). Free. Decided within 10 business days of receipt.' },
        { v: 'noncompliance', label: 'Noncompliance letter: the custodian ignored an SPR order', sub: 'Asks the Supervisor to enforce the order and notify the Attorney General under § 10A(b).' },
        { v: 'notice', label: 'Notice of intent to sue (to the records access officer)', sub: 'Optional. A short, professional last chance before a Superior Court complaint under § 10A(c).' }
      ] },
      { type: 'note', tone: 'info', html: '<b>Good to know:</b> appealing to the Supervisor is <b>optional</b>. Section 10A(c) lets you sue "notwithstanding" the SPR process. But an SPR order the custodian ignores is excellent evidence of bad faith for punitive damages (§ 10A(d)(4)), and SPR appeals are fast and free. Many requesters do both: appeal first, then sue if the order is ignored.' }
    ] },
    { id: 'me', no: '2', title: 'About you (the requester)', fields: [
      { id: 'reqName', label: 'Your full name', req: true, autocomplete: 'name', help: 'The person (or organization) that made the request. If you made the request for an organization, use the organization name and add your name and title in the next field.' },
      { id: 'reqOrgRole', label: 'Organization and your title', optional: true, help: 'Only if the request was made on behalf of a newspaper, nonprofit, business or other organization. Example: "Reporter, The Example Gazette".' },
      { id: 'reqAddress', label: 'Mailing address', req: true, autocomplete: 'street-address', help: 'The Supervisor mails or emails the determination. Use an address where you reliably receive mail.' },
      { id: 'reqEmail', type: 'email', label: 'Email', req: true, autocomplete: 'email', help: 'The Supervisor usually sends determinations by email. Use the same email you used for the request if you can, so the thread is easy to match.' },
      { id: 'reqPhone', type: 'tel', label: 'Phone', optional: true, autocomplete: 'tel', help: 'Optional. Staff sometimes call to clarify an appeal.' }
    ] },
    { id: 'them', no: '3', title: 'The records custodian', fields: [
      { id: 'custName', label: 'Agency or municipality', req: true, help: 'The government body you asked for records. Use its official name, for example "City of Worcester", "Massachusetts State Police", or "Town of Example Public Schools".' },
      { id: 'custKind', type: 'select', label: 'Kind of body', req: true, other: true, help: 'Agencies and municipalities have different production caps (15 vs. 25 business days), extension limits, and fee rules. Regional school districts and local districts are treated as municipalities.', options: [['municipality', 'City, town, school district, local board or authority (municipality)'], ['agency', 'State agency, department, board, authority, university, sheriff, DA (agency)']] },
      { id: 'raoName', label: 'Records access officer (RAO) name', req: true, help: 'The person designated to answer public records requests. Look for "Records Access Officer" on the body\'s website, or use the name on any response you received. If you truly cannot find one, write "Records Access Officer". You MUST send the RAO a copy of your petition (950 CMR 32.08(1)(g)).' },
      { id: 'raoEmail', type: 'email', label: 'RAO email', req: true, help: 'The builder puts this address on the "cc" line and in the ready-to-send email, because the regulation requires you to copy the RAO on your petition.' },
      { id: 'custAddress', label: 'Custodian mailing address', optional: true, help: 'Used in the notice letter and the cc block.' }
    ] },
    { id: 'req', no: '4', title: 'Your request', fields: [
      { id: 'sentDate', type: 'date', label: 'Date you sent the request', req: true, help: 'The date on your email, portal submission or letter. For a petition based on NO response, the 90-day appeal window runs from the request (950 CMR 32.08(1)(d)).' },
      { id: 'receivedDate', type: 'date', label: 'Date the custodian received it', optional: true, help: 'Usually the same day for email or portal requests. For mail, use the delivery date. The 10-business-day response clock starts the next business day.' },
      { id: 'method', type: 'select', label: 'How you sent it', other: true, help: 'An oral request is valid but cannot be the basis of an SPR appeal (950 CMR 32.08(1)(b)). If you asked orally, send the same request in writing first.', options: [['email', 'Email to the records access officer'], ['portal', 'Online records portal (e.g., NextRequest, GovQA, JustFOIA)'], ['mail', 'Mail'], ['hand', 'Hand delivery'], ['fax', 'Fax']] },
      { id: 'refNo', label: 'Request or portal reference number', optional: true, help: 'For example "R004512-090125". Helps the Supervisor match your petition to the custodian\'s file.' },
      { id: 'subject', label: 'Short description of what you asked for', req: true, help: 'One line, for the "Re:" line. Example: "2025 use-of-force reports and related emails".' },
      { id: 'reqText', type: 'textarea', label: 'The request (paste the exact text if it is short)', req: true, tall: true, help: 'Paste the request exactly. If it is long, summarize it and rely on the attached copy. The Supervisor reads the actual request, so do not change its scope in the petition.' },
      { id: 'priorAppeal', label: 'Earlier SPR appeal number about this request', optional: true, help: 'If this petition relates to an earlier appeal, the regulation requires you to refer to the earlier appeal number (950 CMR 32.08(1)(h)). Format looks like "SPR25/1234".' }
    ] },
    { id: 'what', no: '5', title: 'What went wrong', show: s => s.docType !== 'noncompliance', fields: [
      { id: 'respStatus', type: 'select', label: 'What response did you get?', req: true, other: true, help: 'Pick the closest. The 90-day window runs from the date of a response, or from the request if there was no response (950 CMR 32.08(1)(c)–(d)).', options: D.RESPONSE_STATUS.filter(o => o[0] !== 'other') },
      { id: 'respDate', type: 'date', label: 'Date of the response', show: s => s.respStatus && s.respStatus !== 'none' && s.respStatus !== 'auto_ack', help: 'Date of the substantive written response (not an automatic acknowledgment).' },
      { id: 'respSummary', type: 'textarea', label: 'What the response said', show: s => s.respStatus && s.respStatus !== 'none', help: 'Summarize in your own words, quoting key phrases ("exempt under (f)", "estimated fee $1,250"). Attach the full response.' },
      { id: 'issues', type: 'checks', label: 'Your objections (check all that apply)', req: true, other: true, help: 'The petition must "specifically describe the nature of the requester\'s objections" (950 CMR 32.08(1)(e)). Each box adds a short paragraph with the legal rule that applies.', options: ISSUE_OPTS },
      { id: 'exemptions', type: 'checks', label: 'Exemptions the custodian cited', show: s => (s.issues || []).some(i => ['improper_withholding', 'improper_redaction', 'no_exemption_explained'].includes(i)), help: 'Check each exemption named in the response. The builder adds the rule that the custodian carries the burden and must explain how each exemption applies to each withheld portion.', options: D.EXEMPTIONS.map(e => ({ v: e.v, label: e.label })) },
      { id: 'feeAmount', type: 'number', label: 'Fee or estimate charged ($)', min: 0, step: '0.01', show: s => (s.issues || []).some(i => ['fees', 'fee_waiver'].includes(i)), help: 'The total the custodian asked you to pay or estimated.' },
      { id: 'feeLate', type: 'check', label: 'The fee estimate came more than 10 business days after the request was received (or never came)', show: s => (s.issues || []).includes('fees'), help: 'A records access officer "shall not charge a fee" unless it responded within 10 business days (G.L. c. 66, § 10(e)).' },
      { id: 'details', type: 'textarea', label: 'Anything else the Supervisor should know', optional: true, tall: true, help: 'Facts only: dates, who said what, what records you know exist (for example, a meeting agenda referring to a report). Keep it calm and specific; the Supervisor sees many appeals.' }
    ] },
    { id: 'nc', no: '5', title: 'The SPR order that was ignored', show: s => s.docType === 'noncompliance', fields: [
      { id: 'sprNo', label: 'SPR appeal number', req: true, help: 'Shown at the top of the determination, for example "SPR25/1234".' },
      { id: 'sprDate', type: 'date', label: 'Date of the determination', req: true, help: 'The date on the Supervisor\'s determination letter.' },
      { id: 'sprOrder', type: 'textarea', label: 'What the Supervisor ordered', req: true, help: 'Quote the order paragraph. Example: "The City is ordered to provide Requester with a response to the request, provided in a manner consistent with this order, the Public Records Law and its Regulations within 10 business days."' },
      { id: 'sprDeadline', type: 'date', label: 'Compliance deadline in the order', optional: true, help: 'Most orders give 10 business days. If the order does not state a date, the builder computes 10 business days after the determination.' },
      { id: 'ncWhat', type: 'select', label: 'What happened after the order?', req: true, other: true, help: 'Choose the closest description.', options: [['nothing', 'Nothing at all'], ['partial', 'A partial or still-deficient response'], ['same', 'The same denial repeated, with no more explanation'], ['late', 'A response well after the deadline that is still incomplete']] },
      { id: 'ncDetails', type: 'textarea', label: 'Details (dates, what you received)', optional: true, help: 'Facts only. Attach anything you received after the order.' }
    ] },
    { id: 'ask', no: '6', title: 'What you are asking for', show: s => s.docType !== 'notice', fields: [
      { id: 'asks', type: 'checks', label: 'Ask the Supervisor to…', other: true, help: 'The Supervisor "shall order timely and appropriate relief" when a violation occurred (950 CMR 32.08(2)(c)). Ask for specific, checkable things.', options: [
        { v: 'respond', label: 'Order a written response that complies with § 10(b) within 10 business days' },
        { v: 'produce', label: 'Order production of all non-exempt responsive records' },
        { v: 'explain', label: 'Order the custodian to identify each withheld record and explain how each exemption applies' },
        { v: 'search', label: 'Order an adequate search and a description of the search performed' },
        { v: 'segregate', label: 'Order release of all reasonably segregable non-exempt portions' },
        { v: 'nofee', label: 'Find that no fee may be charged (§ 10(e)) or that the fee exceeds the limits of § 10(d)' },
        { v: 'incamera', label: 'Review the withheld records in camera (950 CMR 32.08(4))' },
        { v: 'format', label: 'Order production in electronic, searchable form (§ 6A(d))' },
        { v: 'refer', label: 'Notify the Attorney General of the custodian\'s noncompliance (§ 10A(b))', sub: 'Most useful in the noncompliance letter.' }
      ] }
    ] },
    { id: 'notice', no: '6', title: 'Notice letter details', show: s => s.docType === 'notice', fields: [
      { id: 'noticeDays', type: 'number', label: 'Business days you will wait before filing', min: 1, help: 'Five to ten business days is common and reasonable. The letter states the date computed from today.' },
      { id: 'noticeFees', type: 'check', label: 'Mention that you will ask the court for costs (and attorney fees, if represented) and punitive damages if warranted', help: 'Section 10A(d)(2) creates a presumption of fees and costs for a requester who obtains relief; § 10A(d)(4) allows punitive damages of $1,000 to $5,000 payable to the Public Records Assistance Fund, not to you.' }
    ] },
    { id: 'att', no: '7', title: 'Attachments', fields: [
      { type: 'note', tone: 'notice', html: '<b>Required by regulation (950 CMR 32.08(1)(f)):</b> a complete copy of your request and complete copies of all written responses, and for emails, <b>all header information</b> (date, time, subject, sender and recipient addresses). Tip: use your email program\'s "Print" → "Save as PDF" so the headers print, or forward to yourself with "show original" headers.' },
      { id: 'attach', type: 'checks', label: 'What you are attaching', other: true, help: 'Check what you will attach. The builder lists them in the letter and email so nothing is forgotten.', options: [
        { v: 'request', label: 'My original request, with full email headers or portal confirmation' },
        { v: 'receipt', label: 'Proof of receipt (delivery confirmation, acknowledgment, portal timestamp)' },
        { v: 'responses', label: 'Every written response from the custodian, with full headers' },
        { v: 'followups', label: 'My follow-up messages and any replies' },
        { v: 'screens', label: 'Screenshots of the portal status / sent folder showing no response' },
        { v: 'fee', label: 'The fee estimate or invoice' },
        { v: 'determination', label: 'The prior SPR determination' },
        { v: 'after', label: 'Anything received after the SPR order' },
        { v: 'evidence', label: 'Evidence the records exist (agenda, report, prior production, news article)' }
      ] }
    ] },
    { id: 'out', no: '8', title: 'Review, download and send', fields: [], after: `
      <div class="btnrow">
        <button type="button" class="btn" id="sPreview">👀 Preview letter</button>
        <button type="button" class="btn primary" id="sPdf">📄 Letter PDF</button>
        <button type="button" class="btn" id="sDoc">✏️ Editable Word (.doc)</button>
        <button type="button" class="btn" id="sEmail">📧 Open ready-to-send email</button>
        <button type="button" class="btn" id="sCopy">📋 Copy email text</button>
      </div>
      <div id="sStatus" class="info hidden" role="status"></div>
      <div class="notice"><p><b>You must review this and sign your name before sending.</b> Attach the PDFs listed in the letter. The email button opens your mail program with the recipients, cc and text filled in; attachments must be added by hand.</p></div>
      <pre class="preview hidden" id="sFull" tabindex="0" aria-label="Letter preview"></pre>` }
  ];

  const nav = $('#stepnav');
  nav.innerHTML = '<div class="navtitle">Steps</div>' + schema.map(s => `<a href="#${s.id}" data-nav="${s.id}"><span class="n">${esc(s.no)}</span>${esc(s.title.split(/[,(]/)[0])}</a>`).join('') +
    '<div class="navtitle" style="margin-top:10px">Shortcuts</div><a href="#" id="sImport"><span class="n">⤵️</span>Import from Complaint Builder</a><a href="#" id="sClear"><span class="n">🧹</span>Clear everything</a>';

  let ready = false;
  const form = F.create({
    root: $('#form'), schema, storageKey: 'pr-spr-v1',
    defaults: { docType: 'appeal', custKind: 'municipality', asks: ['respond', 'produce', 'explain'], attach: ['request', 'responses'], noticeDays: 10, noticeFees: true },
    onChange: s => { if (ready) update(s); }
  });

  /* ---------- Law snippets for each objection ---------- */
  const isAgency = s => s.custKind === 'agency';
  const C = s => s.custName || 'the custodian';
  function objectionParas(s) {
    const out = []; const has = v => (s.issues || []).includes(v);
    const cap = isAgency(s) ? 15 : 25;
    const rec = parseISO(s.receivedDate || s.sentDate);
    const due = rec ? longDate(addBusinessDays(rec, 10)) : '';
    if (has('no_response')) out.push(`No timely response. ${C(s)} did not provide a written response within 10 business days of receiving the request${due ? ' (by ' + due + ')' : ''}, as G.L. c. 66, § 10(b) and 950 CMR 32.06(2) require. An automatic acknowledgment is not a § 10(b) response.`);
    if (has('deficient_response')) out.push('Deficient response. The response did not contain the elements required by G.L. c. 66, § 10(b)(i)–(ix), including identification of any records withheld and the specific exemption and reasons for each, a timeframe for production that complies with the statute, a good-faith itemized fee estimate, and notice of the right to appeal to the Supervisor and to seek judicial review.');
    if (has('improper_withholding') || has('improper_redaction') || has('no_exemption_explained')) {
      const ex = (s.exemptions || []).map(v => (D.EXEMPTIONS.find(e => e.v === v) || {}).label).filter(Boolean);
      out.push(`Withholding without a proper basis. ${ex.length ? 'The response cited ' + list(ex) + '. ' : ''}Every record is presumed public, and the custodian bears the burden of proving that an exemption applies (G.L. c. 66, § 10A(d)(1)(iv)). The written response must identify any records withheld and state "the specific reasons" for withholding them (G.L. c. 66, § 10(b)(iv)); a custodian must not only cite an exemption but also explain how it applies to each withheld record or redacted portion. Exemptions are strictly and narrowly construed, and any non-exempt "segregable portion of a public record" must be released (G.L. c. 66, § 10(a); Reinstein v. Police Comm'r of Boston, 378 Mass. 281 (1979)).`);
    }
    if (has('incomplete') || has('never_completed') || has('missed_deadline')) out.push(`Late or incomplete production. Production must occur within ${cap} business days of receipt unless the requester voluntarily agrees to more time or the Supervisor grants an extension under G.L. c. 66, § 10(c) (§ 10(b)(vi)). Records remain outstanding.`);
    if (has('inadequate_search')) out.push('Inadequate search. A custodian must conduct a search reasonably calculated to locate all responsive records, including email and electronic files of the employees involved, and should describe the search it performed so its adequacy can be evaluated.');
    if (has('no_records_claim')) out.push(`"No records" despite evidence. ${C(s)} stated that no responsive records exist, but the attached materials show that responsive records were created or received. The Supervisor should require a description of the search performed and production of the records.`);
    if (has('deleted')) out.push('Destruction of records. Records may be destroyed only under an approved retention schedule (G.L. c. 66, § 8; G.L. c. 30, § 42), and never after a request for them is pending. The custodian should explain what records existed, when and why they were destroyed, and what backups exist.');
    if (has('private_accounts')) out.push('Personal accounts and devices. Records "made or received" by public employees in the course of official business are public records "regardless of physical form or characteristics," including messages on personal email accounts, phones and text messaging (G.L. c. 4, § 7, cl. 26; see Friedman v. Division of Administrative Law Appeals, 103 Mass. App. Ct. 806 (2024)). The custodian must ask the employees involved to search those accounts for responsive records.');
    if (has('fees')) {
      const fp = isAgency(s) ? 'the first 4 hours of employee time are free for agencies' : 'municipalities with more than 20,000 people may not charge for the first 2 hours of employee time';
      out.push(`Unlawful fee. ${s.feeAmount ? 'The custodian demanded $' + (+s.feeAmount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '. ' : ''}${s.feeLate ? 'No fee may be charged at all because the custodian did not respond within 10 business days (G.L. c. 66, § 10(e)). ' : ''}Fees are limited to 5 cents per page for black-and-white copies and actual hourly labor at no more than $25 per hour; ${fp}; and no fee may be charged for time spent segregating or redacting unless required by law or approved by the Supervisor (G.L. c. 66, § 10(d)). Any estimate must be itemized and made in good faith (§ 10(b)(viii)).`);
    }
    if (has('fee_waiver')) out.push('Fee waiver. The records access officer may waive or reduce fees where disclosure is in the public interest or the requester lacks the ability to pay (G.L. c. 66, § 10(d)(v)). The request for a waiver was ignored or denied without explanation.');
    if (has('format')) out.push('Format. Records must be provided electronically where they exist in electronic form, and in the format requested where feasible (G.L. c. 66, § 6A(d)).');
    if (has('purpose_identity')) out.push('Improper conditions. A records access officer "may not require the requester to specify the purpose for a request," except to determine whether the request is for a commercial purpose or whether to grant a fee waiver (G.L. c. 66, § 10(d)(viii)). Nothing in the statute conditions access on appearing in person or proving identity.');
    if (has('referred_elsewhere')) out.push(`Improper referral. A custodian may direct a requester elsewhere only for records not within its possession, custody or control (G.L. c. 66, § 10(b)(ii)–(iii)). ${C(s)} holds the requested records.`);
    if (has('other') && s.issuesOther) out.push(String(s.issuesOther).trim());
    return out;
  }
  function asksText(s) {
    const m = {
      respond: `order ${C(s)} to provide a written response that complies with G.L. c. 66, § 10(b) within 10 business days`,
      produce: 'order production of all non-exempt responsive records',
      explain: 'order the custodian to identify each record or portion withheld and to explain, with specificity, how each claimed exemption applies',
      search: 'order an adequate search and a description of the search performed, including the custodians, accounts, date ranges and search terms used',
      segregate: 'order release of all reasonably segregable non-exempt portions of the records',
      nofee: s.feeLate ? 'find that no fee may be charged because the custodian did not respond within 10 business days (G.L. c. 66, § 10(e))' : 'find that the fee exceeds the limits of G.L. c. 66, § 10(d) and order a revised, itemized estimate',
      incamera: 'review the withheld records in camera under 950 CMR 32.08(4)',
      format: 'order production in electronic, searchable form under G.L. c. 66, § 6A(d)',
      refer: `notify the Attorney General of ${C(s)}'s failure to comply under G.L. c. 66, § 10A(b)`
    };
    const a = (s.asks || []).map(k => k === 'other' ? (s.asksOther || '').trim() : m[k]).filter(Boolean);
    return a;
  }
  const ATT = { request: 'My public records request (with full email headers / portal confirmation)', receipt: 'Proof of receipt', responses: 'All written responses from the custodian (with full email headers)', followups: 'My follow-up correspondence and any replies', screens: 'Screenshots showing no response', fee: 'The fee estimate or invoice', determination: 'The prior determination of the Supervisor of Records', after: 'Records or letters received after the determination', evidence: 'Evidence that responsive records exist' };
  function attachList(s) { return (s.attach || []).map(k => k === 'other' ? (s.attachOther || '').trim() : ATT[k]).filter(Boolean); }

  function sigBlock(s) {
    return [s.reqName, s.reqOrgRole, s.reqAddress, s.reqEmail, s.reqPhone].filter(Boolean).map(t => ({ text: String(t), gap: 0 }));
  }
  function reLine(s) { return `Re: ${s.docType === 'noncompliance' ? 'Noncompliance with ' + (s.sprNo || 'Supervisor of Records determination') + ' — ' : s.docType === 'notice' ? 'Public records request — notice before filing suit — ' : 'Petition for appeal — '}${s.custName || 'records custodian'}; request dated ${longDate(s.sentDate) || '(date)'}${s.refNo ? ' (Ref. ' + s.refNo + ')' : ''}${s.subject ? ': ' + s.subject : ''}${s.priorAppeal && s.docType === 'appeal' ? '. Related prior appeal: ' + s.priorAppeal : ''}`; }

  function letter(s) {
    const L = []; const today = longDate(new Date());
    const P = (text, extra) => L.push(Object.assign({ text }, extra || {}));
    P(today);
    if (s.docType === 'notice') {
      P('VIA EMAIL' + (s.raoEmail ? ': ' + s.raoEmail : ''), { bold: true });
      [s.raoName || 'Records Access Officer', s.custName, s.custAddress].filter(Boolean).forEach((t, i, a) => P(t, { gap: i === a.length - 1 ? null : 0 }));
      P(reLine(s), { bold: true });
      P(`Dear ${s.raoName || 'Records Access Officer'}:`);
      const rec = parseISO(s.receivedDate || s.sentDate);
      P(`On ${longDate(s.sentDate)}, I requested public records from ${s.custName || 'your office'} under G.L. c. 66, § 10: ${s.subject || 'the records described in my request'}.${rec ? ` A written response was due by ${longDate(addBusinessDays(rec, 10))}, and production was due no later than ${longDate(addBusinessDays(rec, isAgency(s) ? 15 : 25))} absent an agreed extension or one granted by the Supervisor of Records.` : ''}`);
      const ob = objectionParas(s); if (ob.length) { P('As of today:'); ob.forEach(t => P('•  ' + t, { indent: 18 })); }
      const days = Math.max(1, +s.noticeDays || 10);
      P(`Please provide a complete response and all non-exempt responsive records by ${longDate(addBusinessDays(new Date(), days))}. If I do not receive them by then, I intend to file a civil action in the Superior Court under G.L. c. 66, § 10A(c) without further notice.${s.noticeFees ? ' In that action I will ask the court for costs (and reasonable attorney fees if I am represented) under § 10A(d)(2), which presumes an award when records are produced after a complaint is filed, and for punitive damages under § 10A(d)(4) if the court finds the failure to comply was not in good faith. Punitive damages are paid to the Public Records Assistance Fund.' : ''}`);
      P('Please also preserve all records responsive to my request, including email, text messages and messages on personal accounts or devices used for official business, until this matter is fully resolved.');
      P('I would much rather resolve this without litigation. Thank you for your prompt attention.');
      P('Sincerely,'); P('', { gap: 20 }); sigBlock(s).forEach(x => L.push(x));
      return L;
    }
    P('VIA EMAIL: ' + SPR.email, { bold: true });
    [SPR.name, SPR.title, SPR.office, ...SPR.addr].forEach((t, i, a) => P(t, { gap: i === a.length - 1 ? null : 0 }));
    P(reLine(s), { bold: true });
    P(`Dear Supervisor ${SPR.name.split(' ').pop()}:`);
    if (s.docType === 'noncompliance') {
      const sd = parseISO(s.sprDate); const dl = parseISO(s.sprDeadline) || (sd ? addBusinessDays(sd, 10) : null);
      P(`I write regarding ${s.custName || 'the custodian'}'s failure to comply with your determination in ${s.sprNo || 'my appeal'}, issued ${longDate(s.sprDate) || 'on the date shown in the attached determination'}. The determination ordered as follows: "${String(s.sprOrder || '').trim().replace(/^"|"$/g, '')}"`);
      const what = { nothing: `As of today, ${s.custName || 'the custodian'} has not responded at all.`, partial: `${s.custName || 'The custodian'} provided only a partial response that remains deficient.`, same: `${s.custName || 'The custodian'} repeated its earlier denial without the explanation your determination required.`, late: `${s.custName || 'The custodian'} responded well after the deadline, and the response remains incomplete.` };
      P(`${dl ? 'Compliance was due by ' + longDate(dl) + '. ' : ''}${s.ncWhat === 'other' ? (s.ncWhatOther || '') : (what[s.ncWhat] || '')}${s.ncDetails ? ' ' + String(s.ncDetails).trim() : ''}`);
      P(`Under G.L. c. 66, § 10A(b), "[i]f an agency or municipality refuses or fails to comply with an order issued by the supervisor of records, the supervisor of records may notify the attorney general." I respectfully request that you:`);
      const a = asksText(s); const asks = a.length ? a : [`notify the Attorney General of ${C(s)}'s failure to comply under G.L. c. 66, § 10A(b)`];
      if (!(s.asks || []).includes('refer') && a.length) asks.push(`notify the Attorney General of ${C(s)}'s failure to comply under G.L. c. 66, § 10A(b)`);
      asks.forEach((t, i) => P(`${i + 1}.  ${t.charAt(0).toUpperCase() + t.slice(1)}.`, { indent: 18 }));
      P('I reserve my right to file a civil action in the Superior Court under G.L. c. 66, § 10A(c).');
    } else {
      P(`Under G.L. c. 66, § 10A(a) and 950 CMR 32.08(1), I petition the Supervisor of Records to review ${s.custName || 'the custodian'}'s ${s.respStatus === 'none' || s.respStatus === 'auto_ack' ? 'failure to respond to' : 'response to'} my public records request.`);
      const rec = parseISO(s.receivedDate);
      P(`Background. On ${longDate(s.sentDate) || '(date)'}, I sent a written public records request${s.method && s.method !== 'other' ? ' by ' + ({ email: 'email', portal: 'the online records portal', mail: 'mail', hand: 'hand delivery', fax: 'fax' }[s.method]) : ''} to ${s.raoName ? s.raoName + ', ' : ''}${s.custName || 'the custodian'}${s.refNo ? ' (reference ' + s.refNo + ')' : ''}${rec ? ', which was received on ' + longDate(rec) : ''}. The request sought: ${String(s.reqText || s.subject || '').trim().replace(/\s+$/, '')}`.replace(/([^.!?"])$/, '$1.'));
      const rs = s.respStatus === 'other' ? s.respStatusOther : (D.RESPONSE_STATUS.find(r => r[0] === s.respStatus) || [])[1];
      if (s.respStatus === 'none') P('As of today, I have received no response.');
      else if (rs) P(`Response. ${s.respDate ? 'On ' + longDate(s.respDate) + ', ' : ''}${s.custName || 'the custodian'} provided the following: ${rs.toLowerCase()}.${s.respSummary ? ' ' + String(s.respSummary).trim() : ''}`.replace(/\.\.$/, '.'));
      const ob = objectionParas(s);
      if (ob.length) { P('Objections. I object to the response, or lack of response, for the following reasons:'); ob.forEach((t, i) => P(`${i + 1}.  ${t}`, { indent: 18 })); }
      if (s.details) P(String(s.details).trim());
      const a = asksText(s);
      if (a.length) { P('Relief requested. I respectfully ask that the Supervisor:'); a.forEach((t, i) => P(`${String.fromCharCode(97 + i)}.  ${t.charAt(0).toUpperCase() + t.slice(1)}.`, { indent: 18 })); }
      P(`As required by 950 CMR 32.08(1)(g), I am sending a copy of this petition to the records access officer${s.raoName ? ', ' + s.raoName : ''}.`);
    }
    const att = attachList(s);
    if (att.length) { P('Attachments:', { bold: true, gap: 4 }); att.forEach((t, i) => P(`${i + 1}. ${t}`, { indent: 18, gap: i === att.length - 1 ? null : 2 })); }
    P('Thank you for your attention to this matter.');
    P('Respectfully,'); P('', { gap: 20 }); sigBlock(s).forEach(x => L.push(x));
    P(`cc: ${s.raoName || 'Records Access Officer'}, ${s.custName || ''}${s.raoEmail ? ' (' + s.raoEmail + ')' : ''}`.replace(', (', ' (').replace(/, $/, ''), { gap: 0 });
    return L;
  }

  function emailParts(s) {
    if (s.docType === 'notice') return { to: s.raoEmail || '', cc: '', subject: `Public records request ${longDate(s.sentDate)}${s.refNo ? ' (' + s.refNo + ')' : ''} — response requested before suit` };
    return { to: SPR.email, cc: s.raoEmail || '', subject: (s.docType === 'noncompliance' ? `Noncompliance with ${s.sprNo || 'SPR determination'} — ` : 'Public records appeal — ') + `${s.custName || ''}, request of ${longDate(s.sentDate)}` + (s.priorAppeal && s.docType === 'appeal' ? ` (related to ${s.priorAppeal})` : '') };
  }
  function emailBody(s) {
    const att = attachList(s);
    const intro = s.docType === 'notice' ? `Dear ${s.raoName || 'Records Access Officer'},\n\nPlease see the attached letter regarding my public records request of ${longDate(s.sentDate)}.`
      : s.docType === 'noncompliance' ? `Dear Supervisor of Records,\n\nAttached is my letter regarding ${s.custName || 'the custodian'}'s noncompliance with ${s.sprNo || 'your determination'}. A copy goes to the records access officer, ${s.raoName || ''}, on this email.`
        : `Dear Supervisor of Records,\n\nAttached is my petition for appeal under G.L. c. 66, § 10A(a) and 950 CMR 32.08 concerning ${s.custName || 'the custodian'}'s ${s.respStatus === 'none' ? 'failure to respond to' : 'response to'} my public records request of ${longDate(s.sentDate)}. As required by 950 CMR 32.08(1)(g), the records access officer, ${s.raoName || ''}, is copied on this email.`;
    return `${intro}\n\nAttached:\n- ${s.docType === 'notice' ? 'Letter' : 'Petition letter'} (PDF)\n${att.map(a => '- ' + a).join('\n')}\n\nThank you,\n${[s.reqName, s.reqOrgRole, s.reqAddress, s.reqEmail, s.reqPhone].filter(Boolean).join('\n')}`;
  }

  /* ---------- Sidebar ---------- */
  function missing(s) {
    const m = [];
    if (!s.reqName) m.push('Your name (Step 2)'); if (!s.reqEmail) m.push('Your email (Step 2)');
    if (!s.custName) m.push('Custodian (Step 3)'); if (!s.raoEmail) m.push('RAO email for the required cc (Step 3)');
    if (!s.sentDate) m.push('Date of request (Step 4)');
    if (s.docType === 'appeal') { if (!s.respStatus) m.push('What response you got (Step 5)'); if (!(s.issues || []).length) m.push('At least one objection (Step 5)'); if (s.method === 'phone' || s.method === 'oral') m.push('Oral requests cannot be appealed'); }
    if (s.docType === 'noncompliance') { if (!s.sprNo) m.push('SPR number (Step 5)'); if (!s.sprOrder) m.push('What the order said (Step 5)'); }
    if (!(s.attach || []).includes('request') && s.docType !== 'notice') m.push('Attach your request (Step 7, required)');
    return m;
  }
  function update(s) {
    const m = missing(s);
    const pill = $('#statusPill'); pill.textContent = m.length ? m.length + ' item' + (m.length > 1 ? 's' : '') + ' to finish' : 'Ready to send'; pill.className = 'pill ' + (m.length ? 'no' : 'ok');
    $('#missingList').innerHTML = m.map(x => `<li>${esc(x)}</li>`).join('');
    const out = []; const sent = parseISO(s.sentDate); const rec = parseISO(s.receivedDate) || sent; const resp = parseISO(s.respDate);
    if (rec) {
      out.push(['Response was due (10 business days)', addBusinessDays(rec, 10)]);
      out.push([`Production cap (${isAgency(s) ? 15 : 25} business days)`, addBusinessDays(rec, isAgency(s) ? 15 : 25)]);
    }
    if (s.docType === 'appeal') {
      const base = resp && s.respStatus !== 'none' && s.respStatus !== 'auto_ack' ? resp : sent;
      if (base) out.push([`Last day to appeal (90 calendar days from the ${base === resp ? 'response' : 'request'})`, addCalendarDays(base, 90), true]);
      out.push(['Supervisor decides within', '10 business days of receiving your petition']);
    }
    if (s.docType === 'noncompliance') { const sd = parseISO(s.sprDate); const dl = parseISO(s.sprDeadline) || (sd ? addBusinessDays(sd, 10) : null); if (dl) out.push(['Compliance was due', dl]); }
    const now = new Date(); now.setHours(0, 0, 0, 0);
    $('#sDeadlines').innerHTML = out.length ? '<dl class="kv">' + out.map(([k, d]) => {
      if (typeof d === 'string') return `<dt>${esc(k)}</dt><dd><b>${esc(d)}</b></dd>`;
      const past = d < now; return `<dt>${esc(k)}</dt><dd><b>${esc(longDate(d))}</b>${past ? ' (passed)' : ''}</dd>`;
    }).join('') + '</dl><p class="opt">Business days skip weekends and Massachusetts legal holidays.</p>' + (out.some(o => o[2] && o[1] < now) ? '<div class="bad">The 90-day appeal window looks closed. You can send a NEW written request for the same records and appeal its response, or go straight to court under § 10A(c), which has no such 90-day limit.</div>' : '') : '<p class="opt">Enter the request date in Step 4.</p>';
    $$('[data-nav]', nav).forEach(a => { const sec = document.getElementById(a.dataset.nav); a.classList.toggle('hidden', !!(sec && sec.classList.contains('hidden'))); });
  }

  /* ---------- Actions ---------- */
  const status = t => { const el = $('#sStatus'); el.textContent = t; el.classList.remove('hidden'); };
  const fname = s => (s.docType === 'notice' ? 'notice-letter-' : s.docType === 'noncompliance' ? 'spr-noncompliance-letter-' : 'spr-appeal-petition-') + slug(s.custName || 'custodian');
  const actions = {
    sPreview: () => { const pre = $('#sFull'); pre.textContent = O.letterText(letter(form.state)); pre.classList.remove('hidden'); pre.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    sPdf: async () => { try { download(fname(form.state) + '.pdf', new Blob([await O.letterPDF(letter(form.state), { title: reLine(form.state) })], { type: 'application/pdf' })); status('Letter PDF downloaded. Read it, sign it, then attach it with your exhibits.'); } catch (e) { status('Error: ' + e.message); } },
    sDoc: () => { download(fname(form.state) + '.doc', new Blob([O.letterDoc(letter(form.state), { title: reLine(form.state) })], { type: 'application/msword' })); status('Editable Word file downloaded.'); },
    sEmail: () => { const s = form.state, e = emailParts(s); const q = [e.cc ? 'cc=' + encodeURIComponent(e.cc) : '', 'subject=' + encodeURIComponent(e.subject), 'body=' + encodeURIComponent(emailBody(s))].filter(Boolean).join('&'); location.href = 'mailto:' + encodeURIComponent(e.to).replace(/%40/g, '@') + '?' + q; status('Your email program should open. Attach the letter PDF and every document listed before sending.'); },
    sCopy: async () => { const s = form.state, e = emailParts(s); const t = `To: ${e.to}\n${e.cc ? 'Cc: ' + e.cc + '\n' : ''}Subject: ${e.subject}\n\n${emailBody(s)}`; try { await navigator.clipboard.writeText(t); toast('Email text copied 📋'); } catch (err) { const pre = $('#sFull'); pre.textContent = t; pre.classList.remove('hidden'); status('Copy blocked by the browser; the email text is shown below to copy by hand.'); } },
    sImport: () => {
      const b = store.get('pr-builder-v1', null); if (!b) { toast('No Complaint Builder draft found in this browser.'); return; }
      const r = (b.requests || [])[0] || {}; const t = D.DEFENDANT_TYPES.find(d => d.v === b.defType);
      const map = { reqName: b.isMinor ? b.nextFriendName : b.plaintiffName, reqAddress: b.plaintiffAddress, reqEmail: b.plaintiffEmail, reqPhone: b.plaintiffPhone, custName: b.defName, custKind: t ? (t.venue === 'suffolk' ? 'agency' : 'municipality') : undefined, raoName: b.raoName, raoEmail: b.raoEmail, custAddress: b.defAddress, sentDate: r.sentDate, receivedDate: r.receivedDate, refNo: r.tracking, subject: r.subject, reqText: r.text, respStatus: b.responseStatus, respDate: b.responseDate, respSummary: b.responseSummary, issues: (b.issues || []).filter(i => ISSUE_OPTS.some(o => o.v === i) || i === 'other'), issuesOther: b.issuesOther, exemptions: b.exemptionsCited, feeAmount: b.feeAmount };
      const s = Object.assign({}, form.state); Object.keys(map).forEach(k => { if (map[k] != null && map[k] !== '') s[k] = map[k]; });
      form.setState(s); toast('Imported from your Complaint Builder draft ✅');
    },
    sClear: () => { if (confirm('Clear every answer on this page? This cannot be undone.')) { form.clear(); toast('Cleared.'); } }
  };
  document.addEventListener('click', e => { const t = e.target.closest('button[id], a[id]'); if (t && actions[t.id]) { e.preventDefault(); actions[t.id](); } });

  form.render(); ready = true; update(form.state);
})();
