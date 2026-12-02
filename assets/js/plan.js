/* Personalized filing, service and tracking plan, computed from Complaint Builder answers.
   Rendered on guide.html and exported as text in the ZIP package. */
window.PRPlan = (function () {
  'use strict';
  const D = window.PRDATA, L = D.LINKS; const { longDate, parseISO, addCalendarDays } = window.PR; const C = window.PRComplaint;

  function serviceSteps(s) {
    const di = C.defInfo(s); const t = di.type; const name = s.defName || 'the defendant';
    const out = [];
    if (t.service === 'r4d3' || t.service === 'r4d3and5') {
      out.push(`Serve the Attorney General: deliver or mail by certified or registered mail a copy of the summons, complaint, civil action cover sheet and exhibits to the Office of the Attorney General, One Ashburton Place, Boston, MA 02108 (Mass. R. Civ. P. 4(d)(3)). The SJC has held that serving the Attorney General's office is required to perfect service on a state agency (Padmanabhan v. Executive Director of the Board of Registration in Medicine, SJC-13358 (2023)).`);
      out.push(`Also serve ${name} itself: deliver or mail by certified or registered mail to its office, chair, a member, or its secretary or clerk (Rule 4(d)(3)).${t.service === 'r4d3and5' ? ' For an independent authority, also address it to the chair or chief executive officer (Rule 4(d)(5)).' : ''}`);
    } else if (t.service === 'r4d4' || t.service === 'r4d4or5') {
      out.push(`Serve ${name} under Mass. R. Civ. P. 4(d)(4): deliver a copy of the summons and complaint to the municipality's treasurer or clerk, OR leave copies at the treasurer's or clerk's office with the person in charge, OR mail copies to the treasurer or clerk by certified or registered mail.`);
      if (t.service === 'r4d4or5') out.push('If the body is a district or regional entity with its own chair rather than a treasurer or clerk, Rule 4(d)(5) allows service on the chair or other chief executive officer. Serving both the treasurer/clerk and the chair is the cautious approach.');
    } else if (t.service === 'r4d5') {
      out.push(`Serve ${name} under Mass. R. Civ. P. 4(d)(5): deliver a copy of the summons and complaint to the chair or other chief executive officer (for a housing authority, usually the executive director), OR leave copies at the office with the person in charge, OR mail them to that officer by certified or registered mail.`);
    } else {
      out.push('Service method depends on the kind of body. Ask the clerk or the Law Library which part of Mass. R. Civ. P. 4(d) applies before serving.');
    }
    if (s.deptParty || s.defDeptAsParty) out.push(`Because you also named ${s.defDept || 'a department'} as a defendant, prepare and serve a separate summons for it.`);
    out.push('Who can serve: a sheriff or deputy sheriff, or another person authorized by law or appointed by the court (Rule 4(c)). Wherever Rule 4 allows certified or registered mail, you may do the mailing yourself (Rule 4(c)).');
    out.push(`To use a sheriff, contact the ${di.court ? D.COUNTIES[di.county].sheriff : 'county sheriff\'s civil process division'} for the county where the defendant's office is located. Bring or send the summons (with the court's seal), the complaint, cover sheet and exhibits, and their fee (or your approved Affidavit of Indigency, which can cover service costs). Many sheriff's offices accept service requests by mail or email; call first.`);
    out.push('Serve together with the summons: the complaint, all exhibits, and a copy of the civil action cover sheet (G.L. c. 212, § 3A requires the cover sheet with its damages statement to be served with the complaint).');
    out.push('Proof of service: the sheriff returns the original summons with a signed "return of service," which you file with the court. For certified mail, file an affidavit of service with the signed return receipt (green card) or the USPS tracking proof of delivery attached.');
    return out;
  }

  function plan(s) {
    const di = C.defInfo(s);
    const county = di.county; const court = D.COUNTIES[county];
    const atty = ['self_attorney', 'attorney_for_client', 'represented'].includes(s.repMode);
    const steps = [];
    steps.push({ h: 'Where you file', items: [
      di.isAgency ? 'Because the defendant is a state agency, § 10A(c) requires filing in SUFFOLK Superior Court, no matter where you live.' : di.venueUnclear ? 'Venue for this kind of body needs confirmation (agency → Suffolk; municipality → county where located). Ask the clerk or the Law Library before filing.' : `Because the defendant is a municipality located in ${county} County, § 10A(c) requires filing in ${county} Superior Court.`,
      court ? `${court.court}: ${court.addr}. Confirm the address, hours and which clerk's office accepts new civil complaints with the official Superior Court locations page: ${L.courtLocator}` : 'Pick the county in Step 2 to see the courthouse.'
    ] });
    steps.push({ h: 'Before you file', items: [
      'Read every paragraph of the complaint. Delete anything you cannot prove and correct every date. You are responsible for every statement (Mass. R. Civ. P. 11).',
      'Sign and date the complaint by hand (or with "/s/ Your Name" if e-filing allows it). If it is verified, sign the verification too. Do not fill in the civil action number, the clerk\'s signature, the court seal, or anything else reserved for the court.',
      'Sign and date the civil action cover sheet. It is required for every new civil action (Superior Court Rule 29; G.L. c. 212, § 3A). The builder prefills it; confirm the case type code (see the FAQ: AD1 "Equity Action involving Commonwealth, Municipality" is the builder\'s suggestion; the Law Library questions list asks the clerk-preferred code).',
      'Make copies: one set for the court, one set per defendant to serve (two for a state agency: the Attorney General and the agency), and one for you.',
      'Filing fee: the Superior Court entry fee is $240 (G.L. c. 262, § 4A), plus any surcharge and summons fees on the clerk\'s current fee schedule. If you cannot afford it, file an Affidavit of Indigency (G.L. c. 261, §§ 27A–27G) with your complaint; if approved, it can also cover service costs.',
      s.isMinor ? 'Minor plaintiff: be ready to show the next friend\'s relationship (and any guardianship decree), and use the minor\'s full legal name in the caption (no Massachusetts rule requires initials). If specific material needs protection, such as a date of birth or school records, file a Motion to Impound under Trial Court Rule VIII (the Motions & Filings page builds it); impounded material stays available to the court and the parties. Expect the court to ask whether a guardian ad litem should be appointed (Mass. R. Civ. P. 17(b)).' : null
    ].filter(Boolean) });
    steps.push({ h: 'Option A: e-file through eFileMA', items: [
      `Create an account at ${L.efile} (choose a self-represented account if you have no lawyer). eFileMA is optional for self-represented litigants and required for attorneys in the Superior Court (Standing Order 1-23).`,
      `Start a new case: Court = "${county || '[your county]'} County Superior Court", Category = Civil, then choose the case type that matches your cover sheet code.`,
      'Upload the signed complaint as the lead document, then the civil action cover sheet, then the exhibits (one PDF per exhibit or the combined exhibit PDF, as the system allows). If asking for a fee waiver, add the Affidavit of Indigency using the filing code "Affid Indigency c. 261, s. 27 A-G."',
      'Add the defendant as a party with its address. Pay the fee online (the e-filing vendor adds a small payment fee) unless you filed for indigency.',
      'Watch your email. The clerk reviews and either accepts (you get a docket number) or rejects with a reason. Fix and resubmit quickly if rejected.',
      'Ask the clerk\'s office how they issue the summons in an e-filed case. You need a summons bearing the clerk\'s signature and the court seal before you serve.'
    ] });
    steps.push({ h: 'Option B: file in person (or by mail)', items: [
      court ? `Go to the civil clerk's office at ${court.court}, ${court.addr}.` : 'Go to the civil clerk\'s office of the correct Superior Court.',
      'Bring: the signed original complaint with exhibits, the signed cover sheet, copies for service, the filing fee or an Affidavit of Indigency, and photo ID.',
      'The clerk assigns a civil action number (docket number) and a track. Ask for a blank summons for each defendant (Rule 4(a) says it "may be procured in blank from the clerk") and fill in the parties and your address. The clerk signs and seals it; do not do that part yourself.',
      'Ask the clerk when the tracking order will issue. It lists your case deadlines under Standing Order 1-88.'
    ] });
    steps.push({ h: 'Serve the defendant (within 90 days of filing)', items: serviceSteps(s) });
    steps.push({ h: 'After service: what happens and how fast', items: [
      'The defendant has 20 days after service to serve an answer (Mass. R. Civ. P. 12(a)), unless it serves a motion under Rule 12 first.',
      'Motions in Superior Court follow Superior Court Rule 9A. The moving party SERVES the motion on you before filing it; you have 10 days after service (plus 3 days if served by mail or email, Rule 9A(b)(3)) to serve your written opposition on the other side. For a summary judgment motion you have 21 days, and you must answer their statement of material facts paragraph by paragraph (Rule 9A(b)(5)); facts you do not dispute with record citations are deemed admitted. The movant then files the whole package with the court within 10 days after receiving your opposition. Missing your deadline can mean the motion is decided without your side.',
      'Public records cases are often decided on the documents (summary judgment under Mass. R. Civ. P. 56) because the key facts are emails and letters. Keep your exhibits organized: you will cite them again.',
      'If the defendant hands over records after you file, write down the date and what was produced. Production "after the filing of a complaint" counts toward the presumption in favor of fees and costs (§ 10A(d)(2)).',
      'If the defendant never answers or moves, you can ask the clerk for a default under Mass. R. Civ. P. 55 after proof of service is on file.',
      'Ask for expedited handling: § 10A(d)(1)(iii) says the court "shall, when feasible, expedite the proceeding." A short motion to expedite, or a motion for a speedy scheduling conference, invokes it.'
    ] });
    const filed = parseISO(s.plannedFileDate);
    const dl = filed ? [
      ['Filing date', filed],
      ['Last day to serve (90 days, Rule 4(j))', addCalendarDays(filed, 90)]
    ] : [];
    steps.push({ h: 'Tracking your case day to day', items: [
      'Daily: check your email (including spam) and your mail. Court notices and motions can carry 10-day deadlines.',
      `Weekly: look up your case on MassCourts public access (${L.masscourts}) by docket number or party name, and in eFileMA if you e-filed. Compare the docket to your own list of papers.`,
      'Calendar every deadline the day you learn it: service (90 days), answer (20 days after service), every Rule 9A opposition (10 days, or 21 for summary judgment, + 3 if served by mail or email), and every date in the tracking order. Put two reminders on each.',
      'Keep a case log: date, what arrived, what you did, what is due. Save every paper as a PDF in one folder.',
      'Things are slow, then very fast: weeks can pass with nothing on the docket, then a motion arrives with a 10-day clock, or a hearing gets scheduled with short notice. Have your exhibits, a timeline and your argument notes ready before you need them.',
      'Once a lawyer appears for the defendant, send case communications to that lawyer and copy them on everything you file. Never contact the judge directly about the case.',
      'If the case resolves (records produced), do not dismiss until costs or fees are handled; ask about a stipulation or a motion for fees and costs first.'
    ], dates: dl });
    steps.push({ h: 'Help', items: [
      `Trial Court Law Libraries (free; staff can help you find forms, rules and cases, though not give legal advice): ${L.lawlib}`,
      `Court Service Centers and self-help: ${L.selfHelp}`,
      atty ? 'Attorneys: confirm SJC Rule 1:18 dispute-resolution certification on the cover sheet before filing.' : 'Consider a limited-assistance-representation lawyer for one task (for example, a hearing) if the case becomes complicated.'
    ] });
    return steps;
  }

  function toText(s) {
    return plan(s).map(sec => `${sec.h.toUpperCase()}\n${sec.items.map(i => ' - ' + i).join('\n')}${sec.dates && sec.dates.length ? '\n' + sec.dates.map(([k, d]) => ' * ' + k + ': ' + longDate(d)).join('\n') : ''}`).join('\n\n');
  }
  return { plan, toText, serviceSteps };
})();
