/* Motions & filings library: builds court-ready papers (as blocks for the shared PDF / Word / text engine) from the
   Complaint Builder answers (s), the Motions page answers (m) and the exhibit list (ex).
   Every motion follows Superior Court Rule 9A (12-point, double-spaced, title on page one, email address on the papers,
   request for hearing if wanted), Rule 9C (conference certificate) and Rule 9B (certificate of service on the last page). */
window.PRMotions = (function () {
  'use strict';
  const D = window.PRDATA; const C = window.PRComplaint; const { longDate, list } = window.PR;
  const clean = t => String(t || '').trim().replace(/\s+\n/g, '\n');
  const endP = t => { t = clean(t); return t && !/[.!?:;]["”’)\]]*$/.test(t) ? t + '.' : t; };
  const lc1 = t => t ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  const has = (s, k, v) => Array.isArray(s[k]) && s[k].includes(v);
  const label = (arr, v) => { const o = (arr || []).find(x => (Array.isArray(x) ? x[0] : x.v) === v); return o ? (Array.isArray(o) ? o[1] : o.label) : ''; };

  /* ---------- shared pieces ---------- */
  function parties(s) {
    const defName = clean(s.defName); const dept = s.defDeptAsParty && clean(s.defDept);
    const defendants = dept ? [defName, `${defName} ${dept}`] : [defName];
    return { P: C.captionName(s), defendants, plural: defendants.length > 1, D: dept ? 'Defendants' : 'Defendant', defName, Dposs: dept ? 'Defendants\'' : 'Defendant\'s' };
  }
  function caption(s, m, title) {
    const p = parties(s); const di = C.defInfo(s);
    return [{ t: 'caption', county: di.county, plaintiff: p.P, defendants: p.defendants, plural: p.plural, docket: clean(m.docket) }, { t: 'title', text: title }];
  }
  function sig(s, lead) {
    const si = C.sigInfo(s); const lines = si.lines.slice();
    const atty = ['self_attorney', 'attorney_for_client', 'represented'].includes(s.repMode);
    const email = atty ? s.attyEmail : s.plaintiffEmail;
    if (!clean(email)) lines.push('I certify that I do not have an email address (Superior Court Rule 9A(a)(5)(v)).');
    return { t: 'sig', by: si.by, lines, lead: lead == null ? undefined : lead };
  }
  function signer(s) {
    const atty = ['self_attorney', 'attorney_for_client', 'represented'].includes(s.repMode);
    if (atty) return clean(s.attyName);
    return s.isMinor ? clean(s.nextFriendName) : clean(s.plaintiffName);
  }
  function affiantName(s, m) { return clean(m.affiant) || (s.isMinor && s.minorWhoRequested === 'minor' ? C.minorShort(s) : (s.isMinor ? clean(s.nextFriendName) : clean(s.plaintiffName))); }
  function served(s, m) {
    const who = clean(m.oppName) ? `${clean(m.oppName)}${clean(m.oppFirm) ? ', ' + clean(m.oppFirm) : ''}, counsel for ${parties(s).D}` : `${parties(s).D} ${clean(s.defName)}`;
    const addr = clean(m.oppAddress) || (clean(m.oppName) ? '' : clean(s.defAddress));
    const email = clean(m.oppEmail);
    const how = { email: `by email to ${email || 'the email address on file for that party'}`, mail: `by first-class mail, postage prepaid, addressed to ${addr || clean(s.defAddress)}`, hand: `by hand delivery to ${addr || clean(s.defAddress)}`, efile: `through the eFileMA electronic service system${email ? ' and by email to ' + email : ''}` }[m.serviceMethod || 'email'];
    return `${who}, ${how}`;
  }
  function certService(s, m) {
    return [
      { t: 'p', center: true, bold: true, text: 'CERTIFICATE OF SERVICE' },
      { t: 'p', flush: true, single: true, text: `I hereby certify that on ${m.serviceDate ? longDate(m.serviceDate) : 'the date written below'} a true copy of the above document was served upon ${served(s, m)}.` },
      { t: 'sig', lead: '', by: '', lines: [signer(s)], date: m.serviceDate ? longDate(m.serviceDate) : undefined }
    ];
  }
  function cert9C(s, m, motionName) {
    let text;
    if (m.confHeld === 'prefiling' || !m.confHeld) text = `No conference under Superior Court Rule 9C was possible before filing this motion: it is filed with the Complaint, before any defendant has been served or has appeared through counsel. ${parties(s).P.split(',')[0]} will confer with counsel for ${parties(s).D} promptly after an appearance is entered and will inform the Court of the result.`;
    else if (m.confHeld === 'tried') text = `The undersigned certifies that the conference required by Superior Court Rule 9C was not held despite reasonable efforts by ${parties(s).P.split(',')[0]} to initiate it by telephone or in person. Those efforts were: ${endP(m.confEfforts) || 'telephone calls and emails to opposing counsel that were not returned.'}`;
    else {
      const res = { opposes: `${parties(s).D} oppose${parties(s).plural ? '' : 's'} the motion.`, assents: `${parties(s).D} assent${parties(s).plural ? '' : 's'} to the motion.`, none: `${parties(s).D} take${parties(s).plural ? '' : 's'} no position on the motion.`, partial: endP(m.confNarrowed) || 'The parties narrowed but did not resolve their disagreement.' }[m.confResult || 'opposes'];
      text = `The undersigned certifies that on ${m.confDate ? longDate(m.confDate) : 'the date of the conference'}${clean(m.confTime) ? ' at ' + clean(m.confTime) : ''} a conference was held ${m.confHow === 'person' ? 'in person' : 'by telephone'} between ${signer(s)} and ${clean(m.confWith) || clean(m.oppName) || 'counsel for ' + parties(s).D}, in a good faith effort to narrow the areas of disagreement concerning ${motionName}. ${res}`;
    }
    return [{ t: 'p', center: true, bold: true, text: 'RULE 9C CERTIFICATE' }, { t: 'p', flush: true, single: true, text }];
  }
  function hearingReq(m, presumptive) {
    if (m.hearing === 'no') return [];
    return [{ t: 'p', center: true, bold: true, text: 'REQUEST FOR HEARING' }, { t: 'p', flush: true, single: true, text: `Pursuant to Superior Court Rule 9A(c)${presumptive ? '(3)' : '(2)'}, Plaintiff requests a hearing on this motion.` }];
  }
  function proposedOrder(s, m, title, items) {
    return [{ t: 'pb' }, ...caption(s, m, '[PROPOSED] ' + title), { t: 'p', text: 'Upon consideration of the motion, and for good cause shown, it is hereby ORDERED that:' },
      ...items.map((x, i) => ({ t: 'li', mark: String(i + 1), text: x })),
      { t: 'sig', lead: 'SO ORDERED.', by: '', lines: ['Justice of the Superior Court'] }];
  }
  function affidavit(s, m, title, paras) {
    const who = affiantName(s, m);
    return [{ t: 'pb' }, ...caption(s, m, title),
      { t: 'p', text: `I, ${who}, state the following on personal knowledge:` },
      ...paras.map((x, i) => ({ t: 'np', n: i + 1, text: endP(x) })),
      { t: 'sig', lead: 'Signed under the pains and penalties of perjury.', by: '', lines: [who] }];
  }

  /* ---------- facts drawn from the builder ---------- */
  function exhibitFor(ex, cats) { const e = (ex || []).find(x => cats.includes(x.category)); return e ? 'Exhibit ' + e.label : ''; }
  function facts(s, ex) {
    const p = parties(s); const out = []; const reqs = (s.requests || []).filter(r => r && (r.text || r.subject || r.receivedDate)); const one = reqs.length <= 1;
    const reqEx = exhibitFor(ex, ['Original request']); const recEx = exhibitFor(ex, ['Proof of delivery / receipt', 'Portal screenshot']);
    reqs.forEach((r, i) => {
      const nm = one ? 'the Request' : `Request ${i + 1}`;
      const how = label(D.DELIVERY, r.method) || clean(r.methodOther);
      out.push({ text: `On ${longDate(r.sentDate) || longDate(r.receivedDate) || 'the date shown on the request'}, a written public records request under G.L. c. 66, § 10 was submitted to ${p.defName}${r.sentTo ? ' (' + clean(r.sentTo) + ')' : ''}${how ? ' by ' + lc1(how) : ''}${r.tracking ? ', reference no. ' + clean(r.tracking) : ''} (${nm}), seeking ${lc1(clean(r.subject).replace(/\.$/, '')) || 'the records described in it'}`, cite: reqEx });
      if (r.receivedDate) out.push({ text: `${p.defName} received ${nm} on ${longDate(r.receivedDate)}`, cite: recEx });
    });
    const rs = s.responseStatus;
    const respEx = exhibitFor(ex, ['Custodian response']); const noRespEx = exhibitFor(ex, ['Proof of no response (sent folder / portal status)']);
    if (rs === 'none') out.push({ text: `${p.defName} did not provide any written response within ten business days of receipt`, cite: noRespEx });
    else if (rs) out.push({ text: `${s.responseDate ? 'On ' + longDate(s.responseDate) + ', ' : ''}${p.defName} responded as follows: ${clean(s.responseSummary) || lc1(label(D.RESPONSE_STATUS, rs))}`, cite: respEx });
    (s.timeline || []).filter(e => e && (e.what || e.date)).forEach(e => out.push({ text: `${e.date ? 'On ' + longDate(e.date) + ', ' : ''}${clean(e.who) ? clean(e.who) + ' ' : ''}${lc1(clean(e.what))}`, cite: clean(e.exhibit) }));
    if (has(s, 'issues', 'improper_withholding') || has(s, 'issues', 'improper_redaction')) {
      if (s.exemptionsCited && s.exemptionsCited.length) out.push({ text: `${p.defName} withheld or redacted records citing ${list(s.exemptionsCited.map(v => { const x = D.EXEMPTIONS.find(e => e.v === v); return x ? x.label.split(':')[0] : v; }))}`, cite: respEx });
      if (s.withheldWhat) out.push({ text: `The records withheld or redacted are: ${clean(s.withheldWhat).replace(/\.$/, '')}`, cite: respEx });
    }
    if (s.missingRecords) out.push({ text: `The following records remain unproduced: ${clean(s.missingRecords).replace(/\.$/, '')}`, cite: '' });
    if (s.existenceEvidence) out.push({ text: clean(s.existenceEvidence), cite: exhibitFor(ex, ['Evidence records exist']) });
    if (s.sprStatus && s.sprStatus !== 'none') out.push({ text: `An appeal was filed with the Supervisor of Records (status: ${lc1(label(D.SPR_STATUS, s.sprStatus))})`, cite: exhibitFor(ex, ['SPR determination / order', 'SPR appeal petition']) });
    if (s.asOfDate) out.push({ text: `As of ${longDate(s.asOfDate)}, ${p.defName} had not produced all responsive, non-exempt records`, cite: '' });
    return out;
  }
  const issueLabels = s => (s.issues || []).map(v => label(D.ISSUES.map(i => [i.v, i.label]), v)).filter(Boolean);
  function intro(s, act) { return `Plaintiff ${parties(s).P} ("Plaintiff") ${act}`; }

  /* ---------- argument paragraphs used in memoranda ---------- */
  function lawArgs(s) {
    const a = [];
    a.push(['Every record is presumed public, and the burden is on the government.', `In an action under G.L. c. 66, § 10A(c), "a presumption shall exist that each record sought is public and the burden shall be on the defendant agency or municipality to prove, by a preponderance of the evidence, that such record or portion of the record may be withheld in accordance with state or federal law." G.L. c. 66, § 10A(d)(1)(iv). The Court determines the propriety of the defendant's action de novo. G.L. c. 66, § 10A(d)(1)(ii). The statutory exemptions in G.L. c. 4, § 7(26) are construed narrowly, and the public records law favors disclosure. Globe Newspaper Co. v. Boston Retirement Bd., 388 Mass. 427, 436 (1983).`]);
    if (has(s, 'issues', 'no_response') || has(s, 'issues', 'deficient_response') || has(s, 'issues', 'missed_deadline'))
      a.push(['The defendant did not meet the statute\'s deadlines.', `A records access officer must provide the records, or a written response containing the information required by G.L. c. 66, § 10(b), within ten business days after receiving the request. G.L. c. 66, § 10(a)–(b). Any production beyond that date must be completed within the time the statute allows (no more than fifteen business days for an agency and twenty-five for a municipality after receipt, absent agreement or an extension granted by the Supervisor of Records). G.L. c. 66, § 10(b)(vi), (c). The record shows those deadlines passed without compliance.`]);
    if (has(s, 'issues', 'improper_withholding') || has(s, 'issues', 'improper_redaction') || has(s, 'issues', 'no_exemption_explained'))
      a.push(['The withholding was not justified with specificity.', `A written response that withholds a record must identify the records withheld and state "the specific reasons" for withholding them, including the specific exemption and how it applies to each record or portion. G.L. c. 66, § 10(b)(iv). Where only part of a record is exempt, the custodian must release the remainder. G.L. c. 66, § 10(a); Reinstein v. Police Comm'r of Boston, 378 Mass. 281, 289–290 (1979). Citing an exemption without explaining how it applies does not carry the defendant's burden under § 10A(d)(1)(iv).`]);
    if (has(s, 'issues', 'inadequate_search') || has(s, 'issues', 'no_records_claim') || has(s, 'issues', 'incomplete') || has(s, 'issues', 'private_accounts'))
      a.push(['The search was inadequate.', `A custodian must make a diligent, good faith search reasonably calculated to locate responsive records, including records held in electronic systems and accounts used to conduct official business. Records made or received by public employees in the course of public business are "public records" regardless of where they are stored. G.L. c. 4, § 7(26). The evidence identified in the accompanying affidavit shows responsive records exist that were not produced or accounted for.`]);
    if (has(s, 'issues', 'fees') || has(s, 'issues', 'fee_waiver'))
      a.push(['The fee assessed was unlawful.', `Fees are limited by G.L. c. 66, § 10(d): no more than $25 per hour for search and segregation time (after the free hours the statute provides), no charge for redaction time without Supervisor approval, and five cents per page for black-and-white paper copies. If the custodian did not respond within ten business days, it "shall not" charge any fee. G.L. c. 66, § 10(e).`]);
    if (has(s, 'issues', 'spr_noncompliance'))
      a.push(['The defendant ignored an order of the Supervisor of Records.', `When a custodian fails to comply with a Supervisor's order, the requester may seek enforcement, and the Supervisor may refer the matter to the Attorney General. G.L. c. 66, § 10A(b). This Court has "all remedies at law or in equity" to compel compliance. G.L. c. 66, § 10A(c).`]);
    return a;
  }

  /* ---------- the documents ---------- */
  const DOCS = {};

  DOCS.expedite = {
    title: 'Motion to Expedite and for a Speedy Hearing', group: 'early', rule: 'G.L. c. 66, § 10A(d)(1)(iii); Superior Court Rule 9A',
    when: 'File with the complaint or right after service. The statute says the Superior Court "shall, when feasible, expedite the proceeding."',
    build(s, m, ex) {
      const p = parties(s); const days = +m.expediteDays || 30;
      const B = [...caption(s, m, 'PLAINTIFF\'S MOTION TO EXPEDITE PROCEEDINGS AND FOR A SPEEDY HEARING'),
        { t: 'p', text: `${intro(s, 'moves under G.L. c. 66, § 10A(d)(1)(iii) for an order expediting this public records action. The statute directs that "the superior court shall, when feasible, expedite the proceeding." In support, Plaintiff states:')}` },
        { t: 'np', n: 1, text: `This is an action to enforce the Massachusetts Public Records Law, G.L. c. 66, §§ 10 and 10A, against ${p.defName}.` },
        { t: 'np', n: 2, text: `The records were requested ${(() => { const r = (s.requests || [])[0] || {}; return r.receivedDate ? 'and received by ' + p.defName + ' on ' + longDate(r.receivedDate) : 'months ago'; })()}. The statute required a response within ten business days. G.L. c. 66, § 10(a)–(b).` },
        { t: 'np', n: 3, text: endP(m.expediteReason) || 'Public records lose much of their value to the public when access is delayed, and every week of delay compounds the violation.' },
        { t: 'np', n: 4, text: 'Expediting this case imposes no unfair burden on the defendant, which has had the request and the records in its control since the request was made.' },
        { t: 'p', text: 'WHEREFORE, Plaintiff respectfully requests that the Court:' },
        { t: 'li', mark: 'A', text: `Advance this case for a prompt hearing and decision;` },
        { t: 'li', mark: 'B', text: `Order ${p.D} to produce all responsive records not claimed to be exempt, together with an index of any record withheld or redacted stating the specific exemption and reason for each, within ${days} days;` },
        { t: 'li', mark: 'C', text: 'Set an expedited schedule for dispositive motions; and' },
        { t: 'li', mark: 'D', text: 'Grant such further relief as is just.' },
        ...hearingReq(m), sig(s), ...cert9C(s, m, 'this motion'), ...certService(s, m),
        ...proposedOrder(s, m, 'ORDER ON PLAINTIFF\'S MOTION TO EXPEDITE', ['This case is advanced for prompt hearing and decision under G.L. c. 66, § 10A(d)(1)(iii).', `Within ${days} days, ${p.D} shall produce all responsive records not claimed to be exempt and serve an index identifying each record withheld or redacted, with the specific exemption and the reason it applies.`, 'The parties shall confer and submit a proposed expedited schedule for dispositive motions within 14 days.'])];
      return B;
    }
  };

  DOCS.incamera = {
    title: 'Motion for a Withholding Index and In Camera Review', group: 'early', rule: 'G.L. c. 66, §§ 10(b)(iv), 10A(d)(1)(ii) and (iv); Superior Court Rule 9A',
    when: 'Use when records are withheld or redacted and the defendant has not explained, record by record, why.',
    show: s => has(s, 'issues', 'improper_withholding') || has(s, 'issues', 'improper_redaction') || has(s, 'issues', 'no_exemption_explained') || (s.relief || []).includes('index') || (s.relief || []).includes('incamera'),
    build(s, m, ex) {
      const p = parties(s); const days = +m.indexDays || 14;
      return [...caption(s, m, 'PLAINTIFF\'S MOTION FOR A WITHHOLDING INDEX AND FOR IN CAMERA REVIEW'),
        { t: 'p', text: `${intro(s, `moves for an order requiring ${p.D} to serve an index of every record withheld or redacted, and to submit the withheld records to the Court for in camera review. In support, Plaintiff states:`)}` },
        { t: 'np', n: 1, text: `${p.defName} has withheld or redacted records responsive to Plaintiff's public records request${s.withheldWhat ? ', namely ' + clean(s.withheldWhat).replace(/\.$/, '') : ''}.` },
        { t: 'np', n: 2, text: 'A custodian that withholds a record must identify it and state "the specific reasons" for withholding it, including how each claimed exemption applies. G.L. c. 66, § 10(b)(iv). The defendant bears the burden of proving by a preponderance of the evidence that each record or portion may be withheld. G.L. c. 66, § 10A(d)(1)(iv).' },
        { t: 'np', n: 3, text: 'The Court decides the propriety of the withholding de novo and "may inspect the contents of any defendant agency or municipality record in camera." G.L. c. 66, § 10A(d)(1)(ii).' },
        { t: 'np', n: 4, text: 'Without a record-by-record index, neither Plaintiff nor the Court can test the claimed exemptions, and Plaintiff cannot respond to the defendant\'s arguments.' },
        { t: 'p', text: 'WHEREFORE, Plaintiff requests that the Court order that:' },
        { t: 'li', mark: 'A', text: `Within ${days} days, ${p.D} serve an index listing, for each record or portion withheld or redacted, its date, author, recipients, type, general subject, the specific exemption claimed, and a particularized explanation of why the exemption applies;` },
        { t: 'li', mark: 'B', text: `${p.D} submit unredacted copies of the withheld records to the Court under seal for in camera review; and` },
        { t: 'li', mark: 'C', text: 'Such further relief be granted as is just.' },
        ...hearingReq(m), sig(s), ...cert9C(s, m, 'this motion'), ...certService(s, m),
        ...proposedOrder(s, m, 'ORDER FOR WITHHOLDING INDEX AND IN CAMERA REVIEW', [`Within ${days} days, ${p.D} shall serve an index listing, for each record or portion withheld or redacted, its date, author, recipients, type, general subject, the specific exemption claimed and a particularized explanation of why it applies.`, `Within the same period, ${p.D} shall deliver unredacted copies of the withheld records to the Court under seal for in camera review under G.L. c. 66, § 10A(d)(1)(ii).`])];
    }
  };

  DOCS.sj = {
    title: 'Motion for Summary Judgment (complete Rule 9A / 56 package)', group: 'dispositive', rule: 'Mass. R. Civ. P. 56; Superior Court Rules 9A(b)(5), 9C',
    when: 'Plaintiff may move any time after 20 days from filing the complaint (Rule 56(a)). Best once the defendant has answered and the facts (the request, the dates, the response) are documented.',
    build(s, m, ex) {
      const p = parties(s); const F = facts(s, ex);
      const affRef = n => `Pl. Aff. ¶ ${n}`;
      const B = [...caption(s, m, 'PLAINTIFF\'S MOTION FOR SUMMARY JUDGMENT'),
        { t: 'p', text: `${intro(s, `moves under Mass. R. Civ. P. 56 for summary judgment on all claims in the Complaint against ${p.D}. There is no genuine issue as to any material fact, and Plaintiff is entitled to judgment as a matter of law because ${p.D} ${p.plural ? 'have' : 'has'} not carried ${p.plural ? 'their' : 'its'} statutory burden of proving that the records may be withheld (G.L. c. 66, § 10A(d)(1)(iv)) and did not comply with G.L. c. 66, § 10.`)}` },
        { t: 'p', text: 'In support, Plaintiff relies on the accompanying Memorandum of Law, Statement of Undisputed Material Facts, Affidavit of ' + affiantName(s, m) + ', and the exhibits listed in the Index to Appendix.' },
        { t: 'p', text: 'WHEREFORE, Plaintiff requests that the Court enter summary judgment for Plaintiff, declare that the records are public records that must be disclosed, order production of all responsive, non-exempt records within a time set by the Court, award costs' + ((s.relief || []).includes('attyfees') ? ' and reasonable attorney fees' : '') + ' under G.L. c. 66, § 10A(d)(2), order waiver of any fee assessed under § 10(d) as required by § 10A(d)(3), and grant such further relief as is just.' },
        ...hearingReq(m, true), sig(s), ...cert9C(s, m, 'this motion for summary judgment, including whether Plaintiff should refrain from filing it and whether any areas of disagreement could be resolved by stipulation'), ...certService(s, m)];
      // Memorandum
      B.push({ t: 'pb' }, ...caption(s, m, 'MEMORANDUM OF LAW IN SUPPORT OF PLAINTIFF\'S MOTION FOR SUMMARY JUDGMENT'));
      B.push({ t: 'h', text: 'INTRODUCTION' }, { t: 'p', text: `This is a public records case. Plaintiff asked ${p.defName} for public records. ${issueLabels(s).length ? 'The undisputed record shows: ' + list(issueLabels(s).map(lc1)) + '.' : 'The undisputed record shows the defendant did not comply with the statute.'} The Public Records Law places the burden on the government, and the government cannot carry it on this record.` });
      B.push({ t: 'h', text: 'STATEMENT OF FACTS' }, { t: 'p', text: 'The material facts are set out in Plaintiff\'s Statement of Undisputed Material Facts ("SUMF"), filed with this memorandum, and are summarized here.' });
      F.slice(0, 12).forEach((f, i) => B.push({ t: 'p', text: endP(f.text) + ` (SUMF ¶ ${i + 1}.)` }));
      B.push({ t: 'h', text: 'STANDARD OF REVIEW' }, { t: 'p', text: 'Summary judgment is appropriate when "there is no genuine issue as to any material fact and . . . the moving party is entitled to a judgment as a matter of law." Mass. R. Civ. P. 56(c). A party opposing a properly supported motion "may not rest upon the mere allegations or denials of his pleading," but must set forth specific facts showing a genuine issue for trial. Mass. R. Civ. P. 56(e).' });
      B.push({ t: 'h', text: 'ARGUMENT' });
      lawArgs(s).forEach(([h, t], i) => { B.push({ t: 'sub', text: `${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i]}.  ${h}` }, { t: 'p', text: t }); });
      B.push({ t: 'sub', text: `${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][lawArgs(s).length]}.  Plaintiff is entitled to costs${(s.relief || []).includes('attyfees') ? ' and fees' : ''}.` }, { t: 'p', text: 'There is "a presumption in favor of an award of fees and costs" when the requester obtains relief through a judicial order, a consent decree, or the provision of requested documents after the filing of a complaint, unless the defendant proves one of five statutory exceptions. G.L. c. 66, § 10A(d)(2). If fees and costs are awarded, the Court "shall order the agency or municipality to waive any fee assessed" under § 10(d). G.L. c. 66, § 10A(d)(3).' });
      B.push({ t: 'h', text: 'CONCLUSION' }, { t: 'p', text: 'For these reasons, the Court should allow Plaintiff\'s Motion for Summary Judgment.' }, sig(s), ...certService(s, m));
      // SUMF
      B.push({ t: 'pb' }, ...caption(s, m, 'PLAINTIFF\'S STATEMENT OF UNDISPUTED MATERIAL FACTS'), { t: 'p', text: 'Pursuant to Superior Court Rule 9A(b)(5), Plaintiff submits the following statement of material facts as to which there is no genuine issue to be tried.' });
      F.forEach((f, i) => B.push({ t: 'np', n: i + 1, text: endP(f.text).replace(/\.$/, '') + `. (${affRef(i + 1)}${f.cite ? '; ' + f.cite : ''}.)` }));
      B.push(sig(s), ...certService(s, m));
      // Affidavit
      B.push(...affidavit(s, m, 'AFFIDAVIT OF ' + affiantName(s, m).toUpperCase() + ' IN SUPPORT OF PLAINTIFF\'S MOTION FOR SUMMARY JUDGMENT',
        [...F.map(f => endP(f.text) + (f.cite ? ` (See ${f.cite}.)` : '')), ...(ex || []).map(e => `Attached as Exhibit ${e.label} is a true and accurate copy of ${lc1(e.desc)}`)]));
      // Appendix index
      if ((ex || []).length) {
        B.push({ t: 'pb' }, ...caption(s, m, 'INDEX TO APPENDIX'), { t: 'p', flush: true, single: true, text: 'The exhibits follow, separated by page markers and consecutively numbered (Superior Court Rule 9A(b)(2)(iv)). Page numbers refer to the "PL-" numbers stamped on each page of the exhibit binder.' });
        ex.forEach(e => B.push({ t: 'p', flush: true, single: true, text: `Exhibit ${e.label}.  ${e.desc}${e.range ? '  (' + e.range + ')' : ''}` }));
      }
      // Notice of filing
      B.push({ t: 'pb' }, ...caption(s, m, 'NOTICE OF FILING OF RULE 9A PACKAGE'), { t: 'p', text: `Pursuant to Superior Court Rule 9A(b)(2)(iii), Plaintiff gives notice that on ${m.filingDate ? longDate(m.filingDate) : 'the date written below'} Plaintiff filed the Rule 9A package on Plaintiff's Motion for Summary Judgment, consisting of the following documents:` });
      ['Plaintiff\'s Motion for Summary Judgment', 'Memorandum of Law in Support of Plaintiff\'s Motion for Summary Judgment', 'Plaintiff\'s Statement of Undisputed Material Facts (with any response served by ' + p.D + ')', 'Affidavit of ' + affiantName(s, m), ...((ex || []).length ? ['Index to Appendix and Appendix (Exhibits ' + ex[0].label + ' through ' + ex[ex.length - 1].label + ')'] : []), p.Dposs + ' Opposition and supporting papers, as served', 'Any Reply'].forEach((d, i) => B.push({ t: 'li', mark: String(i + 1), text: d }));
      B.push(sig(s), ...certService(s, m));
      return B;
    }
  };

  DOCS.opposition = {
    title: 'Opposition to the Defendant\'s Motion (dismiss or summary judgment)', group: 'respond', rule: 'Superior Court Rule 9A(a)(2), (b)(4)–(5)',
    when: 'Serve within 10 days after their motion was served (21 days for summary judgment), plus 3 days if it came by mail or email (Rule 9A(b)(3)). Serve it on them; do not file it with the clerk. They file the whole package.',
    build(s, m, ex) {
      const p = parties(s); const kind = m.oppMotionKind || 'dismiss';
      const kindName = { dismiss: 'Motion to Dismiss', sj: 'Motion for Summary Judgment', moot: 'Motion to Dismiss as Moot', other: clean(m.oppMotionOther) || 'Motion' }[kind];
      const B = [...caption(s, m, `PLAINTIFF'S OPPOSITION TO ${p.Dposs.toUpperCase()} ${kindName.toUpperCase()}`),
        { t: 'p', text: `${intro(s, `opposes ${p.Dposs} ${kindName}${m.oppMotionDate ? ', served on ' + longDate(m.oppMotionDate) : ''}, and requests that it be denied.`)}` },
        { t: 'h', text: 'ARGUMENT' }];
      const args = [];
      if (kind === 'dismiss') {
        args.push(['The Complaint states a claim.', 'On a motion to dismiss under Mass. R. Civ. P. 12(b)(6), the Court accepts the factual allegations of the complaint as true and draws every reasonable inference in the plaintiff\'s favor; the complaint survives if its allegations plausibly suggest an entitlement to relief. Iannacchino v. Ford Motor Co., 451 Mass. 623, 636 (2008). The Complaint alleges a written request, its receipt, the defendant\'s failure to comply with G.L. c. 66, § 10, and the specific relief sought. Nothing more is required.']);
        args.push(['A requester may sue without first appealing to the Supervisor of Records.', 'Section 10A(c) authorizes "the requestor" to file a civil action "whether or not the requestor has appealed" to the Supervisor of Records. G.L. c. 66, § 10A(c). Exhaustion is not required.']);
        args.push(['Venue is proper.', `An action against an agency is brought in Suffolk Superior Court, and an action against a municipality in the Superior Court for the county where the municipality is located. G.L. c. 66, § 10A(c). This action is in ${C.defInfo(s).county} County.`]);
      }
      if (kind === 'moot' || kind === 'dismiss') args.push(['Producing records after suit does not end the case.', 'The statute expressly contemplates relief obtained through "the provision of requested documents after the filing of a complaint," and creates a presumption in favor of fees and costs in that situation. G.L. c. 66, § 10A(d)(2). Claims for costs, for an order waiving fees (§ 10A(d)(3)), and for relief as to records still withheld remain live. ' + (s.missingRecords ? 'Records still outstanding include: ' + endP(s.missingRecords) : '')]);
      if (kind === 'sj') {
        args.push(['There are genuine disputes of material fact, or judgment should enter for Plaintiff instead.', 'The moving party must show there is no genuine issue of material fact. Mass. R. Civ. P. 56(c). Plaintiff\'s response to the defendant\'s statement of facts and Plaintiff\'s affidavit identify the disputed facts with record citations. Where, as here, the defendant bears the burden of proving every withholding is lawful (G.L. c. 66, § 10A(d)(1)(iv)), conclusory affidavits do not suffice.']);
        if ((s.issues || []).some(v => ['inadequate_search', 'no_records_claim', 'incomplete'].includes(v))) args.push(['The adequacy of the search is disputed.', endP(s.existenceEvidence) || 'Plaintiff\'s affidavit identifies records that exist but were not produced or accounted for.']);
      }
      lawArgs(s).slice(0, 3).forEach(a => args.push(a));
      if (clean(m.oppExtra)) args.push(['Additional points.', clean(m.oppExtra)]);
      args.forEach(([h, t], i) => B.push({ t: 'sub', text: `${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][i]}.  ${h}` }, { t: 'p', text: t }));
      B.push({ t: 'h', text: 'CONCLUSION' }, { t: 'p', text: `For these reasons, ${p.Dposs} ${kindName} should be denied.` }, ...hearingReq(m, kind !== 'other'), sig(s), ...certService(s, m));
      if (kind === 'sj') B.push(...affidavit(s, m, 'AFFIDAVIT OF ' + affiantName(s, m).toUpperCase() + ' IN OPPOSITION TO ' + p.Dposs.toUpperCase() + ' MOTION FOR SUMMARY JUDGMENT', [...facts(s, ex).map(f => endP(f.text) + (f.cite ? ` (See ${f.cite}.)` : '')), ...(ex || []).map(e => `Attached as Exhibit ${e.label} is a true and accurate copy of ${lc1(e.desc)}`)]));
      return B;
    }
  };

  DOCS.noopp = {
    title: 'Rule 9A Affidavit of No Opposition and Notice of Filing', group: 'respond', rule: 'Superior Court Rule 9A(b)(2)(ii)–(iii)',
    when: 'If you served a motion and no opposition arrived within 3 business days after their deadline, file your motion papers with this affidavit (unless you withdraw the motion).',
    build(s, m) {
      const mot = clean(m.nooppMotion) || 'Plaintiff\'s Motion';
      return [...caption(s, m, 'AFFIDAVIT OF COMPLIANCE WITH SUPERIOR COURT RULE 9A AND OF NO OPPOSITION'),
        { t: 'p', text: `I, ${signer(s)}, state:` },
        { t: 'np', n: 1, text: `On ${m.nooppServed ? longDate(m.nooppServed) : 'the date stated in the certificate of service'}, I served ${mot} and its supporting papers on all parties in compliance with Superior Court Rule 9A.` },
        { t: 'np', n: 2, text: 'The time permitted for serving an opposition under Rule 9A(b)(4) (or (b)(5) for summary judgment), including any extension under Rule 9A(b)(3) for service by mail or email, has expired, and three more business days have passed.' },
        { t: 'np', n: 3, text: 'I have not received an opposition from any party.' },
        { t: 'sig', lead: 'Signed under the pains and penalties of perjury.', by: '', lines: [signer(s)] },
        { t: 'pb' }, ...caption(s, m, 'NOTICE OF FILING OF RULE 9A PACKAGE'),
        { t: 'p', text: 'Pursuant to Superior Court Rule 9A(b)(2)(iii), Plaintiff gives notice of filing the following documents:' },
        ...[mot, ...(clean(m.nooppDocs) ? clean(m.nooppDocs).split(/\n|;/).map(x => x.trim()).filter(Boolean) : ['Memorandum in support', 'Supporting affidavit and exhibits']), 'Affidavit of Compliance with Superior Court Rule 9A and of No Opposition'].map((d, i) => ({ t: 'li', mark: String(i + 1), text: d })),
        sig(s), ...certService(s, m)];
    }
  };

  DOCS.impound = {
    title: 'Motion to Impound specific material (Trial Court Rule VIII)', group: 'early', rule: 'Trial Court Rule VIII (Uniform Rules on Impoundment Procedure), Rules 2, 4, 7, 8, 9',
    when: 'Before or when you file the material. Ask for the narrowest protection that works. The court, the clerk and the parties keep full access; the public does not.',
    build(s, m) {
      const p = parties(s); const items = (s.minorImpoundItems || []).slice();
      const names = { dob: `${s.isMinor ? 'the minor plaintiff\'s' : 'Plaintiff\'s'} date of birth`, address: `${s.isMinor ? 'the minor plaintiff\'s' : 'Plaintiff\'s'} home address`, school: 'exhibits containing student or school records of the minor', health: 'exhibits containing medical or health information', contact: `${s.isMinor ? 'the minor\'s' : 'Plaintiff\'s'} personal telephone number and email address` };
      let what = items.filter(x => names[x]).map(x => names[x]); if (items.includes('other') && s.minorImpoundItemsOther) what.push(clean(s.minorImpoundItemsOther));
      if (clean(m.impoundWhat)) what = clean(m.impoundWhat).split(/\n|;/).map(x => x.trim()).filter(Boolean);
      if (!what.length) what = ['the exhibits identified in the accompanying affidavit'];
      const dur = clean(m.impoundDuration) || (s.isMinor ? 'until the minor plaintiff reaches eighteen years of age, or further order of the Court' : 'until further order of the Court');
      const good = endP(m.impoundReason) || (s.isMinor ? 'The material concerns a child. Its disclosure to the public would add nothing to the public\'s understanding of this case, which concerns the defendant\'s handling of a public records request, while exposing private information about a minor that the law elsewhere protects (for example, student records under G.L. c. 71, § 34D).' : 'The material is private, is not necessary to the public\'s understanding of the case, and its public disclosure would cause specific harm described in the affidavit.');
      return [...caption(s, m, 'PLAINTIFF\'S MOTION TO IMPOUND'),
        { t: 'p', text: `${intro(s, `moves under Trial Court Rule VIII, the Uniform Rules on Impoundment Procedure, for an order impounding the following material, and only this material: ${list(what)}. In support, Plaintiff states:`)}` },
        { t: 'np', n: 1, text: 'The Court may order impoundment for good cause. A written finding of good cause must consider the nature of the parties and the controversy, the type of information and the privacy interests involved, the extent of community interest, constitutional rights, and the reason for the request. Uniform Rules on Impoundment Procedure, Rule 8.' },
        { t: 'np', n: 2, text: good },
        { t: 'np', n: 3, text: 'The request is narrowly tailored. Plaintiff does not ask to impound the case, the docket, the caption, the Complaint, or any party\'s name. The public will retain access to everything else in the file and to every ruling.' },
        { t: 'np', n: 4, text: 'Impoundment will not limit the Court\'s or the parties\' access. Impounded material remains available to the Court, the clerk, the parties and their counsel. Uniform Rules on Impoundment Procedure, Rule 9.' },
        { t: 'np', n: 5, text: 'Plaintiff will file a redacted public version of any document containing the material, with the unredacted version filed in a sealed envelope marked "IMPOUNDED" as the clerk directs.' },
        { t: 'p', text: `WHEREFORE, Plaintiff requests that the Court find good cause and order that ${list(what)} be impounded ${dur}, and grant such further relief as is just.` },
        ...hearingReq(m), sig(s), ...cert9C(s, m, 'this motion'), ...certService(s, m),
        ...affidavit(s, m, 'AFFIDAVIT IN SUPPORT OF PLAINTIFF\'S MOTION TO IMPOUND', [
          `I make this affidavit in support of Plaintiff's Motion to Impound${s.isMinor ? '. I am ' + (clean(s.nextFriendName) === affiantName(s, m) ? 'the ' + (s.nextFriendRelation === 'parent' ? 'parent' : 'next friend') + ' of the minor plaintiff' : 'the person named below') : ''}`,
          `The material to be impounded is: ${list(what)}`,
          good,
          'Each item is needed in the court file only to identify or prove facts already described in the public papers; none of it is needed for the public to understand the claims or the Court\'s rulings'
        ]),
        ...proposedOrder(s, m, 'ORDER OF IMPOUNDMENT', [`The Court finds good cause under Trial Court Rule VIII, Rule 8, having considered the nature of the parties and the controversy, the type of information and the privacy interests involved, the extent of community interest, constitutional rights, and the reason for the request.`, `The following material is impounded ${dur}: ${list(what)}.`, 'The case caption, docket, and all other filings remain public. Impounded material remains available to the Court, the clerk, the parties and their counsel.'])];
    }
  };

  DOCS.nextfriend = {
    title: 'Motion to Approve Next Friend (minor plaintiff)', group: 'early', rule: 'Mass. R. Civ. P. 17(b)',
    when: 'With the complaint when the plaintiff is a minor. The judge decides who may protect the minor\'s interests and may appoint a guardian ad litem instead.',
    show: s => !!s.isMinor,
    build(s, m) {
      const nf = clean(s.nextFriendName); const rel = { parent: 'parent', guardian: 'court-appointed guardian', relative: 'relative', gal: 'guardian ad litem' }[s.nextFriendRelation] || 'next friend';
      return [...caption(s, m, 'MOTION TO APPROVE NEXT FRIEND'),
        { t: 'p', text: `${nf}, the ${rel} of ${C.minorShort(s)}, a minor, moves under Mass. R. Civ. P. 17(b) for an order approving ${nf} as next friend of the minor for purposes of this action. In support, the movant states:` },
        { t: 'np', n: 1, text: `${C.minorShort(s)} is a minor${s.minorAge ? ', age ' + s.minorAge : ''}, and does not have a duly appointed representative for this action.` },
        { t: 'np', n: 2, text: 'Rule 17(b) provides that a minor who does not have a duly appointed representative "may sue by his next friend or by a guardian ad litem," and that the Court shall appoint a guardian ad litem or make such other order as it deems proper for the protection of a minor not otherwise represented.' },
        { t: 'np', n: 3, text: `${nf} is an adult, has no interest adverse to the minor in this action, and will act in the minor's best interest.${s.parentEmployed && s.parentEmployed !== 'no' ? ' The movant has disclosed in the accompanying affidavit any employment relationship with the defendant and the steps taken under G.L. c. 268A.' : ''}` },
        { t: 'p', text: `WHEREFORE, the movant requests that the Court approve ${nf} as next friend of ${C.minorShort(s)} in this action, or make such other order as the Court deems proper for the protection of the minor.` },
        ...hearingReq(m), sig(s), ...certService(s, m),
        ...affidavit(Object.assign({}, s), Object.assign({}, m, { affiant: nf }), 'AFFIDAVIT OF PROPOSED NEXT FRIEND', [
          `I am the ${rel} of ${C.minorShort(s)}, a minor`, 'I am over eighteen years of age', 'I have no interest in this action that is adverse to the minor\'s interests, and I will act in the minor\'s best interest',
          ...(s.parentEmployed && s.parentEmployed !== 'no' ? [`Employment disclosure: ${s.parentEmployed === 'nextfriend' ? 'I am' : 'a parent of the minor is'} employed by the defendant. ${s.parentApproval === 'approved' || s.parentApproval === 'both' ? 'Written approval from the appointing official has been obtained.' : ''}${s.parentApproval === 'ethics' || s.parentApproval === 'both' ? ' Written advice from the State Ethics Commission has been obtained.' : ''}`] : [])
        ])];
    }
  };

  DOCS.default = {
    title: 'Request for Entry of Default (defendant did not answer)', group: 'respond', rule: 'Mass. R. Civ. P. 55(a), 55(b)(2) and (4); 12(a)',
    when: 'The defendant has 20 days after service to answer or file a Rule 12 motion (Rule 12(a)). If nothing was served by then, ask the clerk to enter a default.',
    build(s, m) {
      const p = parties(s);
      return [...caption(s, m, 'REQUEST FOR ENTRY OF DEFAULT'),
        { t: 'p', text: `${intro(s, `requests that the Clerk enter the default of ${p.D} ${p.defName} under Mass. R. Civ. P. 55(a) for failure to plead or otherwise defend. In support, Plaintiff relies on the affidavit below.`)}` }, sig(s), ...certService(s, m),
        ...affidavit(s, Object.assign({}, m, { affiant: signer(s) }), 'AFFIDAVIT IN SUPPORT OF REQUEST FOR ENTRY OF DEFAULT', [
          `${p.D} ${p.defName} was served with the summons and Complaint on ${m.servedDate ? longDate(m.servedDate) : 'the date shown on the return of service filed with the Court'}, as shown by the return of service on file`,
          'More than twenty days have passed since service. Mass. R. Civ. P. 12(a)',
          `${p.D} has not served an answer, a motion under Rule 12, or any other response to the Complaint`,
          `Military service (Servicemembers Civil Relief Act, 50 U.S.C. §§ 3901 et seq.; Mass. R. Civ. P. 55(b)(4)): ${p.defName} is a governmental body, not a natural person, and therefore is not, and cannot be, in military service`
        ]),
        { t: 'pb' }, ...caption(s, m, 'NOTICE OF HEARING ON APPLICATION FOR DEFAULT JUDGMENT'),
        { t: 'p', text: `Plaintiff applies to the Court for entry of judgment by default under Mass. R. Civ. P. 55(b)(2). The hearing will be held on ${m.defaultHearing ? clean(m.defaultHearing) : 'the date and time the session clerk assigns'} at the ${C.defInfo(s).court ? C.defInfo(s).court.court + ', ' + C.defInfo(s).court.addr : C.defInfo(s).county + ' County Superior Court'}.` },
        { t: 'p', text: `Nature and type of relief requested: declaratory and injunctive relief under G.L. c. 66, § 10A, as set out in the Complaint; costs under G.L. c. 66, § 10A(d)(2)${(s.relief || []).includes('attyfees') ? ' and reasonable attorney fees' : ''}. No damages are sought for Plaintiff. Any assessment under § 10A(d)(4) is payable to the Public Records Assistance Fund.` },
        { t: 'p', text: 'This notice is sent at least fourteen days before the hearing by first-class mail to the defendant\'s last known address, as Rule 55(b)(2) requires.' }, sig(s), ...certService(s, Object.assign({}, m, { serviceMethod: 'mail' }))];
    }
  };

  DOCS.costs = {
    title: 'Motion for Costs (and Fees) with Itemized Affidavit', group: 'after', rule: 'G.L. c. 66, § 10A(d)(2)–(3); Mass. R. Civ. P. 54(d)',
    when: 'After you obtain relief: a court order, a consent decree, or records produced after you filed. File promptly after judgment; keep every receipt.',
    build(s, m) {
      const p = parties(s); const items = (clean(m.costItems) || '').split('\n').map(x => x.trim()).filter(Boolean);
      const parsed = items.map(x => { const mm = x.match(/^(.*?)[\s:,-]*\$?\s*([0-9][0-9,]*(?:\.\d{1,2})?)\s*$/); return mm ? { what: mm[1].trim(), amt: +mm[2].replace(/,/g, '') } : { what: x, amt: 0 }; });
      const total = parsed.reduce((a, b) => a + b.amt, 0); const money = n => '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      const atty = (s.relief || []).includes('attyfees');
      return [...caption(s, m, `PLAINTIFF'S MOTION FOR AN AWARD OF COSTS${atty ? ' AND REASONABLE ATTORNEY FEES' : ''} AND FOR WAIVER OF FEES`),
        { t: 'p', text: `${intro(s, `moves under G.L. c. 66, § 10A(d)(2) and (3) for an award of costs${atty ? ' and reasonable attorney fees' : ''} against ${p.D}, and for an order waiving any fee assessed under G.L. c. 66, § 10(d). In support, Plaintiff states:`)}` },
        { t: 'np', n: 1, text: `Plaintiff obtained relief in this action ${{ order: 'through a judicial order', consent: 'through a consent decree', produced: 'through the provision of the requested documents after the filing of the Complaint' }[m.reliefHow || 'order']}${m.reliefDate ? ' on ' + longDate(m.reliefDate) : ''}.` },
        { t: 'np', n: 2, text: 'In that situation "there shall be a presumption in favor of an award of fees and costs" unless the defendant establishes one of the five exceptions listed in G.L. c. 66, § 10A(d)(2). None applies: the Supervisor of Records did not find that the defendant complied with the law, the defendant did not rely on a published appellate or Attorney General opinion on substantially similar facts, the request was not designed to harass or intimidate, and the request was not made for a commercial purpose unrelated to informing the public about government activity.' },
        { t: 'np', n: 3, text: `Plaintiff reasonably incurred costs of ${money(total)}, itemized in the accompanying affidavit with receipts.` },
        { t: 'np', n: 4, text: 'If the Court awards fees and costs, it "shall order the agency or municipality to waive any fee assessed" under § 10(d). G.L. c. 66, § 10A(d)(3). If the Court declines to award them, the statute requires written findings specifying the reasons. G.L. c. 66, § 10A(d)(2).' },
        { t: 'p', text: `WHEREFORE, Plaintiff requests an award of costs of ${money(total)}${atty ? ', reasonable attorney fees as itemized in counsel\'s affidavit,' : ''} an order waiving any fee assessed under § 10(d), and such further relief as is just.` },
        ...hearingReq(m), sig(s), ...cert9C(s, m, 'this motion'), ...certService(s, m),
        ...affidavit(s, Object.assign({}, m, { affiant: signer(s) }), 'AFFIDAVIT OF COSTS', [
          'I personally paid each of the following costs to prosecute this action. Receipts are attached',
          ...parsed.map(x => `${x.what}: ${money(x.amt)}`),
          `Total costs: ${money(total)}`,
          'Each cost was reasonably and necessarily incurred in this action'])];
    }
  };

  DOCS.continue = {
    title: 'Motion to Continue (assented or contested)', group: 'during', rule: 'Superior Court Rules 4, 9A, 9C, 21 and 33; Mass. R. Civ. P. 6(b)',
    when: 'As soon as you know you cannot attend or need more time. Ask the other side first: an assented (agreed) motion is usually allowed. State the reason and every prior continuance.',
    build(s, m) {
      const p = parties(s); const assented = m.contAssented === 'yes';
      return [...caption(s, m, `PLAINTIFF'S ${assented ? 'ASSENTED-TO ' : ''}MOTION TO CONTINUE`),
        { t: 'p', text: `${intro(s, `moves to continue the ${clean(m.contEvent) || 'hearing'} now scheduled for ${clean(m.contFrom) || 'the date on the Court\'s notice'} to ${clean(m.contTo) || 'a date convenient to the Court'}. In support, Plaintiff states:`)}` },
        { t: 'np', n: 1, text: endP(m.contReason) || 'Plaintiff has an unavoidable conflict on the scheduled date.' },
        { t: 'np', n: 2, text: +m.contPrior ? `There ${+m.contPrior === 1 ? 'has been one prior continuance' : 'have been ' + +m.contPrior + ' prior continuances'} of this event.` : 'There have been no prior continuances of this event.' },
        { t: 'np', n: 3, text: assented ? `${p.D}, through counsel, assent${p.plural ? '' : 's'} to this motion.` : 'The requested continuance is short and will not prejudice any party.' },
        { t: 'p', text: 'WHEREFORE, Plaintiff requests that the Court allow this motion.' },
        sig(s), ...(assented ? [] : cert9C(s, m, 'this motion')), ...certService(s, m)];
    }
  };

  DOCS.reconsider = {
    title: 'Motion for Reconsideration', group: 'after', rule: 'Superior Court Rule 9D',
    when: 'Only for (1) newly discovered evidence that could not have been found with due diligence, (2) a change in the relevant law, or (3) a particular and demonstrable error. Name the ground in the first paragraph. No new arguments and no repeating old ones. Motion and memorandum in ONE document, 10 pages maximum. A motion claiming error must be served under Rule 9A within 21 days after the ruling is entered. The judge decides whether to hold a hearing.',
    build(s, m) {
      const ground = { evidence: 'newly discovered evidence that could not have been discovered through due diligence before the original motion was filed', law: 'a change in the relevant law', error: 'a particular and demonstrable error in the original ruling' }[m.reconGround || 'error'];
      return [...caption(s, m, 'MOTION FOR RECONSIDERATION'),
        { t: 'p', text: `${intro(s, `moves under Superior Court Rule 9D for reconsideration of the Court's ${clean(m.reconRuling) || 'ruling'}${m.reconDate ? ' entered on ' + longDate(m.reconDate) : ''}, based on ${ground}.`)}` },
        { t: 'h', text: 'GROUNDS' }, { t: 'p', text: endP(m.reconWhy) || 'The ruling rests on a particular and demonstrable error described here with record citations.' },
        { t: 'p', text: 'WHEREFORE, Plaintiff requests that the Court reconsider and vacate the ruling and enter an order as set out above.' },
        sig(s), ...cert9C(s, m, 'this motion'), ...certService(s, m)];
    }
  };

  DOCS.amend = {
    title: 'Motion for Leave to Amend the Complaint', group: 'during', rule: 'Mass. R. Civ. P. 15(a)',
    when: 'You may amend once without permission before they serve an answer. After that, leave "shall be freely given when justice so requires." Attach the proposed amended complaint (build it in the Complaint Builder).',
    build(s, m) {
      return [...caption(s, m, 'PLAINTIFF\'S MOTION FOR LEAVE TO AMEND THE COMPLAINT'),
        { t: 'p', text: `${intro(s, 'moves under Mass. R. Civ. P. 15(a) for leave to file the First Amended Complaint attached as Exhibit 1. In support, Plaintiff states:')}` },
        { t: 'np', n: 1, text: endP(m.amendWhy) || 'Since the Complaint was filed, new facts have arisen concerning the defendant\'s response to the request.' },
        { t: 'np', n: 2, text: 'Leave to amend "shall be freely given when justice so requires." Mass. R. Civ. P. 15(a). The amendment is timely, is not futile, and will not unfairly prejudice any party.' },
        { t: 'p', text: 'WHEREFORE, Plaintiff requests leave to file the First Amended Complaint.' },
        ...hearingReq(m), sig(s), ...cert9C(s, m, 'this motion'), ...certService(s, m)];
    }
  };

  DOCS.affservice = {
    title: 'Affidavit of Service by Certified Mail', group: 'early', rule: 'Mass. R. Civ. P. 4(c), 4(d)(3)–(5), 4(f)',
    when: 'After service by certified or registered mail, return receipt requested. File it with the signed green card (or USPS delivery record) attached.',
    build(s, m) {
      const p = parties(s); const di = C.defInfo(s);
      return [...caption(s, m, 'AFFIDAVIT OF SERVICE BY CERTIFIED MAIL'),
        { t: 'p', text: `I, ${signer(s)}, state:` },
        { t: 'np', n: 1, text: `On ${m.mailedDate ? longDate(m.mailedDate) : 'the date shown on the attached mailing receipt'}, I mailed a copy of the summons, the Complaint, the civil action cover sheet and all exhibits by certified mail, return receipt requested, article number ${clean(m.certNo) || 'shown on the attached receipt'}, addressed to: ${clean(m.servedOn) || p.defName + ', ' + clean(s.defAddress)}.` },
        { t: 'np', n: 2, text: `The mail was delivered on ${m.servedDate ? longDate(m.servedDate) : 'the date shown on the attached return receipt'}, as shown by the return receipt${clean(m.signedBy) ? ' signed by ' + clean(m.signedBy) : ''}, a true copy of which is attached.` },
        ...(di.isAgency ? [{ t: 'np', n: 3, text: 'Because the defendant is an agency of the Commonwealth, the Attorney General was also served in the same manner, at One Ashburton Place, Boston, MA 02108, as Mass. R. Civ. P. 4(d)(3) requires. The receipt for that service is also attached.' }] : []),
        { t: 'sig', lead: 'Signed under the pains and penalties of perjury.', by: '', lines: [signer(s)] }];
    }
  };

  DOCS.appeal = {
    title: 'Notice of Appeal', group: 'after', rule: 'Mass. R. App. P. 3 and 4',
    when: 'File it with the Superior Court clerk (not the Appeals Court) within 60 days after the judgment is entered on the docket, because a government body is a party (Rule 4(a)(1)). A timely Rule 59 or 60 motion served within 10 days restarts the clock. Serve every party.',
    build(s, m) {
      const p = parties(s);
      return [...caption(s, m, 'NOTICE OF APPEAL'),
        { t: 'p', text: `Notice is hereby given that Plaintiff ${p.P} appeals to the Appeals Court of the Commonwealth of Massachusetts from the ${clean(m.appealFrom) || 'final judgment'} entered on the docket of this Court on ${m.judgmentDate ? longDate(m.judgmentDate) : 'the date of entry of judgment'}${clean(m.appealScope) ? ', and specifically from ' + clean(m.appealScope) : ''}.` },
        sig(s), ...certService(s, m)];
    }
  };

  DOCS.stipdismiss = {
    title: 'Stipulation of Dismissal (settlement)', group: 'after', rule: 'Mass. R. Civ. P. 41(a)(1)(ii)',
    when: 'Only AFTER the settlement terms are met (records produced, costs paid), or with the court keeping power to enforce the agreement. Both sides sign. Read the Settlement section on the Court Day page first.',
    build(s, m) {
      const p = parties(s); const prej = m.dismissWith === 'without' ? 'without prejudice' : 'with prejudice';
      return [...caption(s, m, 'STIPULATION OF DISMISSAL'),
        { t: 'p', text: `Pursuant to Mass. R. Civ. P. 41(a)(1)(ii), the parties stipulate that this action is dismissed ${prej}${m.dismissCosts === 'paid' ? ', each party to bear its own costs except as provided in the parties\' settlement agreement' : ', with costs as provided in the parties\' settlement agreement'}, and that the Court retains jurisdiction to enforce the settlement agreement dated ${m.settleDate ? longDate(m.settleDate) : 'as signed by the parties'}.` },
        { t: 'sig', lead: 'For Plaintiff,', by: '', lines: C.sigInfo(s).lines },
        { t: 'sig', lead: `For ${p.D},`, by: '', lines: [clean(m.oppName) || 'Counsel for ' + p.D, ...(clean(m.oppFirm) ? [clean(m.oppFirm)] : []), ...(clean(m.oppAddress) ? [clean(m.oppAddress)] : []), ...(clean(m.oppEmail) ? [clean(m.oppEmail)] : [])] }];
    }
  };

  const GROUPS = [['early', '🚀 At filing or early in the case'], ['respond', '🛡️ Responding to what they do'], ['dispositive', '🏁 Winning on the papers'], ['during', '🗓️ Scheduling and changes'], ['after', '🏆 After a ruling or settlement']];

  function build(id, s, m, ex) { const d = DOCS[id]; return d ? d.build(s, m || {}, ex || []) : []; }
  return { DOCS, GROUPS, build, facts, parties, lawArgs };
})();
