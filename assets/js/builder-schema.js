/* Complaint Builder questions. Every field has a "?" explanation. */
window.BUILDER_SCHEMA = (function () {
  'use strict';
  const D = window.PRDATA;
  const has = (s, k, v) => Array.isArray(s[k]) && s[k].includes(v);
  const anyIssue = (s, ...vs) => vs.some(v => has(s, 'issues', v));
  const isAtty = s => ['self_attorney', 'attorney_for_client', 'represented'].includes(s.repMode);
  const defType = s => D.DEFENDANT_TYPES.find(d => d.v === s.defType) || null;

  return [
    {
      id: 'who', no: '1', title: 'You, your representation, and who is suing',
      hint: 'Most people using this toolkit represent themselves. If a lawyer is involved, choose that option and the complaint switches to a signature block with a BBO number.',
      fields: [
        { id: 'repMode', type: 'radio', label: 'Who is filing this case?', req: true,
          help: '<p><b>Self-represented</b> (also called "pro se") means you sign and file the complaint yourself.</p><p>If you are a licensed Massachusetts attorney representing yourself or a client, or a lawyer is representing you, pick that option so the signature block includes the attorney\'s name, Board of Bar Overseers (BBO) number, firm, and contact information.</p>',
          options: [
            { v: 'self', label: 'I am representing myself (self-represented / pro se)', sub: 'Most common. You will sign the complaint yourself.' },
            { v: 'self_attorney', label: 'I am a licensed attorney representing myself', sub: 'Adds your BBO number to the signature block.' },
            { v: 'attorney_for_client', label: 'I am an attorney filing for a client', sub: 'The client is the plaintiff; you sign as counsel.' },
            { v: 'represented', label: 'An attorney is representing me', sub: 'Enter your attorney\'s details so the draft is ready for them to review.' }
          ] },
        { id: 'plaintiffKind', type: 'select', label: 'The plaintiff (the person or group suing) is…', other: true,
          help: 'The plaintiff should be the person or organization that actually submitted the public records request. G.L. c. 66, § 10A(c) lets "a requestor" sue. If someone else sent the request, talk to the Law Library or a lawyer about who should be the plaintiff.',
          options: [['individual', 'An individual (a person)'], ['news', 'A news organization or journalist'], ['nonprofit', 'A nonprofit or advocacy organization'], ['business', 'A business'], ['group', 'Several requesters together']] },
        { id: 'plaintiffName', label: 'Plaintiff\'s full legal name', req: true, autocomplete: 'name',
          help: 'Use the full legal name exactly as it should appear in the case caption (for example "Jordan A. Rivera" or "Example News Collaborative, Inc."). If the plaintiff is a minor, enter the <b>minor\'s full legal name</b> here and complete the minor section below. Massachusetts law does not require initials for a minor in a civil case; the caption will read, for example, "Jordan A. Rivera, a minor, by parent and next friend, Alex Rivera" (Mass. R. Civ. P. 17(b)).' },
        { id: 'plaintiffAddress', label: 'Mailing address (street, city, state, ZIP)', req: true, autocomplete: 'street-address',
          help: 'The court and the other side will mail papers here. A self-represented party must list a mailing address on every filing. If safety is a concern, ask the clerk about using a P.O. box or other address.' },
        { id: 'plaintiffEmail', type: 'email', label: 'Email address', autocomplete: 'email',
          help: 'Needed for eFileMA if you e-file. Use an address you check every day: court notices can arrive with short deadlines.' },
        { id: 'plaintiffPhone', type: 'tel', label: 'Telephone', autocomplete: 'tel',
          help: 'The clerk\'s office and the defendant\'s lawyer may call to schedule hearings or discuss the case.' },
        { id: 'plaintiffOrgRole', label: 'If the plaintiff is an organization: how is it organized and where?', show: s => ['news', 'nonprofit', 'business', 'other'].includes(s.plaintiffKind),
          help: 'For example: "a Massachusetts nonprofit corporation with a principal place of business in Boston." Important: in Massachusetts courts, a corporation or other organization generally must appear through a licensed attorney and cannot be represented by a non-lawyer officer or member. Confirm this with the Law Library before filing for an organization without a lawyer.' },
        { id: 'attyName', label: 'Attorney name', show: isAtty, req: true, help: 'The attorney who will sign the complaint under Mass. R. Civ. P. 11.' },
        { id: 'attyBBO', label: 'BBO number', show: isAtty, req: true, help: 'The attorney\'s Massachusetts Board of Bar Overseers registration number. It appears in the signature block and on the civil action cover sheet.' },
        { id: 'attyFirm', label: 'Firm or organization', show: isAtty, optional: true, help: 'Law firm, legal clinic, or organization name, if any.' },
        { id: 'attyAddress', label: 'Attorney mailing address', show: isAtty, help: 'Full office address for the signature block and the cover sheet.' },
        { id: 'attyEmail', type: 'email', label: 'Attorney email', show: isAtty, help: 'Used in the signature block and for eFileMA service.' },
        { id: 'attyPhone', type: 'tel', label: 'Attorney telephone', show: isAtty, help: 'Office telephone for the signature block.' },
        { id: 'isMinor', type: 'check', label: 'The requester / plaintiff is under 18 (a minor), or I am filing on behalf of a minor', sub: 'Opens the minor and next-friend section with extra requirements.',
          help: 'Minors cannot sue in their own name alone. Mass. R. Civ. P. 17(b) says a minor without an appointed representative "may sue by his next friend or by a guardian ad litem," and the court "shall appoint a guardian ad litem" for a minor not otherwise represented or make another protective order.' }
      ]
    },
    {
      id: 'minor', no: '1b', title: 'Minor plaintiff, next friend, and conflict-of-interest check',
      show: s => !!s.isMinor,
      hint: 'This section only appears because you said a minor is involved. Answer carefully: the builder uses these answers to add the right caption, paragraphs, and warnings.',
      fields: [
        { id: 'minorNameNote', type: 'note', tone: 'good', html: '<p><b>The minor is named by full legal name.</b> Enter it as the plaintiff\'s name in Step 1. No Massachusetts statute or court rule requires a minor plaintiff in a civil case to be identified by initials. (Initials are required in <i>federal</i> court filings by Fed. R. Civ. P. 5.2, which does not apply in Superior Court.) A party may use a pseudonym or initials in a Massachusetts case only with the court\'s permission, which must be asked for by motion; the party must show "a substantial privacy right which outweighs the customary and constitutionally-embedded presumption of openness in judicial proceedings" (<i>Singer v. Rosenkranz</i>, 903 N.E.2d 191 (Mass. 2009)). If you want specific sensitive material kept from public view, ask the court to <b>impound</b> it (below). Impounded material stays in the court file and remains fully available to the judge, the clerk and the parties; it is only withheld from the public.</p>' },
        { id: 'minorCaptionMode', type: 'radio', label: 'How should the minor appear in the caption?', req: true,
          help: '<p><b>Full name</b> is the normal practice and what the rules contemplate: the case is brought "by next friend" under Mass. R. Civ. P. 17(b).</p><p>Choose <b>a court order allows initials or a pseudonym</b> only if a judge has already entered an order allowing it (for example, on a motion filed with or before the complaint). Without an order, the clerk and the court expect the party\'s real name.</p>',
          options: [['full', 'Full legal name (standard)'], ['order', 'A judge has ordered that the minor may appear by initials or a pseudonym']] },
        { id: 'minorCaptionName', label: 'Initials or pseudonym exactly as the court\'s order allows', req: true, show: s => s.minorCaptionMode === 'order', help: 'Copy it exactly from the order, for example "J.R." or "Jane Doe."' },
        { id: 'minorOrderDate', type: 'date', label: 'Date of the court\'s order', show: s => s.minorCaptionMode === 'order', help: 'The complaint will state that the minor is identified as the order permits, and on which date the order entered.' },
        { id: 'minorAge', type: 'number', min: 0, label: 'Minor\'s age', help: 'Used only for the checklist. Older teens are sometimes allowed more say in the case, and the court may ask about the minor\'s understanding of the case.' },
        { id: 'minorWhoRequested', type: 'radio', label: 'Who actually submitted the public records request?', req: true,
          help: 'Only "the requestor" can sue under § 10A(c). If the parent or guardian submitted the request in their own name, the parent or guardian can usually be the plaintiff personally, which avoids most of the next-friend requirements. If the minor submitted it, the minor is the requester and must sue through a next friend or guardian ad litem.',
          options: [['minor', 'The minor submitted it'], ['parent', 'The parent/guardian submitted it in their own name'], ['both', 'Both, jointly'], ['other', 'Someone else']] },
        { id: 'minorParentTip', type: 'note', tone: 'good', show: s => s.minorWhoRequested === 'parent',
          html: '<p><b>Simpler path available.</b> Because the parent or guardian is the requester, the parent or guardian can usually sue in their own name as the plaintiff. Then the next-friend and guardian ad litem rules for minors may not apply at all. If you choose that path, uncheck the minor box in Step 1 and enter the parent or guardian as the plaintiff.</p>' },
        { id: 'nextFriendName', label: 'Next friend\'s full name (the adult bringing the case for the minor)', req: true, help: 'Usually a parent or legal guardian. The next friend must act in the minor\'s best interest and generally must not have interests that conflict with the minor\'s.' },
        { id: 'nextFriendRelation', type: 'select', label: 'Next friend\'s relationship to the minor', other: true, help: 'If the adult is a court-appointed guardian, you will attach or reference the appointment (for example, a Probate and Family Court decree).',
          options: [['parent', 'Parent'], ['guardian', 'Court-appointed guardian'], ['relative', 'Other relative'], ['gal', 'Guardian ad litem (court-appointed)']] },
        { id: 'nextFriendIsLawyer', type: 'radio', label: 'Is the next friend a licensed Massachusetts attorney?', req: true,
          help: '<p>This matters a lot. Courts generally hold that a non-lawyer parent may not act as the lawyer for their child. Federal courts in Massachusetts apply that rule; for example, they have required a non-attorney father acting as next friend to obtain counsel.</p><p>No reported Massachusetts appellate decision squarely resolves this for state court, so this is one of the questions for the Law Library. The safest course is for a licensed attorney to sign for the minor.</p>',
          options: [['no', 'No'], ['yes', 'Yes, licensed in Massachusetts'], ['yes_inactive', 'Licensed, but inactive / not practicing'], ['other_state', 'Licensed only in another state']] },
        { id: 'parentEmployed', type: 'radio', label: 'Does either parent (or the next friend) work for the defendant government body?', req: true,
          help: 'For example, a parent who works for the town being sued, its school department, or the state agency being sued. This triggers the Massachusetts conflict-of-interest law, G.L. c. 268A, and possibly the lawyer ethics rules.',
          options: [['no', 'No'], ['one', 'Yes, one parent'], ['both', 'Yes, both parents'], ['nextfriend', 'Yes, the next friend'], ['unsure', 'Not sure']] },
        { id: 'parentRole', type: 'checks', label: 'Describe the employed parent\'s role(s)', other: true, show: s => ['one', 'both', 'nextfriend', 'unsure'].includes(s.parentEmployed),
          help: 'Check everything that applies. Each choice changes the guidance below the form.',
          options: [
            { v: 'employee', label: 'Regular (non-lawyer) employee' },
            { v: 'special', label: '"Special" municipal/state employee (part-time, unpaid board member, etc.)', help: 'Special employees have narrower restrictions under § 17 (municipal) or § 4 (state). Their status is usually set by a vote of the city council, select board, or similar body.' },
            { v: 'attorney_legal', label: 'Attorney working in the body\'s legal office (town counsel, agency counsel, DA, AG)' },
            { v: 'attorney_other', label: 'Licensed attorney working in a non-legal role there' },
            { v: 'elected', label: 'Elected or appointed official of that body' },
            { v: 'records', label: 'Works in records, IT, or the department holding the records' },
            { v: 'handled', label: 'Personally worked on this request, these records, or this subject at work' }
          ] },
        { id: 'parentApproval', type: 'select', label: 'Has the employed parent obtained any approval or ethics advice?', show: s => ['one', 'both', 'nextfriend', 'unsure'].includes(s.parentEmployed),
          help: 'G.L. c. 268A, § 17 (municipal) generally bars a municipal employee from acting as agent or attorney for anyone in a claim against the same city or town. There is an exception for helping an immediate family member, but it does not apply to matters the employee participated in or that are the subject of their official responsibility, and it requires approval of the official responsible for appointment to their position. State employees have a parallel provision in § 4. The State Ethics Commission gives free, confidential advice.',
          options: [['none', 'Not yet'], ['asked', 'Requested approval / advice; waiting'], ['approved', 'Written approval from the appointing official'], ['ethics', 'Written advice from the State Ethics Commission'], ['both', 'Both approval and Ethics Commission advice'], ['denied', 'Approval was denied']] },
        { id: 'minorImpoundItems', type: 'checks', label: 'Specific material you want the court to impound (optional)', other: true,
          help: '<p><b>Impoundment</b> under Trial Court Rule VIII (the Uniform Rules on Impoundment Procedure) keeps particular material in the court file but separate from public view. It never removes anything from the court: the judge, the clerk, the parties and their lawyers keep access (Rule 9).</p><p>The judge may impound only on a written finding of <b>good cause</b> (Rule 8), considering the nature of the parties and the controversy, the type of information and the privacy interests involved, the extent of community interest, constitutional rights, and the reason for the request. Agreement between the parties is not enough, and general embarrassment usually is not enough. Ask for the narrowest thing that protects the child, such as a date of birth, a home address, or an exhibit containing student or health records, rather than the whole case.</p><p>The <a href="motions.html">⚖️ Motions &amp; Filings</a> page builds a ready-to-sign Motion to Impound with a supporting affidavit from these choices.</p>',
          options: [['dob', 'The minor\'s date of birth'], ['address', 'The minor\'s home address'], ['school', 'Exhibits containing the minor\'s student or school records'], ['health', 'Exhibits containing medical or health information'], ['contact', 'The minor\'s phone number or email address']] }
      ],
      after: '<div id="minorGuidance"></div>'
    },
    {
      id: 'defendant', no: '2', title: 'The government body you are suing (defendant), court and venue',
      hint: 'The type of government body decides which Superior Court you file in and how the case is served. G.L. c. 66, § 10A(c): agencies → Suffolk Superior Court; municipalities → the Superior Court for the county where the municipality is located.',
      fields: [
        { id: 'defType', type: 'select', label: 'What kind of government body is it?', req: true, options: D.DEFENDANT_TYPES.map(d => [d.v, d.label]),
          help: 'Pick the closest match. Click the "?" next to the venue summary that appears for details on the type you choose. The public records law covers "agencies" (state bodies, including authorities) and "municipalities" (cities, towns, districts, local authorities). It does not currently cover the Legislature, the Governor\'s office, or the courts.' },
        { id: 'defTypeOther', label: 'Describe the body', show: s => s.defType === 'other', help: 'For example "regional transit authority" or "county retirement board." The builder will mark venue and service as items to confirm.' },
        { id: 'defName', label: 'Defendant\'s official name', req: true,
          help: 'Use the official legal name, for example "Town of Saugus," "City of Worcester," "Massachusetts Department of Correction," "University of Massachusetts Boston," or "Boston Housing Authority." For a town department, it is usually best to name the town itself and, if you wish, the department as a second defendant.' },
        { id: 'defDept', label: 'Department or office that holds the records', optional: true, help: 'For example "Police Department" or "Office of the Records Access Officer." This makes the complaint clearer about who has the records.' },
        { id: 'defDeptAsParty', type: 'check', label: 'Also name that department as a separate defendant', show: s => !!s.defDept, help: 'Some complaints name both (Lawyers for Civil Rights named the Town of Saugus, Saugus Public Schools, and the Saugus School Committee in 2024). Naming the municipality itself is the essential part.' },
        { id: 'defAddress', label: 'Defendant\'s main address', req: true, help: 'The official address of the city/town hall or agency headquarters. Used in the "Parties" section and on the cover sheet.' },
        { id: 'defCounty', type: 'select', label: 'County where the municipality is located', req: true, options: Object.keys(D.COUNTIES), show: s => { const d = defType(s); return !d || d.venue !== 'suffolk'; },
          help: 'For cities, towns and other municipal bodies, § 10A(c) puts venue in the Superior Court of the county where the municipality is located. This fills in automatically when the defendant\'s name includes the city or town (all 351 are built in). To look one up, type any town in the "Find a county" box on the Guide page.' },
        { id: 'raoName', label: 'Records Access Officer (RAO) name / title', optional: true, help: 'Every agency and municipality must designate an RAO (G.L. c. 66, § 6A). Their name is usually on the body\'s website or on your response letter.' },
        { id: 'raoEmail', type: 'email', label: 'RAO email', optional: true, help: 'Used for the SPR appeal builder (the RAO must receive a copy of any SPR appeal) and for the service checklist.' },
        { id: 'defCounsel', label: 'Defendant\'s lawyer, if you know who will defend (town counsel / agency counsel)', optional: true, help: 'If a lawyer has already contacted you about this request, note them here. It goes on the cover sheet\'s "Defendant Attorney" box, which can otherwise be left blank.' }
      ],
      after: '<div id="venueBox"></div>'
    },
    {
      id: 'requests', no: '3', title: 'Your public records request(s)',
      hint: 'Add each request involved in this case. Copy the exact wording. Courts look closely at whether a request "reasonably describes" the records (G.L. c. 66, § 10(a)(i)). In Friedman v. Division of Administrative Law Appeals (2024), claims on three of five requests were dismissed because the requests were too broad or vague.',
      fields: [
        { id: 'requests', type: 'repeat', itemLabel: 'Request', min: 1, label: 'Requests',
          help: 'Most cases involve one request. Add more if the same body mishandled several related requests.',
          fields: [
            { id: 'sentDate', type: 'date', label: 'Date you sent it', req: true, help: 'The date you emailed, mailed, hand-delivered, or submitted it through the portal.' },
            { id: 'receivedDate', type: 'date', label: 'Date the body received it', req: true, help: 'For email or portal requests this is usually the same day. For mail, use the delivery date if you know it. The 10-business-day clock starts from receipt (§ 10(a)–(b)).' },
            { id: 'method', type: 'select', label: 'How you sent it', options: D.DELIVERY, other: true, help: 'Section 10(a) allows delivery by hand, first-class mail to the RAO\'s business address, or email to the address the body posts. Portals are common and the body\'s own confirmation is good evidence of receipt.' },
            { id: 'sentTo', label: 'Sent to (name, title, email or portal)', help: 'For example "Records Access Officer, records@town.gov" or "NextRequest portal, request #24-118."' },
            { id: 'tracking', label: 'Tracking / request number', optional: true, help: 'Portal or office reference number, if any.' },
            { id: 'receiptProof', type: 'select', label: 'Best proof they received it', options: [['ack', 'Their acknowledgment email/letter'], ['portal', 'Portal confirmation / status page'], ['sent', 'My sent email (with date/time and correct address)'], ['certified', 'Certified mail receipt / tracking'], ['hand', 'Stamped copy from hand delivery'], ['muckrock', 'MuckRock delivery record']], other: true, help: 'Save this as a PDF exhibit. For "no response" cases, receipt is the most important fact: the builder will remind you to attach it.' },
            { id: 'subject', label: 'Short description (one line)', req: true, help: 'For example "2024 police use-of-force reports" or "emails about the Main Street contract." It is used in headings and the introduction.' },
            { id: 'dateRange', label: 'Time period covered by the request', optional: true, help: 'For example "January 1, 2024 to the date of the request."' },
            { id: 'text', type: 'textarea', tall: true, label: 'Exact text of the request (paste it)', req: true, help: 'Paste the exact words you sent. The complaint quotes this, and the full request should also be attached as an exhibit. If it was long, paste the numbered items; the exhibit will contain the whole thing.' },
            { id: 'feeWaiver', type: 'check', label: 'I asked for a fee waiver in this request', help: 'A records access officer may waive or reduce fees for public-interest disclosure or inability to pay (§ 10(d)(v)).' },
            { id: 'formatAsked', label: 'Format you asked for (if any)', optional: true, help: 'For example "electronic copies by email in native format" or "searchable PDF." Under § 6A(d), records must be provided in your requested format to the extent feasible.' }
          ] }
      ]
    },
    {
      id: 'happened', no: '4', title: 'What happened?',
      hint: 'Check everything the facts support. Each choice adds a tailored section to the complaint and opens follow-up questions in Step 5. Check only what you can prove with documents.',
      fields: [
        { id: 'issues', type: 'checks', label: 'Problems with the response (check all that apply)', req: true, other: true, options: D.ISSUES.filter(i => i.v !== 'other').map(i => ({ v: i.v, label: i.label, help: i.help })),
          help: 'Pick every issue you can back with exhibits. Use the "Other" box for anything not listed.' },
        { id: 'responseStatus', type: 'select', label: 'What was the body\'s FIRST response?', req: true, options: D.RESPONSE_STATUS.filter(x => x[0] !== 'other'), other: true,
          help: 'An automated "we received your request" message is not the written response that § 10(b) requires if records are withheld or delayed.' },
        { id: 'responseDate', type: 'date', label: 'Date of that first response', show: s => s.responseStatus && s.responseStatus !== 'none', help: 'Use the date on the letter or email. The builder compares it to the 10-business-day deadline.' },
        { id: 'responseSummary', type: 'textarea', label: 'What did the response say? (quote key sentences)', show: s => s.responseStatus && s.responseStatus !== 'none',
          help: 'Quote exact phrases where possible, especially any exemption cited, any deadline promised, and any fee estimate. Put the full response in your exhibits.' },
        { id: 'followUps', type: 'number', min: 0, label: 'How many follow-up messages did you send?', help: 'Courts and the Supervisor look at whether the requester was reasonable. Polite, documented follow-ups help you, and repeated unanswered follow-ups support a lack-of-good-faith argument.' },
        { id: 'lastContactDate', type: 'date', label: 'Date of your most recent follow-up or contact', optional: true, help: 'Your latest email, call, or letter about the request.' },
        { id: 'asOfDate', type: 'date', label: '"As of" date for the complaint (usually today)', req: true, help: 'The complaint says "As of [this date], Defendant has not…". Update it right before you file.' },
        { id: 'timeline', type: 'repeat', itemLabel: 'Event', label: 'Timeline of key events (optional but powerful)',
          help: 'Add each important email, call, production, or promise in order. Each event becomes a numbered paragraph. Tip: mention the matching exhibit, for example "Exhibit D."',
          fields: [
            { id: 'date', type: 'date', label: 'Date', help: 'Date of the event.' },
            { id: 'who', type: 'select', label: 'Who acted', options: [['me', 'I (plaintiff)'], ['them', 'The defendant'], ['spr', 'Supervisor of Records'], ['other', 'Someone else']], help: 'Used to phrase the paragraph.' },
            { id: 'what', type: 'textarea', label: 'What happened', help: 'One or two factual sentences, for example "Plaintiff emailed the RAO asking for a status update. No reply was received."' },
            { id: 'exhibit', label: 'Exhibit reference', optional: true, help: 'For example "Exhibit C." Match the labels you assign in Step 8.' }
          ] }
      ]
    },
    {
      id: 'details', no: '5', title: 'Details for the problems you checked',
      hint: 'Only the questions for problems you checked in Step 4 appear here.',
      fields: [
        { id: 'n_with', type: 'note', html: '<b>Withholding, redactions and exemptions</b>', show: s => anyIssue(s, 'improper_withholding', 'improper_redaction', 'no_exemption_explained') },
        { id: 'exemptionsCited', type: 'checks', label: 'Which exemptions or privileges did they cite?', other: true, show: s => anyIssue(s, 'improper_withholding', 'improper_redaction', 'no_exemption_explained'),
          options: D.EXEMPTIONS.map(e => ({ v: e.v, label: e.label })), help: 'Check each exemption named in their response. The Primer explains each exemption and the leading cases for challenging it.' },
        { id: 'withheldWhat', type: 'textarea', label: 'What exactly was withheld or redacted?', show: s => anyIssue(s, 'improper_withholding', 'improper_redaction', 'no_exemption_explained'), help: 'Identify documents, pages, or categories. "All 14 pages of the use-of-force report for incident 23-1187 were withheld" is better than "records were withheld."' },
        { id: 'whyWrong', type: 'textarea', label: 'Why the exemption does not apply (your reasons)', show: s => anyIssue(s, 'improper_withholding', 'improper_redaction', 'no_exemption_explained'), tall: true,
          help: 'Explain in plain words. Examples: the exemption was not explained; the records are factual, not deliberative; the investigation is closed; the information is already public; the record concerns a public employee\'s official conduct; the exemption covers only part of the record and the rest is segregable. The custodian has the burden of proof (§ 10A(d)(1)(iv)).' },
        { id: 'segregable', type: 'check', label: 'They withheld whole records instead of redacting only the exempt parts', show: s => anyIssue(s, 'improper_withholding', 'improper_redaction', 'no_exemption_explained'), help: 'Any non-exempt, segregable portion must be produced (§ 10(a); Reinstein v. Police Commissioner of Boston, 378 Mass. 281 (1979): exemptions "are not blanket in nature").' },
        { id: 'misconductRecord', type: 'check', label: 'The records relate to a law enforcement misconduct investigation', show: s => anyIssue(s, 'improper_withholding', 'improper_redaction') && has(s, 'exemptionsCited', 'c'), help: 'Since the 2020 police reform law, Exemption (c) (privacy) "shall not apply to records related to a law enforcement misconduct investigation." G.L. c. 4, § 7(26)(c).' },

        { id: 'n_prod', type: 'note', html: '<b>Production, delay and missing records</b>', show: s => anyIssue(s, 'incomplete', 'never_completed', 'missed_deadline', 'no_records_claim') },
        { id: 'promisedDate', type: 'date', label: 'Production date the body promised', show: s => anyIssue(s, 'incomplete', 'never_completed', 'missed_deadline'), help: 'The date in their § 10(b)(vi) response or later email. For municipalities it cannot exceed 25 business days from receipt (agencies: 15) unless you voluntarily agreed to more time or the Supervisor granted an extension.' },
        { id: 'agreedLater', type: 'check', label: 'I voluntarily agreed to a later date', show: s => anyIssue(s, 'incomplete', 'never_completed', 'missed_deadline'), help: 'Section 10(b)(vi) allows a requester to agree to a later date. If you agreed, the complaint relies on the agreed date.' },
        { id: 'agreedDate', type: 'date', label: 'Agreed date', show: s => s.agreedLater && anyIssue(s, 'incomplete', 'never_completed', 'missed_deadline'), help: 'The date you agreed to in writing.' },
        { id: 'extensionGranted', type: 'select', label: 'Did the Supervisor grant the body a time extension?', show: s => anyIssue(s, 'incomplete', 'never_completed', 'missed_deadline'),
          options: [['no', 'No / not that I know of'], ['yes', 'Yes'], ['denied', 'They petitioned, but it was denied']], help: 'Under § 10(c), the Supervisor may grant one extension (up to 20 business days for agencies, 30 for municipalities). You should have received a copy of any petition.' },
        { id: 'productionStatus', type: 'select', label: 'Where does production stand today?', show: s => anyIssue(s, 'incomplete', 'never_completed', 'missed_deadline', 'no_records_claim'),
          options: [['none', 'Nothing produced'], ['partial', 'Some records produced'], ['claims_complete', 'They say production is complete, but it is not'], ['unclear', 'Unclear']], help: 'Choose the closest description.' },
        { id: 'missingRecords', type: 'textarea', label: 'Which records or categories are still missing?', show: s => anyIssue(s, 'incomplete', 'never_completed', 'missed_deadline', 'no_records_claim'), help: 'List each outstanding category. Be specific so the court can order production of identifiable records.' },
        { id: 'existenceEvidence', type: 'textarea', label: 'Evidence that the missing records exist', show: s => anyIssue(s, 'incomplete', 'never_completed', 'no_records_claim', 'inadequate_search'), help: 'For example: an email that was produced refers to an attachment that was not; meeting minutes mention a report; another agency produced its side of the correspondence; a budget line shows a contract existed.' },

        { id: 'n_search', type: 'note', html: '<b>Search, deleted records, and personal accounts</b>', show: s => anyIssue(s, 'inadequate_search', 'deleted', 'private_accounts') },
        { id: 'searchSources', type: 'textarea', label: 'People, accounts or systems that should have been searched', show: s => anyIssue(s, 'inadequate_search', 'private_accounts'), help: 'Name custodians (titles are fine), email accounts, text-message phones, shared drives, databases, paper files. Suggest search terms and a date range: this answers the "reasonably describes" concern from Friedman (2024).' },
        { id: 'searchTerms', label: 'Search terms you proposed (or would propose)', optional: true, show: s => anyIssue(s, 'inadequate_search', 'private_accounts'), help: 'For example: "Main Street" OR "MSR contract" OR "Acme Paving". Offering terms shows reasonableness.' },
        { id: 'searchExplanation', type: 'textarea', label: 'What did the body say about its search?', show: s => anyIssue(s, 'inadequate_search', 'no_records_claim'), help: 'Quote it. Silence about how the search was done is itself useful.' },
        { id: 'privateWho', type: 'textarea', label: 'Who used personal email, phones or texts for official business, and how do you know?', show: s => anyIssue(s, 'private_accounts'), help: 'For example: "The Town Manager texted the Select Board chair about the contract; a produced email says \'per our texts.\'"' },
        { id: 'deletionEvidence', type: 'textarea', label: 'Evidence that records were deleted or destroyed', show: s => anyIssue(s, 'deleted'), help: 'Concrete facts only: dates, who, what system, any admission, auto-delete settings, retention-schedule mismatch. Retention of public records is governed by G.L. c. 66, § 8 and the Secretary\'s retention schedules.' },
        { id: 'preservationDate', type: 'date', label: 'Date you asked them to preserve records (if you did)', optional: true, show: s => anyIssue(s, 'deleted', 'private_accounts', 'inadequate_search'), help: 'A written preservation request strengthens the case if deletion happens afterward.' },

        { id: 'n_fee', type: 'note', html: '<b>Fees</b> — the calculator in the sidebar shows the statutory maximum for your numbers.', show: s => anyIssue(s, 'fees', 'fee_waiver') },
        { id: 'feePop', type: 'select', label: 'Is it a municipality with population over 20,000?', show: s => anyIssue(s, 'fees', 'fee_waiver'), options: [['over', 'Yes, over 20,000'], ['under', 'No, 20,000 or fewer'], ['agency', 'Not a municipality: it is a state agency'], ['unknown', 'Not sure']],
          help: 'Municipalities over 20,000 people cannot charge for the first 2 hours; smaller municipalities can charge from the first hour; agencies cannot charge for the first 4 hours (§ 10(d)(ii)–(iii)). Population is set by the decennial U.S. Census, and the records access officer has the burden of providing the population data (950 CMR 32.07(2)(m)).' },
        { id: 'feeAmount', type: 'number', min: 0, step: '0.01', label: 'Total fee demanded ($)', show: s => anyIssue(s, 'fees', 'fee_waiver'), help: 'The total from their estimate or invoice.' },
        { id: 'feeHours', type: 'number', min: 0, step: '0.25', label: 'Hours of employee/vendor time charged', show: s => anyIssue(s, 'fees'), help: 'Total hours in their estimate, including search, compile, segregate, redact, and reproduce.' },
        { id: 'feeRedactHours', type: 'number', min: 0, step: '0.25', label: 'Of those, hours for redacting / segregating', show: s => anyIssue(s, 'fees'), help: 'Time spent redacting or segregating cannot be charged unless the redaction is required by law or the Supervisor approved a petition (§ 10(d)(ii)(C), (iii)(C)).' },
        { id: 'feeRate', type: 'number', min: 0, step: '0.01', label: 'Hourly rate charged ($)', show: s => anyIssue(s, 'fees'), help: 'Capped at $25/hour, and it must be the rate of the lowest-paid employee with the needed skill. A municipality may exceed $25 only with Supervisor approval.' },
        { id: 'feePages', type: 'number', min: 0, label: 'Paper pages charged', show: s => anyIssue(s, 'fees'), help: 'Standard black-and-white copies or printouts are capped at 5 cents per page, single- or double-sided (§ 10(d)(i)).' },
        { id: 'feePageRate', type: 'number', min: 0, step: '0.01', label: 'Per-page charge ($)', show: s => anyIssue(s, 'fees'), help: 'For example 0.25 if they charged 25 cents per page.' },
        { id: 'feeProblems', type: 'checks', label: 'Specific fee problems', other: true, show: s => anyIssue(s, 'fees', 'fee_waiver'), options: [
          { v: 'late', label: 'Fee charged although no timely § 10(b) response was given', help: '§ 10(e): "A records access officer shall not charge a fee for a public record unless the records access officer responded to the requestor within 10 business days under subsection (b)."' },
          { v: 'free_hours', label: 'Charged for the free hours (first 2 municipal / 4 agency)' },
          { v: 'rate', label: 'Rate above $25/hour or above the lowest-paid capable employee' },
          { v: 'redaction', label: 'Charged for redaction/segregation without Supervisor approval' },
          { v: 'itemized', label: 'No itemized, good-faith estimate', help: '§ 10(b)(viii) requires "an itemized, good faith estimate of any fees."' },
          { v: 'copies', label: 'Paper copies above 5 cents per page' },
          { v: 'electronic', label: 'Charged printing costs for records that could be emailed' },
          { v: 'waiver', label: 'Fee waiver request ignored or denied without reasons' },
          { v: 'deterrent', label: 'Fee so high it appears designed to deter the request' }
        ], help: 'Check each one that applies. Each becomes a specific allegation.' },
        { id: 'feeWaiverResult', type: 'select', label: 'What happened to your fee waiver request?', show: s => anyIssue(s, 'fee_waiver'), options: [['ignored', 'Ignored'], ['denied_no_reason', 'Denied with no reasons'], ['denied_reason', 'Denied with reasons I dispute'], ['partial', 'Partly granted']], help: 'Choose the closest.' },
        { id: 'feeBasis', type: 'textarea', label: 'Anything else about the fee', optional: true, show: s => anyIssue(s, 'fees', 'fee_waiver'), help: 'For example the public-interest basis for your waiver, or your inability to pay.' },

        { id: 'n_misc', type: 'note', html: '<b>Other problems</b>', show: s => anyIssue(s, 'format', 'purpose_identity', 'referred_elsewhere', 'retaliation', 'deficient_response') || has(s, 'issues', 'other') },
        { id: 'deficientWhich', type: 'checks', label: 'Which required parts of a § 10(b) response were missing?', show: s => anyIssue(s, 'deficient_response'), options: [
          { v: 'i', label: '(i) Confirmation of receipt' }, { v: 'ii', label: '(ii) Records not in its custody' }, { v: 'iii', label: '(iii) Who else may hold them' },
          { v: 'iv', label: '(iv) Specific exemptions and reasons for withholding' }, { v: 'v', label: '(v) Detailed statement of why more time is needed' },
          { v: 'vi', label: '(vi) A production timeframe within the legal cap' }, { v: 'vii', label: '(vii) Offer to help narrow the request' },
          { v: 'viii', label: '(viii) Itemized good-faith fee estimate' }, { v: 'ix', label: '(ix) Notice of SPR appeal and court rights' }
        ], help: 'Check each missing element of G.L. c. 66, § 10(b).' },
        { id: 'formatDetails', type: 'textarea', label: 'Format problem: what you asked for and what you got', show: s => anyIssue(s, 'format'), help: 'For example "Asked for spreadsheets in native .xlsx; received scanned printouts as non-searchable PDFs."' },
        { id: 'purposeDetails', type: 'textarea', label: 'What they demanded (reason, ID, in-person visit)', show: s => anyIssue(s, 'purpose_identity'), help: 'Quote the demand. § 10(d)(viii) bars requiring a purpose except for commercial-purpose or fee-waiver questions.' },
        { id: 'referredDetails', type: 'textarea', label: 'Where they sent you, and why you believe they hold the records', show: s => anyIssue(s, 'referred_elsewhere'), help: 'For example "Told to ask the State Police, although the town\'s own officers wrote the reports."' },
        { id: 'retaliationDetails', type: 'textarea', label: 'Retaliation or harassment facts', show: s => anyIssue(s, 'retaliation'), help: 'Facts only. The builder includes these as background; separate legal claims (for example civil rights claims) need a lawyer\'s evaluation.' },
        { id: 'otherDetails', type: 'textarea', label: 'Describe the "other" violation', show: s => has(s, 'issues', 'other'), help: 'What happened, and which requirement of the public records law you believe it breaks.' }
      ]
    },
    {
      id: 'spr', no: '6', title: 'Supervisor of Records (SPR) appeal history',
      hint: 'You do NOT have to appeal to the Supervisor before suing: § 10A(c) lets you file a civil action "notwithstanding" the SPR process. But a favorable SPR order the body ignored is powerful evidence. Need to file an SPR appeal first? Use the SPR Appeal Builder tab.',
      fields: [
        { id: 'sprStatus', type: 'select', label: 'Did you appeal to the Supervisor of Records?', req: true, options: D.SPR_STATUS, help: 'The Supervisor of Records is in the Secretary of the Commonwealth\'s Division of Public Records. Their decisions have numbers like "SPR25/2439."' },
        { id: 'sprAgainstNote', type: 'note', tone: 'notice', show: s => s.sprStatus === 'against' || s.sprStatus === 'no_decision',
          html: '<p><b>Two different court routes.</b> To challenge the Supervisor\'s own decision (or the Supervisor\'s failure to decide on time), § 10A(a) says judicial review is "only through an action in superior court seeking relief in the nature of certiorari under section 4 of chapter 249." A certiorari action generally must be filed within 60 days (G.L. c. 249, § 4).</p><p>This builder drafts the other route: a direct enforcement action against the records custodian under § 10A(c), which is available "notwithstanding" the SPR process. If you also want to challenge the Supervisor\'s ruling, talk to the Law Library or a lawyer about the certiorari deadline right away.</p>' },
        { id: 'sprAppeals', type: 'repeat', itemLabel: 'SPR appeal', label: 'Each SPR appeal', show: s => s.sprStatus && s.sprStatus !== 'none',
          help: 'Add one entry per SPR appeal number.',
          fields: [
            { id: 'number', label: 'SPR number', help: 'Format like "SPR24/1187." It is on the Supervisor\'s letters.' },
            { id: 'filed', type: 'date', label: 'Date appeal filed', help: 'The date you emailed or mailed the appeal.' },
            { id: 'decided', type: 'date', label: 'Date of determination', help: 'The date on the Supervisor\'s letter.' },
            { id: 'outcome', type: 'select', label: 'Outcome', options: [['ordered_response', 'Ordered a new/compliant response'], ['ordered_produce', 'Ordered production'], ['ordered_explain', 'Ordered explanation of search/exemptions'], ['fee_order', 'Ruled on fees'], ['closed', 'Closed because the body responded'], ['against', 'Ruled against me'], ['pending', 'Still pending']], other: true, help: 'Choose the closest. Quote the order below.' },
            { id: 'ordered', type: 'textarea', label: 'What the Supervisor ordered (quote it)', help: 'For example: "UMass is ordered to provide Mr. Levin with a response to the request, provided in a manner consistent with this order, the Public Records Law and its Regulations within ten business days." Quote the real order exactly.' },
            { id: 'deadline', type: 'date', label: 'Compliance deadline in the order', optional: true, help: 'Usually 10 business days from the determination.' },
            { id: 'compliance', type: 'select', label: 'Did the body comply?', options: [['none', 'No'], ['partial', 'Partly'], ['late', 'Yes, but late'], ['yes', 'Yes'], ['unknown', 'Unknown']], help: 'Choose the closest.' },
            { id: 'after', type: 'textarea', label: 'What happened after the order', optional: true, help: 'Dates and facts.' }
          ] }
      ]
    },
    {
      id: 'relief', no: '7', title: 'What you are asking the court to order (relief), costs, fees and punitive damages',
      hint: 'Under § 10A(c) the court has "all remedies at law or in equity." Pick what fits your case. Defaults are checked for the most common relief.',
      fields: [
        { id: 'relief', type: 'checks', label: 'Relief requested', req: true, other: true, options: [
          { v: 'declare', label: 'Declare the records public and the withholding unlawful', help: 'Declaratory judgment under G.L. c. 231A, the basis of Count II.' },
          { v: 'produce', label: 'Order production of all responsive, non-exempt records by a deadline' },
          { v: 'search', label: 'Order an adequate search, with a sworn description of how it was done', help: 'Asks the court to require an affidavit describing custodians, systems, search terms and dates searched.' },
          { v: 'index', label: 'Order a withholding/redaction log (index) with specific reasons', help: 'A list identifying each withheld item and the exemption claimed, so the court can test it. § 10(b)(iv) already requires specific reasons.' },
          { v: 'incamera', label: 'Review withheld records privately (in camera)', help: '§ 10A(d)(1)(ii) allows the court to inspect records in camera.' },
          { v: 'expedite', label: 'Expedite the case', help: '§ 10A(d)(1)(iii): the court "shall, when feasible, expedite the proceeding."' },
          { v: 'feewaive', label: 'Order the body to waive its fees', help: '§ 10A(d)(3): if fees and costs are awarded, the court "shall" order waiver of any § 10(d) fee; otherwise it "may."' },
          { v: 'preserve', label: 'Order preservation of records / stop deletion' },
          { v: 'costs', label: 'Award costs (filing fee, service fees, copying)', help: '§ 10A(d)(2) allows "reasonable attorney fees and costs." Self-represented plaintiffs can ask for costs. Whether non-lawyers can recover anything for their own time is unsettled; see the FAQ.' },
          { v: 'attyfees', label: 'Award reasonable attorney fees', help: 'There is a presumption in favor of fees and costs when the requester obtains relief by order, consent decree, or production after the complaint is filed, unless the body proves one of five exceptions (§ 10A(d)(2)). Fees are generally for work by a lawyer.' },
          { v: 'punitive', label: 'Assess punitive damages (paid to the Public Records Assistance Fund, not to you)', help: '§ 10A(d)(4): after judgment, if the body "did not act in good faith" in withholding, failing to timely furnish records, or assessing an unreasonable fee, the court may assess $1,000 to $5,000, "to be deposited into the Public Records Assistance Fund." The money goes to the state fund, not the plaintiff, but it is a real sanction and a strong statement.' }
        ], help: 'Choose all that apply. The prayer for relief is built from these.' },
        { id: 'produceDays', type: 'select', label: 'Production deadline to request', show: s => has(s, 'relief', 'produce'), options: [['10', 'Within 10 business days of the order'], ['14', 'Within 14 days'], ['30', 'Within 30 days'], ['court', 'By a date the Court sets']], help: 'Courts commonly set a short deadline once records are found to be public.' },
        { id: 'punitiveNote', type: 'note', tone: 'notice', show: s => has(s, 'relief', 'punitive'),
          html: '<p><b>Where the punitive damages go:</b> to the Public Records Assistance Fund established by G.L. c. 10, § 35DDD, <b>not to you</b>. You can still recover costs, and attorney fees if a lawyer represents you.</p><p><b>Precedent:</b> in January 2022, Worcester Superior Court Judge Janet Kenton-Walker found the City of Worcester acted in bad faith in withholding police internal-affairs records from the Telegram &amp; Gazette and assessed the $5,000 maximum, reported as the first punitive award under the 2016 law. Legal fees were later settled at $180,000 in 2023.</p>' },
        { id: 'punitiveArgs', type: 'checks', label: 'Facts showing the body did NOT act in good faith (check those you can prove)', other: true, show: s => has(s, 'relief', 'punitive'), options: [
          { v: 'ignored_spr', label: 'Ignored or defied a Supervisor of Records order' },
          { v: 'never_responded', label: 'Never responded despite repeated follow-ups' },
          { v: 'own_deadlines', label: 'Repeatedly set and missed its own production dates' },
          { v: 'boilerplate', label: 'Kept citing exemptions without explanation after being told specificity is required' },
          { v: 'barred_fee', label: 'Demanded a fee the statute prohibits (for example after no timely response)' },
          { v: 'deterrent_fee', label: 'Fee far above the legal maximum, apparently to deter the request' },
          { v: 'false_none', label: 'Claimed "no records" when records existed' },
          { v: 'destroyed', label: 'Deleted or allowed deletion of records after the request' },
          { v: 'inconsistent', label: 'Gave inconsistent or false explanations' },
          { v: 'pattern', label: 'Prior SPR determinations against the same body on the same issues', help: 'Search the SPR determinations database for the custodian\'s name and list prior SPR numbers in the box below.' },
          { v: 'singled_out', label: 'Treated my request differently from others (for example because of who I am)', help: 'All requesters must be treated the same; the requester need not give a reason for the request (SPR Guide, "The Request").' },
          { v: 'after_appeal', label: 'Produced records only after an SPR appeal or after being threatened with suit' }
        ], help: 'Punitive damages require (1) a judgment for you and (2) proof that the body "did not act in good faith." Pick facts you can prove with exhibits; each becomes a paragraph in a section about good faith.' },
        { id: 'punitiveDetails', type: 'textarea', label: 'Details and exhibit references for the good-faith facts', show: s => has(s, 'relief', 'punitive'), help: 'Add dates, prior SPR numbers, and exhibit letters. Facts, not adjectives.' },
        { id: 'reliefOtherText', type: 'textarea', label: 'Describe the other relief', show: s => has(s, 'relief', 'other'), help: 'Describe it and, if you know it, the legal basis.' }
      ]
    },
    {
      id: 'evidence', no: '8', title: 'Exhibits and evidence package',
      hint: 'Attach a PDF of every communication: your request, every email you sent and received, every portal message, the SPR appeal and determination, and a few screenshots proving receipt and the lack of response. The builder labels each exhibit, stamps page numbers, and merges them into one exhibit PDF and a ZIP package. Files never leave your computer.',
      fields: [
        { id: 'verify', type: 'check', label: 'Make it a VERIFIED complaint (sworn under the penalties of perjury)', help: 'A verification adds a statement, signed by the plaintiff, that the facts are true. Verified complaints are common in public records cases (the 2024 Saugus complaint was verified) and can support a request for quick relief. Only verify facts you know personally.' },
        { id: 'relatedActions', label: 'Related cases pending in Superior Court (case number, name, county)', optional: true, help: 'Required on the cover sheet. Leave blank if none. Include an earlier public records case about the same request or a certiorari action about the same SPR ruling.' }
      ],
      after: '<div id="evidenceMount"></div>'
    }
  ];
})();
