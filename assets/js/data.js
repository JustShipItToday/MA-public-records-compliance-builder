/* Reference data used across the toolkit. Last updated December 2, 2026.
   Everything here is drawn from the statutes, rules and official sources cited in the Primer.
   Court addresses and procedures change; each one links to an official page to confirm before travel. */
window.PRDATA = (function () {
  'use strict';
  const LAST_UPDATED = 'December 2, 2026';

  // Superior Court civil clerk locations. Confirm hours/addresses with the official court locator before travelling.
  const COUNTIES = {
    Barnstable: { court: 'Barnstable County Superior Court', addr: '3195 Main Street, Barnstable, MA 02630', phone: '(508) 375-6684 (choose the civil clerk option)', email: 'barnstablesuperiorcourtclerk@jud.state.ma.us', sheriff: 'Barnstable County Sheriff\'s Office — Civil Process Division' },
    Berkshire:  { court: 'Berkshire County Superior Court', addr: '76 East Street, Pittsfield, MA 01201', phone: '(413) 499-7487', email: 'berkshire.clerksoffice@jud.state.ma.us', sheriff: 'Berkshire County Sheriff\'s Office — Civil Process Division' },
    Bristol:    { court: 'Bristol County Superior Court — New Bedford (civil)', addr: '441 County Street, 1st Floor, New Bedford, MA 02740', phone: '(508) 996-2051', email: '', note: 'New Bedford is the civil-only location for Bristol County Superior Court. The Taunton courthouse (9 Court Street) handles criminal matters.', sheriff: 'Bristol County Sheriff\'s Office — Civil Process Division' },
    Dukes:      { court: 'Dukes County Superior Court', addr: '81 Main Street, Edgartown, MA 02539', phone: '(508) 627-4668', email: 'dukes.clerksoffice@jud.state.ma.us', sheriff: 'Dukes County Sheriff\'s Office — Civil Process' },
    Essex:      { court: 'Essex County Superior Court (J. Michael Ruane Judicial Center)', addr: '56 Federal Street, Salem, MA 01970', phone: '(978) 744-5500', email: '', sheriff: 'Essex County Sheriff\'s Department — Civil Process Division' },
    Franklin:   { court: 'Franklin County Superior Court', addr: '43 Hope Street, Greenfield, MA 01301', phone: '(413) 775-7400', email: 'franklinclerksoffice@jud.state.ma.us', sheriff: 'Franklin County Sheriff\'s Office — Civil Process Division' },
    Hampden:    { court: 'Hampden County Superior Court', addr: '50 State Street, Springfield, MA 01103', phone: '(413) 735-6016', email: '', sheriff: 'Hampden County Sheriff\'s Department — Civil Process Division' },
    Hampshire:  { court: 'Hampshire County Superior Court', addr: '15 Gothic Street, Northampton, MA 01060', phone: '(413) 584-5810', email: 'hampshire.clerksoffice@jud.state.ma.us', sheriff: 'Hampshire County Sheriff\'s Office — Civil Process Division' },
    Middlesex:  { court: 'Middlesex County Superior Court', addr: '200 Trade Center, Woburn, MA 01801', phone: '(781) 939-2700', email: '', sheriff: 'Middlesex Sheriff\'s Office — Civil Process Division' },
    Nantucket:  { court: 'Nantucket County Superior Court', addr: '16 Broad Street, Nantucket, MA 02554', phone: '(508) 228-2559', email: '', sheriff: 'Nantucket County Sheriff\'s Office — Civil Process' },
    Norfolk:    { court: 'Norfolk County Superior Court', addr: '650 High Street, Dedham, MA 02026', phone: '(781) 326-1600', email: '', sheriff: 'Norfolk County Sheriff\'s Office — Civil Process Division' },
    Plymouth:   { court: 'Plymouth County Superior Court', addr: '52 Obery Street, Plymouth, MA 02360', phone: '(508) 747-8400', email: '', note: 'Plymouth County Superior Court also sits at 72 Belmont Street, Brockton (clerk and probation line (508) 583-8250), which mass.gov lists for criminal sessions. Call the Plymouth clerk to confirm where new civil complaints are accepted.', sheriff: 'Plymouth County Sheriff\'s Department — Civil Process Division' },
    Suffolk:    { court: 'Suffolk County Superior Court (Civil Clerk\'s Office)', addr: 'Suffolk County Courthouse, 3 Pemberton Square, 12th Floor, Boston, MA 02108', phone: '(617) 788-8175', email: '', sheriff: 'Suffolk County Sheriff\'s Department — Civil Process Division' },
    Worcester:  { court: 'Worcester County Superior Court', addr: '225 Main Street, Worcester, MA 01608', phone: '(508) 831-2300', email: '', sheriff: 'Worcester County Sheriff\'s Office — Civil Process Division' }
  };


  const LINKS = {
    s10: 'https://malegislature.gov/Laws/GeneralLaws/PartI/TitleX/Chapter66/Section10',
    s10A: 'https://malegislature.gov/Laws/GeneralLaws/PartI/TitleX/Chapter66/Section10A',
    s6A: 'https://malegislature.gov/Laws/GeneralLaws/PartI/TitleX/Chapter66/Section6A',
    c4s7: 'https://malegislature.gov/Laws/GeneralLaws/PartI/TitleI/Chapter4/Section7',
    c231A: 'https://malegislature.gov/Laws/GeneralLaws/PartIII/TitleIV/Chapter231A',
    c249s4: 'https://malegislature.gov/Laws/GeneralLaws/PartIII/TitleIV/Chapter249/Section4',
    c261s27A: 'https://malegislature.gov/Laws/GeneralLaws/PartIII/TitleVI/Chapter261/Section27A',
    c262s4A: 'https://malegislature.gov/Laws/GeneralLaws/PartIII/TitleVI/Chapter262/Section4A',
    c268As17: 'https://malegislature.gov/Laws/GeneralLaws/PartIV/TitleI/Chapter268A/Section17',
    c268As4: 'https://malegislature.gov/Laws/GeneralLaws/PartIV/TitleI/Chapter268A/Section4',
    cmr950: 'https://www.mass.gov/regulations/950-CMR-32-public-records-access',
    sprGuide: 'https://www.sec.state.ma.us/divisions/public-records/download/guide.pdf',
    sprAppeal: 'https://www.sec.state.ma.us/divisions/public-records/public-records-law/appealing-a-denial.htm',
    sprHome: 'https://www.sec.state.ma.us/divisions/public-records/public-records.htm',
    sprDecisions: 'https://www.sec.state.ma.us/AppealsWeb/AppealsStatus.aspx',
    sprMirror: 'https://mapublicrecord.com',
    efileInfo: 'https://www.mass.gov/info-details/efiling-in-the-superior-court',
    efile: 'https://www.efilema.com',
    efileCourts: 'http://www.efilema.com/active-courts.htm',
    so123: 'https://www.mass.gov/superior-court-rules/superior-court-standing-order-1-23-e-filing-policies-and-procedures-for-civil-actions',
    so188: 'https://www.mass.gov/superior-court-rules/superior-court-standing-order-1-88-time-standards',
    rule4: 'https://www.mass.gov/rules-of-civil-procedure/civil-procedure-rule-4-process',
    rule12: 'https://www.mass.gov/rules-of-civil-procedure/civil-procedure-rule-12-defenses-and-objections',
    rule17: 'https://www.mass.gov/rules-of-civil-procedure/civil-procedure-rule-17-parties-plaintiff-and-defendant-capacity',
    rule9A: 'https://www.mass.gov/superior-court-rules/superior-court-rule-9a-civil-motions',
    rule29: 'https://www.mass.gov/superior-court-rules/superior-court-rule-29-cover-sheet-statement-as-to-damages',
    fees: 'https://www.mass.gov/info-details/superior-court-filing-fees',
    indigency: 'https://www.mass.gov/how-to/ask-the-court-to-waive-or-pay-court-fees-and-costs',
    courtLocator: 'https://www.mass.gov/orgs/superior-court/locations',
    masscourts: 'https://www.masscourts.org',
    lawlib: 'https://www.mass.gov/orgs/trial-court-law-libraries',
    askLibrarian: 'https://www.mass.gov/info-details/ask-a-trial-court-law-librarian',
    selfHelp: 'https://www.mass.gov/topics/court-self-help',
    impound: 'https://www.mass.gov/trial-court-rules/trial-court-rule-viii-uniform-rules-on-impoundment-procedure',
    ethics: 'https://www.mass.gov/orgs/state-ethics-commission',
    ethics17: 'https://www.mass.gov/info-details/gl-c-268a-section-17-divided-loyalties-restriction-for-municipal-employees',
    coverSheetForm: 'https://www.mass.gov/info-details/superior-court-civil-action-cover-sheet',
    nefac: 'https://nefac.org/massachusetts-public-records-caselaw',
    rcfp: 'https://www.rcfp.org/open-government-guide/massachusetts/',
    aclum: 'https://www.aclum.org',
    selfHelpCivil: 'https://www.mass.gov/representing-yourself-in-a-civil-case',
    accessFairness: 'https://www.mass.gov/info-details/representing-yourself-in-a-civil-case-i-access-and-fairness',
    gettingReady: 'https://www.mass.gov/info-details/representing-yourself-in-a-civil-case-v-getting-ready-for-your-day-in-court',
    startingCase: 'https://www.mass.gov/info-details/representing-yourself-in-a-civil-case-vi-starting-a-civil-case',
    goingToTrial: 'https://www.mass.gov/info-details/representing-yourself-in-a-civil-case-viii-going-to-trial-in-a-civil-case',
    settling: 'https://www.mass.gov/info-details/representing-yourself-in-a-civil-case-x-settling-your-case',
    glossary: 'https://www.mass.gov/info-details/glossary-of-court-terms',
    ola: 'https://mass.gov/orgs/trial-court-office-of-language-access',
    olaRequest: 'https://www.mass.gov/info-details/standards-and-procedures-of-the-office-of-language-access-section-800-requesting-interpreter-services',
    adaFaq: 'https://www.mass.gov/info-details/frequently-asked-questions-about-ada-accessibility-at-the-courts',
    adaHow: 'https://www.mass.gov/info-details/how-to-request-an-ada-accommodation',
    adaForm: 'https://www.mass.gov/doc/massachusetts-trial-court-request-form-for-an-accommodation-under-the-americans-with-disabilities-act-tc0035/download',
    scRules: 'https://www.mass.gov/law-library/massachusetts-superior-court-rules',
    scRulesPdf: 'https://www.mass.gov/doc/massachusetts-superior-court-rules-and-orders/download',
    rule9ARoadMap: 'https://www.mass.gov/news/superior-court-rule-9a-road-map',
    rule9B: 'https://www.mass.gov/superior-court-rules/superior-court-rule-9b-certificates-of-service',
    scRule17: 'https://www.mass.gov/superior-court-rules/superior-court-rule-17-recording-devices',
    sjc124: 'https://www.mass.gov/supreme-judicial-court-rules/supreme-judicial-court-rule-124-protection-of-personal-identifying',
    civRules: 'https://www.mass.gov/law-library/massachusetts-rules-of-civil-procedure',
    rule5: 'https://www.mass.gov/rules-of-civil-procedure/civil-procedure-rule-5-service-and-filing-of-pleadings-and-other-papers',
    rule41: 'https://www.mass.gov/rules-of-civil-procedure/civil-procedure-rule-41-dismissal-of-actions',
    rule54: 'https://www.mass.gov/rules-of-civil-procedure/civil-procedure-rule-54-judgments-costs',
    rule55: 'https://www.mass.gov/rules-of-civil-procedure/civil-procedure-rule-55-default',
    rule58: 'https://www.mass.gov/rules-of-civil-procedure/civil-procedure-rule-58-entry-of-judgment',
    rule60: 'https://www.mass.gov/rules-of-civil-procedure/civil-procedure-rule-60-relief-from-judgment-or-order',
    mrap4: 'https://www.mass.gov/rules-of-appellate-procedure/appellate-procedure-rule-4-appeal-when-taken',
    mrapPdf: 'https://www.mass.gov/doc/massachusetts-rules-of-appellate-procedure/download',
    mrap27_1: 'https://www.mass.gov/rules-of-appellate-procedure/appellate-procedure-rule-271-further-appellate-review',
    impoundHandbook: 'https://www.mass.gov/handbook/handbook-on-trial-court-rule-viii-the-uniform-rules-of-impoundment-procedure',
    impoundRule8: 'https://www.mass.gov/trial-court-rules/uniform-rules-on-impoundment-procedure-rule-8-order-of-impoundment',
    scra: 'https://scra.dmdc.osd.mil/',
    muckrock: 'https://www.muckrock.com/place/united-states-of-america/massachusetts/'
  };

  /* Defendant types. venue: 'county' (municipality → county where located) or 'suffolk' (agency → Suffolk).
     service: Mass. R. Civ. P. 4(d)(3) for the Commonwealth/agencies; 4(d)(4) political subdivisions; 4(d)(5) authorities/boards. */
  const DEFENDANT_TYPES = [
    { v: 'town', label: 'City or town (including any town department: police, school department, DPW, select board, clerk, etc.)', kind: 'municipality', venue: 'county', service: 'r4d4',
      help: 'Departments of a city or town (police department, school department, DPW, board of health) are part of the municipality. Most complaints name the city or town itself (for example "Town of Saugus") and may also name the department that holds the records. The 2024 Saugus complaint named the Town, Saugus Public Schools and the School Committee together.' },
    { v: 'regional_school', label: 'Regional school district or regional vocational school', kind: 'municipality', venue: 'county', service: 'r4d4or5',
      help: 'The Supervisor of Records treats regional school districts as municipalities, so the municipal 25-business-day production cap and municipal fee rules apply. Venue is the county where the district is located; if the district spans counties, use the county of its central office and note the question for the clerk.' },
    { v: 'district', label: 'Fire, water, light or other special district', kind: 'municipality', venue: 'county', service: 'r4d4or5',
      help: 'Local fire districts and similar districts are treated as municipalities for public records purposes.' },
    { v: 'housing', label: 'Local housing authority or redevelopment authority', kind: 'municipality', venue: 'county', service: 'r4d5',
      help: 'The public records regulations (950 CMR 32.02) list local housing, redevelopment and similar authorities as "municipalities." Serve the chair or chief executive officer (usually the executive director) under Rule 4(d)(5).' },
    { v: 'municipal_other', label: 'Other municipal body (municipal light plant, regional consortium, council of governments, etc.)', kind: 'municipality', venue: 'county', service: 'r4d4or5',
      help: 'A consortium or combination of entities within or among political subdivisions is "deemed a municipality" under 950 CMR 32.02. If the entity is unusual, confirm the correct defendant name and its service address with the clerk.' },
    { v: 'state_agency', label: 'State agency, department, executive office, board or commission', kind: 'agency', venue: 'suffolk', service: 'r4d3',
      help: 'Any action against a state agency under § 10A(c) must be filed in Suffolk Superior Court, wherever you live. Service must be made on the Attorney General\'s Boston office AND on the agency (Rule 4(d)(3)); certified or registered mail is allowed for both.' },
    { v: 'state_university', label: 'State university, state college or community college (UMass, state universities, community colleges)', kind: 'agency', venue: 'suffolk', service: 'r4d3',
      help: 'Public colleges and universities are Commonwealth agencies for public records purposes (the Supervisor routinely decides appeals against UMass campuses). File in Suffolk; serve the Attorney General and the institution.' },
    { v: 'state_authority', label: 'Independent state authority (MBTA, Massport, MassDOT, MassHousing, Mass. Convention Center Authority, etc.)', kind: 'agency', venue: 'suffolk', service: 'r4d3and5',
      help: '"Agency" in the public records law includes any authority of the Commonwealth. File in Suffolk. Serve the Attorney General\'s office and the authority itself (its chair/chief executive officer or general counsel\'s office under Rule 4(d)(5)); serving both is the cautious approach.' },
    { v: 'sheriff', label: 'County sheriff\'s office or house of correction', kind: 'agency', venue: 'suffolk', service: 'r4d3',
      help: 'Massachusetts sheriffs\' offices became state agencies in 2009–2010 (with the exceptions of a few that were already state-run). Treat them as agencies: file in Suffolk and serve the Attorney General and the sheriff\'s office. Confirm with the clerk if unsure.' },
    { v: 'da', label: 'District Attorney\'s office', kind: 'agency', venue: 'suffolk', service: 'r4d3',
      help: 'District Attorneys\' offices are Commonwealth agencies (see Attorney General v. District Attorney for the Plymouth Dist., 484 Mass. 260 (2020)). File in Suffolk; serve the Attorney General and the DA\'s office. If your dispute is with the Attorney General\'s own office, the AG is still served under Rule 4(d)(3).' },
    { v: 'state_police', label: 'Massachusetts State Police or other state law-enforcement agency', kind: 'agency', venue: 'suffolk', service: 'r4d3',
      help: 'State Police records cases go to Suffolk Superior Court (for example, George & CPCS v. Massachusetts State Police (Suffolk Sup. Ct., fee decision January 2026)).' },
    { v: 'pension', label: 'Retirement / pension board', kind: 'municipality_or_agency', venue: 'ask', service: 'r4d5',
      help: 'Retirement systems are covered (950 CMR 32.02 includes entities that receive or expend public funds for pensions). A city or town retirement board is usually treated as municipal (county venue); the state retirement board is a state agency (Suffolk). Confirm which applies.' },
    { v: 'other', label: 'Other / not sure', kind: 'unknown', venue: 'ask', service: 'ask',
      help: 'Describe the body below. The builder will flag venue and service as items to confirm with the clerk or the Law Library before filing.' }
  ];

  const NOT_COVERED = [
    'The Legislature (House, Senate, their committees and members) is not covered by the public records law as currently written.',
    'The Governor\'s office has been treated as outside the definition of "agency" since Lambert v. Executive Director of the Judicial Nominating Council, 425 Mass. 406 (1997).',
    'The courts and judiciary are not covered (Ottaway Newspapers, Inc. v. Appeals Court, 372 Mass. 539 (1977)); court records are governed by separate court rules on public access.',
    'Private entities generally are not covered, even if they do public-facing work. See Harvard Crimson, Inc. v. President & Fellows of Harvard College, 445 Mass. 745 (2006) (private university police records).'
  ];

  // Statutory exemptions, G.L. c. 4, § 7(26), plus privileges courts have recognized.
  const EXEMPTIONS = [
    { v: 'a', label: 'Exemption (a) — exempted by statute', short: 'records specifically or by necessary implication exempted from disclosure by statute' },
    { v: 'b', label: 'Exemption (b) — internal personnel rules and practices', short: 'records related solely to internal personnel rules and practices, withheld only to the extent proper performance of necessary governmental functions requires' },
    { v: 'c', label: 'Exemption (c) — personnel/medical files; unwarranted invasion of privacy', short: 'personnel and medical files or information and other materials relating to a specifically named individual whose disclosure may constitute an unwarranted invasion of personal privacy (not applicable to records related to a law enforcement misconduct investigation)' },
    { v: 'd', label: 'Exemption (d) — deliberative process / policy development', short: 'inter-agency or intra-agency memoranda or letters relating to policy positions being developed, excluding reasonably completed factual studies or reports' },
    { v: 'e', label: 'Exemption (e) — personal notebooks of employees', short: 'notebooks and other materials prepared by an employee which are personal and not maintained as part of the files of the governmental unit' },
    { v: 'f', label: 'Exemption (f) — investigatory materials', short: 'investigatory materials necessarily compiled out of the public view by law enforcement or other investigatory officials whose disclosure would probably so prejudice effective law enforcement that disclosure would not be in the public interest' },
    { v: 'g', label: 'Exemption (g) — trade secrets voluntarily provided', short: 'trade secrets or commercial or financial information voluntarily provided for use in developing governmental policy upon a promise of confidentiality' },
    { v: 'h', label: 'Exemption (h) — bids and proposals before opening/award', short: 'proposals and bids until the time for opening or receipt has passed, and evaluation communications before a decision to negotiate or award' },
    { v: 'i', label: 'Exemption (i) — real property appraisals', short: 'appraisals of real property acquired or to be acquired until a final agreement, termination of related litigation, or expiration of the time to sue' },
    { v: 'j', label: 'Exemption (j) — firearms license names and addresses', short: 'names and addresses in firearms license applications, licenses, identification cards and sales/transfer records' },
    { v: 'l', label: 'Exemption (l) — test questions and answers', short: 'test, examination or assessment materials intended to be used again' },
    { v: 'm', label: 'Exemption (m) — hospital/health-care contracts', short: 'certain contracts for hospital or related health care services' },
    { v: 'n', label: 'Exemption (n) — security of persons, buildings, infrastructure', short: 'records relating to security or safety of persons or infrastructure whose disclosure, in the custodian\'s reasonable judgment, is likely to jeopardize public safety or cyber security' },
    { v: 'o', label: 'Exemption (o) — home address/phone of public employees', short: 'the home address, personal email address and home telephone number of certain public employees' },
    { v: 'p', label: 'Exemption (p) — family members of public employees', short: 'the name, home address, personal email and home telephone number of family members of certain public employees' },
    { v: 'q', label: 'Exemption (q) — adoption contact information', short: 'adoption contact information and indices maintained pursuant to G.L. c. 46, § 2B' },
    { v: 'r', label: 'Exemption (r) — Office of the Child Advocate', short: 'information and records acquired under G.L. c. 18C (Office of the Child Advocate)' },
    { v: 's', label: 'Exemption (s) — energy supplier trade secrets', short: 'trade secrets or confidential, competitively-sensitive or proprietary information provided in the course of activities conducted by a governmental body as an energy supplier' },
    { v: 't', label: 'Exemption (t) — retirement-system investment records (c. 32 § 20C)', short: 'statements filed under G.L. c. 32, § 20C (public retirement system investments)' },
    { v: 'u', label: 'Exemption (u) — UMass proprietary information', short: 'trade secrets or other proprietary information of the University of Massachusetts' },
    { v: 'v', label: 'Exemption (v) — Health Policy Commission', short: 'certain records of the Health Policy Commission' },
    { v: 'acp', label: 'Attorney-client privilege', short: 'the attorney-client privilege (recognized as applicable to public records in Suffolk Construction Co. v. Division of Capital Asset Management, 449 Mass. 444 (2007))' },
    { v: 'wp', label: 'Attorney work product (via Exemption (d))', short: 'attorney work product, which DaRosa v. City of New Bedford, 471 Mass. 446 (2015) analyzes under Exemption (d)' },
    { v: 'cori', label: 'CORI statute (criminal offender record information)', short: 'the Criminal Offender Record Information statute, G.L. c. 6, §§ 167–178, applied through Exemption (a)' },
    { v: 'student', label: 'Student records (G.L. c. 71, § 34D / FERPA)', short: 'student record confidentiality provisions applied through Exemption (a)' },
    { v: 'dv', label: 'Domestic violence / sexual assault report confidentiality (c. 41 § 97D)', short: 'G.L. c. 41, § 97D confidentiality of reports of rape, sexual assault and domestic abuse' },
    { v: 'none_cited', label: 'No exemption cited at all', short: 'no exemption at all' },
    { v: 'unclear', label: 'Vague reference to "exempt" or "privacy" without a specific clause', short: 'an unspecified exemption, without identifying the clause relied on' }
  ];

  // The core list of things that went wrong. Each maps to a complaint module.
  const ISSUES = [
    { v: 'no_response', label: 'No response at all within 10 business days', help: 'G.L. c. 66, § 10(b) requires a written response within 10 business days after receipt whenever the custodian will not produce everything within that time.' },
    { v: 'deficient_response', label: 'Response did not include what § 10(b) requires', help: 'The § 10(b) written response must: confirm receipt; identify records not in its custody and who may have them; identify what is withheld with specific exemptions and reasons; explain why more time is needed; give a production timeframe (agencies ≤ 15 business days, municipalities ≤ 25 business days from receipt unless you agree to longer); suggest scope changes; give an itemized good-faith fee estimate; and explain your appeal and court rights.' },
    { v: 'improper_withholding', label: 'Records withheld in full', help: 'Withholding requires a specific exemption and specific reasons why it applies (§ 10(b)(iv)). Records are presumed public and the custodian carries the burden (§ 10A(d)(1)(iv)).' },
    { v: 'improper_redaction', label: 'Over-redaction / redactions without a valid basis', help: 'Only the exempt portion may be removed; any non-exempt segregable portion must be produced (§ 10(a)).' },
    { v: 'no_exemption_explained', label: 'Exemption cited without explaining why it applies', help: 'The Supervisor regularly orders new responses where a custodian "merely cites" an exemption without explaining its application (for example SPR25/2439, Sept. 2, 2025, UMass Boston, Exemption (n)).' },
    { v: 'incomplete', label: 'Incomplete production — some records still missing', help: 'Use this when some, but not all, responsive records were provided.' },
    { v: 'never_completed', label: 'Promised production never completed / rolling production stalled', help: 'Use this when the custodian said it would produce records by a date and did not.' },
    { v: 'missed_deadline', label: 'Missed the statutory production deadline (15 / 25 business days) or an agreed date', help: 'Production deadlines in a § 10(b)(vi) response may not exceed 15 business days (agencies) or 25 business days (municipalities) after receipt unless you voluntarily agreed to a later date, or the Supervisor granted a single extension (up to 20 business days for agencies, 30 for municipalities).' },
    { v: 'inadequate_search', label: 'Inadequate search (custodians, accounts, systems or search terms left out)', help: 'Use when obvious sources were not searched: email accounts of the people involved, text messages, shared drives, databases, paper files, or personal accounts used for official business.' },
    { v: 'no_records_claim', label: '"No responsive records" despite evidence they exist', help: 'Use when the custodian says nothing exists but you have proof (a record referring to them, a meeting minute, a forwarded email, a prior production).' },
    { v: 'deleted', label: 'Records deleted, destroyed, or allowed to auto-delete', help: 'Use when evidence shows responsive records existed and were destroyed or allowed to expire, especially after your request. Retention is governed by G.L. c. 66, § 8 and the Secretary\'s retention schedules.' },
    { v: 'private_accounts', label: 'Refused to search personal email, phones or texts used for official business', help: 'Records "made or received" by public officers or employees are public records regardless of format or device. The Supervisor determined that official-business text messages on employees\' personal cell phones are public records (described in Friedman v. Division of Administrative Law Appeals, 103 Mass. App. Ct. 806 (2024)).' },
    { v: 'fees', label: 'Unlawful or excessive fee / fee estimate', help: 'Use for fees above the statutory limits, fees for redaction without Supervisor approval, fees charged when no timely § 10(b) response was given (§ 10(e)), or missing itemized estimates.' },
    { v: 'fee_waiver', label: 'Fee waiver or reduction wrongly denied or ignored', help: 'A records access officer may waive or reduce fees for public-interest disclosure or inability to pay (§ 10(d)(v)).' },
    { v: 'format', label: 'Refused electronic / searchable / requested format', help: 'Records must be provided electronically when available and, if you asked for a format, in that format to the extent feasible; otherwise in a searchable, machine-readable form (G.L. c. 66, § 6A(d)).' },
    { v: 'purpose_identity', label: 'Demanded my reason, identity or an in-person visit as a condition', help: 'A records access officer may not require the requester to state a purpose, except to decide commercial-purpose or fee-waiver questions (§ 10(d)(viii)).' },
    { v: 'spr_noncompliance', label: 'Ignored or only partly followed a Supervisor of Records order', help: 'If the custodian did not comply with an SPR order, that is strong evidence for the court and for punitive-damage arguments.' },
    { v: 'referred_elsewhere', label: 'Told me "ask another office" for records it actually holds', help: '§ 10(b)(ii)–(iii) only allows the custodian to point you elsewhere for records not in its possession, custody or control.' },
    { v: 'retaliation', label: 'Harassment or retaliation connected to my request', help: 'Describe facts only. Retaliation claims may require separate legal theories (for example, civil rights claims) that this builder does not draft; consult counsel.' },
    { v: 'other', label: 'Other violation (describe)', help: 'Describe what happened and what part of the law you believe it violates.' }
  ];

  const RESPONSE_STATUS = [
    ['none', 'No response at all'],
    ['auto_ack', 'Automatic portal/email acknowledgment only'],
    ['ack_only', 'Human acknowledgment only (no substance)'],
    ['partial', 'Partial records with some explanation'],
    ['full_denial', 'Full denial'],
    ['fee_estimate', 'Fee estimate only'],
    ['extension', 'Said it needs more time'],
    ['complete_claimed', 'Claimed full production'],
    ['late_response', 'Responded, but after 10 business days'],
    ['other', 'Other']
  ];

  const DELIVERY = [
    ['email', 'Email to the posted records-access email address'],
    ['portal', 'Online records portal (NextRequest, GovQA, JustFOIA, etc.)'],
    ['mail', 'First-class mail to the records access officer'],
    ['certified', 'Certified mail'],
    ['hand', 'Hand delivery'],
    ['muckrock', 'Through MuckRock'],
    ['other', 'Other']
  ];

  const SPR_STATUS = [
    ['none', 'I did not appeal to the Supervisor of Records'],
    ['pending', 'Appeal pending'],
    ['ordered', 'Supervisor ordered the custodian to respond / produce / explain'],
    ['partial', 'Partly in my favor'],
    ['closed_admin', 'Administratively closed (for example, after the custodian responded)'],
    ['against', 'Supervisor ruled against me'],
    ['no_decision', 'No decision within 10 business days'],
    ['multiple', 'Multiple appeals (describe each below)']
  ];

  const EVIDENCE_CATEGORIES = [
    'Original request', 'Proof of delivery / receipt', 'Portal screenshot', 'Proof of no response (sent folder / portal status)', 'Custodian response', 'Fee estimate or invoice', 'Follow-up correspondence', 'Records produced (sample)', 'Redacted record', 'Evidence records exist', 'SPR appeal petition', 'SPR determination / order', 'Post-SPR correspondence', 'Retention schedule / policy', 'Chronology', 'Other'
  ];

  // Massachusetts legal holidays used for estimating business days (G.L. c. 4, § 7, cl. 18; Suffolk-only holidays optional).
  function nthWeekday(y, m, wd, n) { const d = new Date(y, m, 1); let c = 0; while (true) { if (d.getDay() === wd) { c++; if (c === n) return new Date(d); } d.setDate(d.getDate() + 1); } }
  function lastWeekday(y, m, wd) { const d = new Date(y, m + 1, 0); while (d.getDay() !== wd) d.setDate(d.getDate() - 1); return d; }
  function holidays(year, suffolk) {
    const list = [
      ['New Year\'s Day', new Date(year, 0, 1)],
      ['Martin Luther King Jr. Day', nthWeekday(year, 0, 1, 3)],
      ['Washington\'s Birthday', nthWeekday(year, 1, 1, 3)],
      ['Patriots\' Day', nthWeekday(year, 3, 1, 3)],
      ['Memorial Day', lastWeekday(year, 4, 1)],
      ['Juneteenth', new Date(year, 5, 19)],
      ['Independence Day', new Date(year, 6, 4)],
      ['Labor Day', nthWeekday(year, 8, 1, 1)],
      ['Columbus Day / Indigenous Peoples\' Day', nthWeekday(year, 9, 1, 2)],
      ['Veterans Day', new Date(year, 10, 11)],
      ['Thanksgiving Day', nthWeekday(year, 10, 4, 4)],
      ['Christmas Day', new Date(year, 11, 25)]
    ];
    if (suffolk) { list.push(['Evacuation Day (Suffolk County)', new Date(year, 2, 17)]); list.push(['Bunker Hill Day (Suffolk County)', new Date(year, 5, 17)]); }
    // A holiday falling on Sunday is observed the following Monday.
    return list.map(([n, d]) => { const o = new Date(d); if (o.getDay() === 0) o.setDate(o.getDate() + 1); return [n, o]; });
  }

  /* Town or city name -> county, using the full list of 351 municipalities in munis.js. Matches the longest name, so
     "West Springfield" is not mistaken for "Springfield". */
  function countyOf(text) {
    const M = window.PRMUNIS; if (!M || !text) return null;
    const t = ' ' + String(text).toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    let best = null;
    Object.keys(M).forEach(county => M[county].forEach(raw => { const town = raw.replace('*', ''); const k = ' ' + town.toLowerCase() + ' '; if (t.includes(k) && (!best || town.length > best.town.length)) best = { town, county, city: raw.endsWith('*') }; }));
    return best;
  }
  return { countyOf, LAST_UPDATED, COUNTIES, LINKS, DEFENDANT_TYPES, NOT_COVERED, EXEMPTIONS, ISSUES, RESPONSE_STATUS, DELIVERY, SPR_STATUS, EVIDENCE_CATEGORIES, holidays };
})();
