/* Turns Complaint Builder answers into a structured complaint (array of blocks) plus derived facts.
   Block types: caption, title, h (section heading), sub (subheading), np (numbered paragraph), p (plain), li (lettered prayer item), sig, verify, exlist, pagebreak. */
window.PRComplaint = (function () {
  'use strict';
  const D = window.PRDATA; const { longDate, parseISO, addBusinessDays, list } = window.PR; const { pick } = window.PRForm;
  const has = (s, k, v) => Array.isArray(s[k]) && s[k].includes(v);
  const clean = t => String(t || '').trim().replace(/\s+\n/g, '\n');
  const endP = t => { t = clean(t); return t && !/[.!?:;]["”’)\]]*$/.test(t) ? t + '.' : t; };
  const fmtMoney = n => '$' + Number(n || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  function defInfo(s) {
    const t = D.DEFENDANT_TYPES.find(d => d.v === s.defType) || D.DEFENDANT_TYPES[D.DEFENDANT_TYPES.length - 1];
    const isAgency = t.venue === 'suffolk';
    const county = isAgency ? 'Suffolk' : (s.defCounty || '');
    return { type: t, isAgency, isMunicipal: t.kind === 'municipality', county, venueUnclear: t.venue === 'ask', court: D.COUNTIES[county] || null };
  }

  /* Statutory fee maximum for the sidebar calculator and the fee allegations. */
  function feeMax(s) {
    const hours = +s.feeHours || 0, redact = Math.min(+s.feeRedactHours || 0, hours), rate = +s.feeRate || 0, pages = +s.feePages || 0, pageRate = +s.feePageRate || 0;
    const free = s.feePop === 'agency' ? 4 : s.feePop === 'over' ? 2 : 0;
    const capRate = Math.min(rate || 25, 25);
    const chargeable = Math.max(0, hours - redact - free);
    const labor = chargeable * capRate;
    const copies = pages * Math.min(pageRate || 0.05, 0.05);
    const lateBar = has(s, 'feeProblems', 'late') || s.responseStatus === 'none' || s.responseStatus === 'late_response';
    const max = lateBar ? 0 : labor + copies;
    return { hours, redact, rate, free, chargeable, capRate, labor, copies, max, lateBar, demanded: +s.feeAmount || 0 };
  }

  function deadlines(s) {
    const di = defInfo(s); const out = [];
    (s.requests || []).forEach((r, i) => {
      const rec = parseISO(r.receivedDate); if (!rec) return;
      const suffolk = di.county === 'Suffolk';
      const resp = addBusinessDays(rec, 10, suffolk);
      const cap = addBusinessDays(rec, di.isAgency ? 15 : 25, suffolk);
      out.push({ i, rec, resp, cap });
    });
    return out;
  }

  function build(s) {
    const B = []; let n = 0;
    const add = (t, text, extra) => B.push(Object.assign({ t, text: text == null ? '' : String(text) }, extra || {}));
    const np = text => { const tx = endP(text); if (tx) add('np', tx, { n: ++n }); };
    const di = defInfo(s);
    const reqs = (s.requests || []).filter(r => r && (r.text || r.subject || r.receivedDate));
    const one = reqs.length <= 1;
    const isMinor = !!s.isMinor;
    const pName = clean(s.plaintiffName);
    const minorCaption = isMinor ? captionName(s) : '';
    const mName = minorShort(s);
    const plaintiffCaption = isMinor ? minorCaption : pName;
    const P = 'Plaintiff'; const Dn = 'Defendant';
    const defName = clean(s.defName);
    const deptParty = s.defDeptAsParty && clean(s.defDept);
    const defs = deptParty ? [defName, `${defName} ${clean(s.defDept)}`] : [defName];
    const defsLabel = deptParty ? 'Defendants' : 'Defendant';
    const asOf = longDate(s.asOfDate);
    const issues = s.issues || [];
    const dls = deadlines(s);

    /* Caption */
    add('caption', '', { county: di.county, plaintiff: plaintiffCaption, defendants: defs, plural: deptParty });
    add('title', (s.verify ? 'VERIFIED ' : '') + 'COMPLAINT FOR ENFORCEMENT OF THE MASSACHUSETTS PUBLIC RECORDS LAW AND FOR DECLARATORY AND INJUNCTIVE RELIEF');
    add('p', '(G.L. c. 66, §§ 10 and 10A; G.L. c. 231A)', { center: true });

    /* Introduction */
    add('h', 'INTRODUCTION');
    const subjects = reqs.map(r => clean(r.subject)).filter(Boolean);
    np(`${P} brings this action under G.L. c. 66, § 10A(c), to enforce the Massachusetts Public Records Law, G.L. c. 66, § 10, and G.L. c. 4, § 7, clause Twenty-sixth, against ${list(defs)}, which ${deptParty ? 'have' : 'has'} failed to provide public records that ${P} requested${subjects.length ? ' concerning ' + list(subjects) : ''}`);
    const issueLabels = issues.filter(v => v !== 'other').map(v => (D.ISSUES.find(i => i.v === v) || {}).label).filter(Boolean).map(x => x.charAt(0).toLowerCase() + x.slice(1));
    if (has(s, 'issues', 'other') && s.issuesOther) issueLabels.push(clean(s.issuesOther));
    if (issueLabels.length) np(`As set out below, ${defs.length > 1 ? defsLabel + "' conduct" : Dn + "'s conduct"} includes the following: ${list(issueLabels)}`);
    np(`The Public Records Law creates "a presumption … that each record sought is public," and places the burden on the agency or municipality "to prove, by a preponderance of the evidence, that such record or portion of the record may be withheld in accordance with state or federal law." G.L. c. 66, § 10A(d)(1)(iv). ${P} asks the Court to declare ${P}'s rights, order compliance, and grant the further relief requested below`);

    /* Parties */
    add('h', 'PARTIES');
    if (isMinor) {
      np(`${P} ${mName} is a minor${s.minorAge ? ' who is ' + s.minorAge + ' years old' : ''}${s.minorCaptionMode === 'order' ? ` and is identified in this Complaint as permitted by order of this Court${s.minorOrderDate ? ' entered ' + longDate(s.minorOrderDate) : ''}` : ''}`);
      const rel = pick(s, 'nextFriendRelation', [['parent', 'parent'], ['guardian', 'court-appointed guardian'], ['relative', 'relative'], ['gal', 'guardian ad litem']]);
      np(`${clean(s.nextFriendName)}${rel ? ', the ' + rel.toLowerCase() + ' of ' + mName + ',' : ''} brings this action as next friend of the minor pursuant to Mass. R. Civ. P. 17(b), and resides at ${clean(s.plaintiffAddress)}`);
      if (s.minorWhoRequested === 'minor') np(`${mName} submitted the public records request${one ? '' : 's'} at issue and is a "requestor" entitled to bring this action under G.L. c. 66, § 10A(c)`);
      else if (s.minorWhoRequested === 'both') np(`${mName} and ${clean(s.nextFriendName)} jointly submitted the public records request${one ? '' : 's'} at issue`);
    } else {
      const kind = s.plaintiffKind;
      if (['news', 'nonprofit', 'business', 'other'].includes(kind) && s.plaintiffOrgRole) np(`${P} ${pName} is ${endP(s.plaintiffOrgRole).replace(/\.$/, '')}, with a mailing address of ${clean(s.plaintiffAddress)}`);
      else np(`${P} ${pName} is ${kind === 'news' ? 'a journalist' : 'an individual'} with a mailing address of ${clean(s.plaintiffAddress)}`);
      np(`${P} submitted the public records request${one ? '' : 's'} at issue and is a "requestor" entitled to bring this action under G.L. c. 66, § 10A(c)`);
    }
    const kindPhrase = di.isAgency ? 'an "agency" of the Commonwealth within the meaning of G.L. c. 4, § 7, clause Twenty-sixth, and G.L. c. 66, § 10' : di.isMunicipal ? `a "municipality" within the meaning of G.L. c. 66, § 10 and 950 CMR 32.02${di.county ? ', located in ' + di.county + ' County' : ''}` : 'a governmental entity subject to the Public Records Law';
    np(`${Dn} ${defName} is ${kindPhrase}, with an address of ${clean(s.defAddress)}. ${Dn} has possession, custody or control of the public records ${P} requested`);
    if (deptParty) np(`${Dn} ${defName} ${clean(s.defDept)} is a department of ${defName} that maintains the requested records`);
    else if (s.defDept) np(`The requested records are maintained by ${defName}'s ${clean(s.defDept)}`);
    if (s.raoName) np(`${defName}'s designated Records Access Officer under G.L. c. 66, § 6A is ${clean(s.raoName)}`);

    /* Jurisdiction and venue */
    add('h', 'JURISDICTION AND VENUE');
    np(`This Court has jurisdiction under G.L. c. 66, § 10A(c), which provides that "a requestor may initiate a civil action to enforce the requirements of this chapter" "[n]otwithstanding the procedure" before the Supervisor of Records, and under G.L. c. 231A, § 1`);
    if (di.isAgency) np(`Venue is proper in Suffolk County because G.L. c. 66, § 10A(c), requires that "[a]ny action under this subsection shall be filed in Suffolk superior court with respect to agencies"`);
    else if (di.county) np(`Venue is proper in ${di.county} County because G.L. c. 66, § 10A(c), requires that actions "with respect to municipalities" be filed "in the superior court in the county in which the municipality is located," and ${defName} is located in ${di.county} County`);
    np(`Under G.L. c. 66, § 10A(c) and (d)(1), this Court "shall have available all remedies at law or in equity," has jurisdiction "to enjoin agency or municipal action," "shall determine the propriety of any agency or municipal action de novo," and "may inspect the contents of any defendant agency or municipality record in camera"`);

    /* Legal framework */
    add('h', 'THE PUBLIC RECORDS LAW');
    np(`"Public records" include "all books, papers, maps, photographs, recorded tapes, financial statements, statistical tabulations, or other documentary materials or data, regardless of physical form or characteristics, made or received by any officer or employee" of any Massachusetts agency or municipality, unless a specific statutory exemption applies. G.L. c. 4, § 7, clause Twenty-sixth. The exemptions are "strictly and narrowly construed." Attorney General v. Assistant Commissioner of the Real Property Department of Boston, 380 Mass. 623, 625 (1980)`);
    np(`A records access officer "shall at reasonable times and without unreasonable delay permit inspection or furnish a copy of any public record … or any segregable portion of a public record, not later than 10 business days following the receipt of the request." G.L. c. 66, § 10(a)`);
    np(`If the agency or municipality does not intend to produce a requested record, or cannot do so within 10 business days, it "shall inform the requestor in writing not later than 10 business days after the initial receipt of the request," and the written response must, among other things, "identify any records, categories of records or portions of records that the agency or municipality intends to withhold, and provide the specific reasons for such withholding, including the specific exemption or exemptions upon which the withholding is based," "identify a reasonable timeframe" for production that does not exceed 15 business days for an agency or 25 business days for a municipality following receipt (unless the requestor voluntarily agrees otherwise), and "include an itemized, good faith estimate of any fees." G.L. c. 66, § 10(b)(iv), (vi), (viii)`);
    if (issues.some(v => ['improper_withholding', 'improper_redaction', 'no_exemption_explained'].includes(v)))
      np(`The custodian bears the burden of establishing that an exemption applies, and must produce any non-exempt, segregable portion of a record. G.L. c. 66, §§ 10(a), 10A(d)(1)(iv); District Attorney for the Norfolk Dist. v. Flatley, 419 Mass. 507, 511 (1995); Reinstein v. Police Commissioner of Boston, 378 Mass. 281, 289–290 (1979) (exemptions are not blanket in nature)`);
    if (issues.some(v => ['fees', 'fee_waiver'].includes(v)))
      np(`Fees are limited by G.L. c. 66, § 10(d): standard black-and-white copies may not exceed 5 cents per page; hourly labor may not exceed $25 per hour; no fee may be assessed for the first 4 hours (agencies) or, for municipalities over 20,000 people, the first 2 hours; and no fee may be assessed for segregating or redacting unless required by law or approved by the Supervisor of Records. Further, "[a] records access officer shall not charge a fee for a public record unless the records access officer responded to the requestor within 10 business days under subsection (b)." G.L. c. 66, § 10(e)`);

    /* Facts: requests */
    add('h', 'FACTS');
    add('sub', one ? 'A. Plaintiff\'s Public Records Request' : 'A. Plaintiff\'s Public Records Requests');
    reqs.forEach((r, i) => {
      const label = one ? 'the Request' : `Request ${i + 1}`;
      const how = pick(r, 'method', D.DELIVERY);
      np(`On ${longDate(r.sentDate) || 'the date shown in the attached exhibit'}, ${isMinor && s.minorWhoRequested === 'minor' ? mName : P} submitted a written public records request under G.L. c. 66, § 10${r.sentTo ? ' to ' + clean(r.sentTo) : ''}${how ? ' by ' + how.charAt(0).toLowerCase() + how.slice(1) : ''}${r.tracking ? ' (reference no. ' + clean(r.tracking) + ')' : ''} (${one ? 'the "Request"' : '"Request ' + (i + 1) + '"'})`);
      np(`${label.charAt(0).toUpperCase() + label.slice(1)} concerned ${clean(r.subject)}${r.dateRange ? ' for the period ' + clean(r.dateRange) : ''}. It sought the following records: "${clean(r.text)}"`);
      if (r.receivedDate) {
        const proof = pick(r, 'receiptProof', [['ack', "Defendant's own acknowledgment"], ['portal', 'the records portal confirmation'], ['sent', "Plaintiff's sent message to the posted records address"], ['certified', 'certified mail tracking'], ['hand', 'a date-stamped copy'], ['muckrock', 'the MuckRock delivery record']]);
        np(`${Dn} received ${label} on ${longDate(r.receivedDate)}${proof ? ', as shown by ' + proof.charAt(0).toLowerCase() + proof.slice(1) : ''}`);
        const d = dls.find(x => x.i === (s.requests || []).indexOf(r));
        if (d) np(`Ten business days after receipt was ${longDate(d.resp)}. The latest production date a compliant written response could have set without ${P}'s agreement was ${longDate(d.cap)} (${di.isAgency ? '15' : '25'} business days after receipt)`);
      }
      if (r.feeWaiver) np(`${label.charAt(0).toUpperCase() + label.slice(1)} asked that any fees be waived under G.L. c. 66, § 10(d)(v)`);
      if (r.formatAsked) np(`${label.charAt(0).toUpperCase() + label.slice(1)} asked that the records be provided in the following format: ${clean(r.formatAsked)}`);
    });
    np(`${one ? 'The Request' : 'Each Request'} reasonably described the public records sought, as G.L. c. 66, § 10(a)(i) requires, by identifying the subject matter${reqs.some(r => r.dateRange) ? ', the time period' : ''} and the categories of records requested`);

    /* Facts: response */
    add('sub', 'B. Defendant\'s Response');
    const rs = s.responseStatus;
    if (rs === 'none') np(`${Dn} did not provide any written response to ${one ? 'the Request' : 'the Requests'} within 10 business days of receipt, and as of ${asOf} has not provided the written response required by G.L. c. 66, § 10(b)`);
    else if (rs) {
      const rsLabel = pick(s, 'responseStatus', D.RESPONSE_STATUS);
      np(`On ${longDate(s.responseDate) || 'the date shown in the attached exhibit'}, ${Dn} responded. The response consisted of: ${rsLabel.charAt(0).toLowerCase() + rsLabel.slice(1)}`);
      if (s.responseSummary) np(`${Dn}'s response stated, in relevant part: "${clean(s.responseSummary)}"`);
      const d0 = dls[0]; const rd = parseISO(s.responseDate);
      if (d0 && rd && rd > d0.resp) np(`${Dn}'s response was sent after the 10-business-day deadline of ${longDate(d0.resp)}`);
      if (rs === 'auto_ack') np(`An automated acknowledgment is not a written response that contains the information required by G.L. c. 66, § 10(b)(i)–(ix)`);
    }
    if (+s.followUps > 0) np(`${P} followed up in writing ${s.followUps} time${+s.followUps === 1 ? '' : 's'}${s.lastContactDate ? ', most recently on ' + longDate(s.lastContactDate) : ''}`);
    (s.timeline || []).filter(e => e && (e.what || e.date)).forEach(e => {
      const who = e.who === 'me' ? P : e.who === 'them' ? Dn : e.who === 'spr' ? 'The Supervisor of Records' : '';
      const what = clean(e.what);
      np(`${e.date ? 'On ' + longDate(e.date) + ', ' : ''}${who && !what.toLowerCase().startsWith(who.toLowerCase()) ? who + ': ' : ''}${what}${e.exhibit ? ' (' + clean(e.exhibit) + ')' : ''}`);
    });

    /* Facts by issue */
    let letter = 'C'.charCodeAt(0);
    const sec = title => add('sub', String.fromCharCode(letter++) + '. ' + title);

    if (has(s, 'issues', 'no_response') && rs !== 'none') {
      sec('Failure to Respond Within Ten Business Days');
      np(`${Dn} did not provide a written response complying with G.L. c. 66, § 10(b) within 10 business days after receiving ${one ? 'the Request' : 'the Requests'}`);
    }
    if (has(s, 'issues', 'deficient_response')) {
      sec('Deficient Written Response');
      const map = { i: 'confirm receipt of the request', ii: 'identify records not within its possession, custody or control', iii: 'identify who may hold such records', iv: 'identify withheld records and the specific exemptions and reasons', v: 'provide a detailed statement of why additional time was needed', vi: 'identify a lawful production timeframe', vii: 'offer to assist in modifying the scope of the request', viii: 'include an itemized, good faith fee estimate', ix: 'inform Plaintiff of the right to appeal to the Supervisor of Records and to seek judicial review' };
      const miss = (s.deficientWhich || []).map(k => map[k] + ' (§ 10(b)(' + k + '))');
      np(`${Dn}'s written response failed to ${miss.length ? list(miss) : 'include the information required by G.L. c. 66, § 10(b)'}`);
    }
    if (issues.some(v => ['improper_withholding', 'improper_redaction', 'no_exemption_explained'].includes(v))) {
      sec('Unlawful Withholding and Redaction');
      const ex = (s.exemptionsCited || []).filter(v => v !== 'other').map(v => D.EXEMPTIONS.find(e => e.v === v)).filter(Boolean);
      if (s.withheldWhat) np(`${Dn} withheld or redacted the following: ${clean(s.withheldWhat)}`);
      if (ex.some(e => e.v === 'none_cited')) np(`${Dn} did not identify any exemption as the basis for withholding, contrary to G.L. c. 66, § 10(b)(iv)`);
      const real = ex.filter(e => !['none_cited', 'unclear'].includes(e.v));
      if (real.length) np(`${Dn} invoked ${list(real.map(e => e.short))}${s.exemptionsCitedOther ? ', and also ' + clean(s.exemptionsCitedOther) : ''}`);
      else if (s.exemptionsCitedOther) np(`${Dn} invoked the following: ${clean(s.exemptionsCitedOther)}`);
      if (ex.some(e => e.v === 'unclear')) np(`${Dn} referred generally to records being exempt or private without identifying the specific statutory exemption relied upon`);
      if (has(s, 'issues', 'no_exemption_explained')) np(`${Dn} did not explain why any claimed exemption applies to the specific records or portions withheld. To meet its burden, a custodian "must not only cite an exemption, but must also state why the exemption applies to the withheld or redacted portion of the responsive record" (Supervisor of Records determination SPR25/2439 (Sept. 2, 2025), applying G.L. c. 66, § 10(b)(iv))`);
      if (s.whyWrong) np(`The claimed exemption${real.length > 1 ? 's do' : ' does'} not justify the withholding because ${clean(s.whyWrong).replace(/^because\s+/i, '')}`);
      if (s.segregable) np(`${Dn} withheld entire records rather than redacting only any portions it contends are exempt, although the non-exempt portions are reasonably segregable and must be produced. G.L. c. 66, § 10(a)`);
      if (s.misconductRecord) np(`The withheld records relate to a law enforcement misconduct investigation, and Exemption (c) by its terms "shall not apply to records related to a law enforcement misconduct investigation." G.L. c. 4, § 7, clause Twenty-sixth (c)`);
    }
    if (issues.some(v => ['incomplete', 'never_completed', 'missed_deadline', 'no_records_claim'].includes(v))) {
      sec('Incomplete and Untimely Production');
      if (s.promisedDate) np(`${Dn} stated that it would produce records by ${longDate(s.promisedDate)}`);
      if (s.agreedLater && s.agreedDate) np(`${P} voluntarily agreed to extend production to ${longDate(s.agreedDate)}, as permitted by G.L. c. 66, § 10(b)(vi). ${Dn} did not complete production by that date`);
      if (s.extensionGranted === 'no') np(`On information and belief, ${Dn} did not obtain an extension of time from the Supervisor of Records under G.L. c. 66, § 10(c)`);
      if (s.extensionGranted === 'denied') np(`${Dn} petitioned the Supervisor of Records for an extension of time under G.L. c. 66, § 10(c), and the petition was denied`);
      const ps = s.productionStatus;
      if (ps === 'none') np(`As of ${asOf}, ${Dn} has produced no responsive records`);
      if (ps === 'partial') np(`As of ${asOf}, ${Dn} has produced only some of the responsive records`);
      if (ps === 'claims_complete') np(`${Dn} has asserted that its production is complete, but responsive records remain outstanding`);
      if (s.missingRecords) np(`The following responsive records remain outstanding: ${clean(s.missingRecords)}`);
      if (has(s, 'issues', 'no_records_claim')) np(`${Dn} asserted that no responsive records exist${s.searchExplanation ? ', stating: "' + clean(s.searchExplanation) + '"' : ''}`);
      if (s.existenceEvidence) np(`Responsive records exist or existed, as shown by the following: ${clean(s.existenceEvidence)}`);
    }
    if (issues.some(v => ['inadequate_search', 'private_accounts'].includes(v))) {
      sec('Inadequate Search, Including Accounts Used for Official Business');
      if (s.searchSources) np(`Responsive records are reasonably likely to be found in the following locations, custodians or systems: ${clean(s.searchSources)}`);
      if (s.searchTerms) np(`${P} identified, or now identifies, the following search terms to facilitate the search: ${clean(s.searchTerms)}`);
      if (s.searchExplanation && !has(s, 'issues', 'no_records_claim')) np(`${Dn} described its search as follows: "${clean(s.searchExplanation)}"`);
      if (!s.searchExplanation) np(`${Dn} has not described which custodians, accounts, systems or search terms it searched`);
      if (has(s, 'issues', 'private_accounts')) {
        np(`Records "made or received" by public officers or employees in their official capacity are public records "regardless of physical form or characteristics," including messages on personal devices or accounts used to conduct official business. G.L. c. 4, § 7, clause Twenty-sixth. The Supervisor of Records has determined that text messages concerning official business sent or received by agency employees, including on personal cell phones, are public records, as described in Friedman v. Division of Administrative Law Appeals, 103 Mass. App. Ct. 806 (2024)`);
        if (s.privateWho) np(`On information and belief, the following individuals used personal accounts or devices to conduct the business at issue: ${clean(s.privateWho)}`);
        np(`${Dn} has not searched, or has refused to search, those accounts and devices`);
      }
    }
    if (has(s, 'issues', 'deleted')) {
      sec('Destruction or Loss of Responsive Records');
      if (s.deletionEvidence) np(`On information and belief, responsive records were deleted, destroyed or allowed to be destroyed, as shown by the following: ${clean(s.deletionEvidence)}`);
      if (s.preservationDate) np(`On ${longDate(s.preservationDate)}, ${P} asked ${Dn} in writing to preserve all responsive records`);
      np(`Public records may be destroyed only in accordance with G.L. c. 66, § 8 and the applicable records retention schedules. ${Dn} has not explained the disposition of the missing records`);
    }
    if (issues.some(v => ['fees', 'fee_waiver'].includes(v))) {
      sec('Unlawful Fees');
      const f = feeMax(s);
      if (f.demanded) np(`${Dn} demanded a fee of ${fmtMoney(f.demanded)} as a condition of producing the records`);
      if (f.hours) np(`${Dn}'s fee was based on ${f.hours} hours of employee time${f.rate ? ' at ' + fmtMoney(f.rate) + ' per hour' : ''}${f.redact ? ', including ' + f.redact + ' hours of segregation or redaction' : ''}`);
      const fp = s.feeProblems || [];
      const lines = [];
      if (fp.includes('late')) lines.push(`${Dn} did not provide a written response under § 10(b) within 10 business days, and therefore may not charge any fee. G.L. c. 66, § 10(e)`);
      if (fp.includes('free_hours')) lines.push(`${Dn} charged for hours that § 10(d) makes free: the first ${s.feePop === 'agency' ? '4 hours (agencies)' : '2 hours (municipalities with a population over 20,000)'}`);
      if (fp.includes('rate')) lines.push(`${Dn} charged an hourly rate above the $25 statutory cap or above the rate of the lowest-paid employee with the necessary skill, without Supervisor of Records approval. G.L. c. 66, § 10(d)(ii)–(iv)`);
      if (fp.includes('redaction')) lines.push(`${Dn} charged for time spent segregating or redacting records without a legal requirement or Supervisor of Records approval. G.L. c. 66, § 10(d)(ii)(C), (iii)(C)`);
      if (fp.includes('itemized')) lines.push(`${Dn} did not provide "an itemized, good faith estimate of any fees." G.L. c. 66, § 10(b)(viii)`);
      if (fp.includes('copies')) lines.push(`${Dn} charged more than 5 cents per page for standard black-and-white copies. G.L. c. 66, § 10(d)(i)`);
      if (fp.includes('electronic')) lines.push(`${Dn} charged printing or copying costs for records that exist in electronic form and could have been provided electronically. G.L. c. 66, § 6A(d)`);
      if (fp.includes('waiver')) lines.push(`${Dn} did not properly consider ${P}'s request for a fee waiver or reduction under G.L. c. 66, § 10(d)(v)${s.feeWaiverResult ? ' (' + pick(s, 'feeWaiverResult', [['ignored', 'the request was ignored'], ['denied_no_reason', 'it was denied without reasons'], ['denied_reason', 'it was denied for reasons Plaintiff disputes'], ['partial', 'it was only partly granted']]) + ')' : ''}`);
      if (fp.includes('deterrent')) lines.push(`The fee is so far above the amount permitted by statute that it operates to deter or prevent access to public records`);
      if (fp.includes('other') && s.feeProblemsOther) lines.push(clean(s.feeProblemsOther));
      lines.forEach(np);
      if (f.demanded && f.max < f.demanded && (f.hours || f.lateBar)) np(`Applying the limits in G.L. c. 66, § 10(d)–(e) to ${Dn}'s own figures, the maximum lawful fee is ${fmtMoney(f.max)}, not ${fmtMoney(f.demanded)}`);
      if (s.feeBasis) np(clean(s.feeBasis));
    }
    if (has(s, 'issues', 'format')) { sec('Refusal to Provide Records in the Requested Electronic Format'); np(`${s.formatDetails ? clean(s.formatDetails) + '. ' : ''}Records must be provided electronically unless unavailable in electronic form, in the requested format to the extent feasible, and otherwise in a searchable, machine-readable format. G.L. c. 66, § 6A(d)`); }
    if (has(s, 'issues', 'purpose_identity')) { sec('Improper Conditions on Access'); np(`${s.purposeDetails ? clean(s.purposeDetails) + '. ' : ''}A records access officer "may not require the requester to specify the purpose for a request," except to determine whether the request is for a commercial purpose or whether to grant a fee waiver. G.L. c. 66, § 10(d)(viii)`); }
    if (has(s, 'issues', 'referred_elsewhere')) { sec('Improper Referral to Another Custodian'); np(`${s.referredDetails ? clean(s.referredDetails) + '. ' : ''}A custodian may direct a requester elsewhere only for records not within its own possession, custody or control. G.L. c. 66, § 10(b)(ii)–(iii)`); }
    if (has(s, 'issues', 'retaliation') && s.retaliationDetails) { sec('Related Conduct'); np(clean(s.retaliationDetails)); }
    if (has(s, 'issues', 'other') && s.otherDetails) { sec('Other Violations'); np(clean(s.otherDetails)); }

    /* SPR history */
    const sprs = (s.sprAppeals || []).filter(a => a && (a.number || a.filed || a.ordered));
    sec('Proceedings Before the Supervisor of Records');
    if (s.sprStatus && s.sprStatus !== 'none') {
      sprs.forEach(a => {
        np(`On ${longDate(a.filed) || 'the date shown in the attached exhibit'}, ${P} petitioned the Supervisor of Records under G.L. c. 66, § 10A(a)${a.number ? ' (' + clean(a.number) + ')' : ''}`);
        if (a.decided || a.ordered) np(`On ${longDate(a.decided) || 'the date shown in the attached exhibit'}, the Supervisor issued a determination${a.ordered ? ' stating: "' + clean(a.ordered) + '"' : ''}`);
        if (a.deadline) np(`The determination required compliance by ${longDate(a.deadline)}`);
        const c = a.compliance;
        if (c === 'none') np(`${Dn} did not comply with the Supervisor's determination`);
        if (c === 'partial') np(`${Dn} only partly complied with the Supervisor's determination`);
        if (c === 'late') np(`${Dn} complied, if at all, only after the deadline in the Supervisor's determination`);
        if (a.after) np(clean(a.after));
      });
      if (s.sprStatus === 'pending') np(`An appeal to the Supervisor of Records remains pending. ${P} brings this action under G.L. c. 66, § 10A(c), which permits a civil action notwithstanding the procedures in § 10A(a)–(b)`);
      if (s.sprStatus === 'against' || s.sprStatus === 'no_decision') np(`This action is brought against ${Dn} under G.L. c. 66, § 10A(c), and does not seek certiorari review of any action or inaction of the Supervisor of Records`);
    } else {
      np(`${P} did not petition the Supervisor of Records. No such petition is required: G.L. c. 66, § 10A(c) authorizes this action "[n]otwithstanding the procedure in subsections (a) or (b)"`);
    }

    /* Good faith (punitive) */
    if (has(s, 'relief', 'punitive')) {
      sec('Facts Bearing on Defendant\'s Lack of Good Faith');
      const pa = s.punitiveArgs || [];
      const m = {
        ignored_spr: `${Dn} failed to comply with a determination of the Supervisor of Records ordering it to act on ${P}'s request`,
        never_responded: `${Dn} never responded to ${P}'s request despite ${+s.followUps > 0 ? s.followUps + ' written follow-up' + (+s.followUps === 1 ? '' : 's') : 'written follow-up'}`,
        own_deadlines: `${Dn} repeatedly set its own production dates and then failed to meet them`,
        boilerplate: `${Dn} continued to cite exemptions without explaining their application after being informed that the law requires specific reasons`,
        barred_fee: `${Dn} demanded a fee that G.L. c. 66, § 10(e) prohibits`,
        deterrent_fee: `${Dn} demanded a fee far in excess of the statutory maximum`,
        false_none: `${Dn} represented that no responsive records existed when responsive records did exist`,
        destroyed: `${Dn} deleted, or allowed the deletion of, responsive records after receiving ${P}'s request`,
        inconsistent: `${Dn} gave inconsistent explanations for its failure to produce the records`,
        pattern: `The Supervisor of Records has previously found that ${Dn} failed to comply with the Public Records Law in similar respects`,
        singled_out: `${Dn} treated ${P}'s request differently from other requests, although every requester must be treated alike and need not state a reason for a request`,
        after_appeal: `${Dn} produced records, if at all, only after ${P} appealed to the Supervisor of Records or warned of litigation`
      };
      pa.filter(k => m[k]).forEach(k => np(m[k]));
      if (pa.includes('other') && s.punitiveArgsOther) np(clean(s.punitiveArgsOther));
      if (s.punitiveDetails) np(clean(s.punitiveDetails));
    }

    /* Counts */
    add('h', 'COUNT I — VIOLATION OF THE PUBLIC RECORDS LAW (G.L. c. 66, §§ 10 and 10A)');
    np(`${P} repeats and incorporates the allegations of all preceding paragraphs`);
    np(`The records ${P} requested are "public records" within the meaning of G.L. c. 4, § 7, clause Twenty-sixth, and are presumed public. G.L. c. 66, § 10A(d)(1)(iv)`);
    const viol = [];
    if (has(s, 'issues', 'no_response') || rs === 'none') viol.push('failing to provide a timely written response under § 10(b)');
    if (has(s, 'issues', 'deficient_response')) viol.push('providing a written response that omitted information required by § 10(b)');
    if (issues.some(v => ['improper_withholding', 'improper_redaction', 'no_exemption_explained'].includes(v))) viol.push('withholding and redacting public records without carrying its burden to establish a specific exemption and without producing segregable non-exempt portions');
    if (issues.some(v => ['incomplete', 'never_completed', 'missed_deadline', 'no_records_claim'].includes(v))) viol.push('failing to produce responsive public records within the time required by § 10(a)–(b)');
    if (issues.some(v => ['inadequate_search', 'private_accounts'].includes(v))) viol.push('failing to conduct an adequate search for records within its possession, custody or control');
    if (has(s, 'issues', 'deleted')) viol.push('failing to account for responsive records that were destroyed or lost');
    if (issues.some(v => ['fees', 'fee_waiver'].includes(v))) viol.push('assessing fees not permitted by § 10(d)–(e)');
    if (has(s, 'issues', 'format')) viol.push('failing to provide records in the electronic format required by § 6A(d)');
    if (has(s, 'issues', 'purpose_identity')) viol.push('conditioning access on a statement of purpose contrary to § 10(d)(viii)');
    if (has(s, 'issues', 'spr_noncompliance')) viol.push('failing to comply with the determination of the Supervisor of Records');
    np(`${Dn} violated G.L. c. 66, § 10${viol.length ? ' by ' + list(viol) : ''}`);
    np(`${P} has been, and continues to be, denied timely access to public records to which ${P} is entitled, and has no adequate remedy other than this action`);

    add('h', 'COUNT II — DECLARATORY JUDGMENT (G.L. c. 231A)');
    np(`${P} repeats and incorporates the allegations of all preceding paragraphs`);
    np(`An actual controversy exists between ${P} and ${Dn} concerning ${P}'s right of access to the requested records and ${Dn}'s obligations under the Public Records Law`);
    np(`${P} is entitled to a declaration that the requested records are public records, that ${Dn} must produce them except for any portion ${Dn} proves is exempt, and that ${Dn} violated G.L. c. 66, § 10`);

    /* Prayer */
    add('h', 'PRAYER FOR RELIEF');
    add('p', `WHEREFORE, ${P} respectfully requests that the Court:`);
    const pr = [];
    const rel = s.relief || [];
    if (rel.includes('declare')) pr.push(`Declare that the records ${P} requested are public records within the meaning of G.L. c. 4, § 7, clause Twenty-sixth, and that ${Dn} violated G.L. c. 66, § 10;`);
    if (rel.includes('produce')) pr.push(`Order ${Dn} to produce all responsive, non-exempt public records${s.produceDays === 'court' || !s.produceDays ? ' by a date set by the Court' : s.produceDays === '10' ? ' within 10 business days of the Court\'s order' : ' within ' + s.produceDays + ' days of the Court\'s order'}, without charge to the extent required by G.L. c. 66, §§ 10(e) and 10A(d)(3);`);
    if (rel.includes('search')) pr.push(`Order ${Dn} to conduct an adequate search of all locations reasonably likely to contain responsive records${has(s, 'issues', 'private_accounts') ? ', including personal accounts and devices used to conduct official business,' : ''} and to file an affidavit describing the custodians, systems, date ranges and search terms used;`);
    if (rel.includes('index')) pr.push(`Order ${Dn} to identify each record or portion withheld and to state, for each, the specific exemption claimed and the specific reasons it applies;`);
    if (rel.includes('incamera')) pr.push(`Inspect in camera any records ${Dn} continues to withhold, under G.L. c. 66, § 10A(d)(1)(ii);`);
    if (rel.includes('expedite')) pr.push(`Expedite this proceeding as G.L. c. 66, § 10A(d)(1)(iii) directs;`);
    if (rel.includes('feewaive')) pr.push(`Order ${Dn} to waive any fee assessed under G.L. c. 66, § 10(d), under G.L. c. 66, § 10A(d)(3);`);
    if (rel.includes('preserve')) pr.push(`Order ${Dn} to preserve all records responsive to ${P}'s request pending the final resolution of this action;`);
    if (rel.includes('costs') || rel.includes('attyfees')) pr.push(`Award ${P} ${rel.includes('attyfees') ? 'reasonable attorney fees and ' : ''}costs under G.L. c. 66, § 10A(d)(2);`);
    if (rel.includes('punitive')) pr.push(`Upon entry of judgment for ${P}, find that ${Dn} did not act in good faith and assess punitive damages of not less than $1,000 nor more than $5,000, to be deposited into the Public Records Assistance Fund, under G.L. c. 66, § 10A(d)(4);`);
    if (rel.includes('other') && s.reliefOtherText) pr.push(endP(s.reliefOtherText).replace(/\.$/, ';'));
    pr.push('Grant such other and further relief as the Court deems just and proper.');
    pr.forEach((t, i) => add('li', t, { mark: String.fromCharCode(65 + i) }));

    /* Signature */
    add('sig', '', sigInfo(s));
    if (s.verify) add('verify', '', { name: isMinor ? clean(s.nextFriendName) : (s.repMode === 'attorney_for_client' ? pName : pName), minor: isMinor });

    return B;
  }

  /* Minor captions use the minor's full legal name (Mass. R. Civ. P. 17(b)), unless a court order allows initials or a pseudonym. */
  function minorShort(s) { return clean(s.minorCaptionMode === 'order' && s.minorCaptionName ? s.minorCaptionName : s.plaintiffName); }
  function nextFriendPhrase(s) {
    const r = s.nextFriendRelation;
    return r === 'gal' ? 'guardian ad litem' : r === 'guardian' ? 'guardian and next friend' : r === 'parent' ? 'parent and next friend' : 'next friend';
  }
  function captionName(s) {
    if (!s.isMinor) return clean(s.plaintiffName);
    return `${minorShort(s)}, a minor, by ${nextFriendPhrase(s)}, ${clean(s.nextFriendName)}`;
  }

  function sigInfo(s) {
    const isMinor = !!s.isMinor;
    const atty = ['self_attorney', 'attorney_for_client', 'represented'].includes(s.repMode);
    const lines = [];
    let by = '';
    if (atty) {
      const who = isMinor ? captionName(s) : clean(s.plaintiffName);
      by = s.repMode === 'self_attorney' ? `${who}, pro se` : `${who},\nBy counsel,`;
      lines.push(`${clean(s.attyName)} (BBO No. ${clean(s.attyBBO)})`);
      if (s.attyFirm) lines.push(clean(s.attyFirm));
      if (s.attyAddress) lines.push(clean(s.attyAddress));
      if (s.attyPhone) lines.push(clean(s.attyPhone));
      if (s.attyEmail) lines.push(clean(s.attyEmail));
    } else {
      by = isMinor ? `${minorShort(s)}, a minor,\nBy ${nextFriendPhrase(s)}` : 'Plaintiff, self-represented';
      lines.push(isMinor ? clean(s.nextFriendName) : clean(s.plaintiffName));
      lines.push(clean(s.plaintiffAddress));
      if (s.plaintiffPhone) lines.push(clean(s.plaintiffPhone));
      if (s.plaintiffEmail) lines.push(clean(s.plaintiffEmail));
    }
    return { by, lines };
  }

  /* Plain-text rendering (preview, .txt). */
  function toText(B, exhibits) {
    const out = [];
    B.forEach(b => {
      if (b.t === 'caption') {
        out.push('COMMONWEALTH OF MASSACHUSETTS', '', `${(b.county || '').toUpperCase()}, ss.                    SUPERIOR COURT DEPARTMENT`, '                                    CIVIL ACTION NO. ' + (b.docket || '______________'), '');
        out.push(b.plaintiff + ',', '        Plaintiff,', '', 'v.', '', b.defendants.join(' and\n') + ',', '        ' + (b.plural ? 'Defendants.' : 'Defendant.'), '');
      } else if (b.t === 'title') out.push(b.text, '');
      else if (b.t === 'h') out.push('', b.text, '');
      else if (b.t === 'sub') out.push('', b.text);
      else if (b.t === 'np') out.push(`${b.n}. ${b.text}`, '');
      else if (b.t === 'li') out.push(`  ${b.mark}. ${b.text}`);
      else if (b.t === 'p') out.push(b.text, '');
      else if (b.t === 'pb') out.push('', '----------------------------------------------------------------------', '');
      else if (b.t === 'sig') out.push('', ...(b.lead === '' ? [] : [b.lead || 'Respectfully submitted,']), ...(b.by ? [b.by] : []), '', '______________________________ (signature)', ...b.lines, ...(b.noDate === true ? [] : ['Dated: ' + (b.date || '____________________')]));
      else if (b.t === 'verify') out.push('', 'VERIFICATION', `I, ${b.name}, declare under the penalties of perjury that I have read the foregoing Verified Complaint and that the facts stated in it are true to the best of my personal knowledge, except for those stated on information and belief, which I believe to be true.`, '', '______________________________', b.name, 'Dated: ____________________');
    });
    if (exhibits && exhibits.length) { out.push('', 'EXHIBITS'); exhibits.forEach(e => out.push(`Exhibit ${e.label}: ${e.desc}`)); }
    return out.join('\n');
  }

  /* Readiness check: lists everything still needed before generating. */
  function missing(s) {
    const m = [];
    const req = (cond, msg) => { if (!cond) m.push(msg); };
    req(s.repMode, 'Step 1: choose who is filing');
    req(s.plaintiffName, 'Step 1: plaintiff name');
    req(s.plaintiffAddress, 'Step 1: mailing address');
    if (['self_attorney', 'attorney_for_client', 'represented'].includes(s.repMode)) { req(s.attyName, 'Step 1: attorney name'); req(s.attyBBO, 'Step 1: BBO number'); }
    if (s.isMinor) { req(s.minorCaptionMode, 'Step 1b: how the minor appears in the caption'); if (s.minorCaptionMode === 'order') req(s.minorCaptionName, 'Step 1b: initials or pseudonym allowed by the order'); else if (/^\s*([A-Za-z]\.?\s*){1,4}\s*$/.test(s.plaintiffName || '')) m.push('Step 1: enter the minor\'s full legal name (initials need a court order)'); req(s.nextFriendName, 'Step 1b: next friend\'s name'); req(s.minorWhoRequested, 'Step 1b: who submitted the request'); req(s.nextFriendIsLawyer, 'Step 1b: is the next friend an attorney'); req(s.parentEmployed, 'Step 1b: parent employment question'); }
    req(s.defType, 'Step 2: type of government body');
    req(s.defName, 'Step 2: defendant name');
    req(s.defAddress, 'Step 2: defendant address');
    const di = defInfo(s); if (!di.isAgency) req(s.defCounty, 'Step 2: county');
    const rq = (s.requests || [])[0] || {};
    req(rq.receivedDate, 'Step 3: date the request was received');
    req(rq.subject, 'Step 3: short description of the request');
    req(rq.text, 'Step 3: exact text of the request');
    req((s.issues || []).length, 'Step 4: at least one problem');
    req(s.responseStatus, 'Step 4: first response');
    req(s.asOfDate, 'Step 4: "as of" date');
    req(s.sprStatus, 'Step 6: SPR appeal status');
    req((s.relief || []).length, 'Step 7: relief requested');
    return m;
  }

  return { build, toText, missing, defInfo, feeMax, deadlines, sigInfo, captionName, minorShort, nextFriendPhrase };
})();
