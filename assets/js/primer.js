/* Primer page: exemption table, case table, calculators, and the SPR determinations sample. */
(function () {
  'use strict';
  const { $, esc, chrome, initHelp, parseISO, longDate, addBusinessDays, store } = window.PR;
  const D = window.PRDATA;
  chrome('primer', 'Massachusetts Public Records Law Primer', 'A plain-English guide to G.L. c. 66, §§ 10 and 10A: who is covered, how to ask, deadlines, fees, every exemption, redaction, police records, texts and personal devices, the Supervisor of Records, and court enforcement, with citations you can check.');
  $('.lu').textContent = D.LAST_UPDATED;

  $('#notCovered').innerHTML = D.NOT_COVERED.map(t => `<li>${esc(t)}</li>`).join('');

  const NOTES = {
    a: 'The custodian must name the statute and explain how it applies. Common ones: CORI (G.L. c. 6, §§ 167–178), student records (G.L. c. 71, § 34D; FERPA), DV and sexual assault reports (G.L. c. 41, § 97D). Attorney General v. District Attorney for the Plymouth Dist., 484 Mass. 260 (2020) (CORI data must be de-identified, not withheld wholesale).',
    b: 'Narrow: "solely" internal personnel rules, and only to the extent proper performance of necessary governmental functions requires withholding.',
    c: 'Two clauses. First clause (personnel and medical files or information): Wakefield Teachers Ass\'n, 431 Mass. 792 (2000). Second clause (unwarranted invasion of privacy): balancing test. Public employee names and pay are public (Hastings & Sons, 374 Mass. 812 (1978)). Does not apply to records related to a law enforcement misconduct investigation (2020 amendment).',
    d: 'Only while a policy is being developed; never reasonably completed factual studies or reports. Opinion work product analyzed here: DaRosa v. City of New Bedford, 471 Mass. 446 (2015).',
    e: 'Truly personal notes not kept in the office\'s files. In Friedman (2024), the Supervisor allowed a director\'s personal (not State-issued) calendar to be withheld under (e).',
    f: 'Case-by-case showing of probable prejudice to effective law enforcement. Reinstein, 378 Mass. 281 (1979); Bougas, 371 Mass. 59 (1976); WBZ-TV4, 408 Mass. 595 (1990).',
    g: 'Only information voluntarily provided for developing governmental policy, on a promise of confidentiality.',
    h: 'Time-limited: ends when bids are opened or the award decision is made.',
    i: 'Time-limited: ends at final agreement or when related litigation ends.',
    j: 'Covers names and addresses in firearms license records.',
    l: 'Only if the test material will be used again and disclosure would compromise it.',
    n: 'Custodian\'s judgment must be reasonable and explained. PETA v. Department of Agricultural Resources, 477 Mass. 280 (2017).',
    o: 'Protects home contact information of public employees; their names, titles and pay remain public.',
    acp: 'Custodian must prove each element of the privilege. Suffolk Construction Co. v. DCAM, 449 Mass. 444 (2007). Before the Supervisor, a detailed description of each record is required (§ 10A(a)).',
    wp: 'DaRosa v. City of New Bedford, 471 Mass. 446 (2015).',
    cori: 'Custodian must explain how the specific information is CORI. SPR17/0154; SPR20/2348.',
    student: 'Champa v. Weston Public Schools, 473 Mass. 86 (2015): settlement agreements released with student identifiers redacted.',
    dv: 'Confidential by statute; police may still have to release other, non-covered records.'
  };
  $('#exTable tbody').innerHTML = D.EXEMPTIONS.filter(e => !['none_cited', 'unclear'].includes(e.v)).map(e => `<tr><td><b>${esc(e.label.split(' — ')[0])}</b><br><span class="cite">${esc(e.label.split(' — ')[1] || '')}</span></td><td>${esc(e.short.charAt(0).toUpperCase() + e.short.slice(1))}</td><td>${esc(NOTES[e.v] || 'Narrowly construed; the custodian must explain how it applies to each record.')}</td></tr>`).join('');

  const CASES = [
    ['Reinstein v. Police Comm\'r of Boston, 378 Mass. 281 (1979)', 'Exemption (f) is case-by-case; segregation of non-exempt portions; in camera review.'],
    ['Attorney General v. Assistant Comm\'r of the Real Property Dep\'t of Boston, 380 Mass. 623 (1980)', 'Exemptions are strictly and narrowly construed.'],
    ['Globe Newspaper Co. v. Boston Retirement Bd., 388 Mass. 427 (1983)', 'Presumption of access; narrow reading of the medical and personnel exemption.'],
    ['Bougas v. Chief of Police of Lexington, 371 Mass. 59 (1976)', 'Police investigatory records and exemption (f).'],
    ['Hastings & Sons Publishing Co. v. City Treasurer of Lynn, 374 Mass. 812 (1978)', 'Names and salaries of public employees are public.'],
    ['Ottaway Newspapers, Inc. v. Appeals Court, 372 Mass. 539 (1977)', 'The judiciary is not covered by the public records law.'],
    ['WBZ-TV4 v. District Attorney for the Suffolk Dist., 408 Mass. 595 (1990)', 'Exemption (f) and investigatory records.'],
    ['District Attorney for the Norfolk Dist. v. Flatley, 419 Mass. 507 (1995)', 'Custodian bears the burden of establishing an exemption.'],
    ['Lambert v. Executive Director of the Judicial Nominating Council, 425 Mass. 406 (1997)', 'The Governor\'s office is outside the definition of "agency."'],
    ['Wakefield Teachers Ass\'n v. School Comm. of Wakefield, 431 Mass. 792 (2000)', 'Disciplinary records as "personnel information" under exemption (c), first clause.'],
    ['Worcester Telegram & Gazette Corp. v. Chief of Police of Worcester, 58 Mass. App. Ct. 1 (2003)', 'Police internal affairs records are not automatically personnel files.'],
    ['Harvard Crimson, Inc. v. President & Fellows of Harvard College, 445 Mass. 745 (2006)', 'Private institutions (a private university police department) are not covered.'],
    ['Suffolk Construction Co. v. Division of Capital Asset Mgmt., 449 Mass. 444 (2007)', 'Attorney-client privilege applies to government records.'],
    ['DaRosa v. City of New Bedford, 471 Mass. 446 (2015)', 'Attorney work product analyzed through exemption (d).'],
    ['Champa v. Weston Public Schools, 473 Mass. 86 (2015)', 'Release with redaction of student-identifying information instead of withholding.'],
    ['PETA v. Department of Agricultural Resources, 477 Mass. 280 (2017)', 'Exemption (n) requires a reasonable, explained judgment by the custodian.'],
    ['Attorney General v. District Attorney for the Plymouth Dist., 484 Mass. 260 (2020)', 'Extracting existing database fields is not creating a new record; CORI requires de-identification.'],
    ['Friedman v. Division of Administrative Law Appeals, 103 Mass. App. Ct. 806 (2024)', '"Reasonably describes" test; texts on personal phones about official business; pro se requester revived two claims.'],
    ['Padmanabhan v. Executive Director of the Bd. of Registration in Medicine (SJC-13358, 2023)', 'Service on a state agency requires serving the Attorney General.']
  ];
  $('#caseTable tbody').innerHTML = CASES.map(([c, u]) => `<tr><td><i>${esc(c)}</i></td><td>${esc(u)}</td></tr>`).join('');

  /* Deadline calculator */
  const dc = () => {
    const rec = parseISO($('#dcRec').value); const out = $('#dcOut');
    if (!rec) { out.innerHTML = '<p class="opt">Pick the date the request was received.</p>'; return; }
    const suf = $('#dcSuffolk').checked, agency = $('#dcKind').value === 'a';
    const r10 = addBusinessDays(rec, 10, suf), cap = addBusinessDays(rec, agency ? 15 : 25, suf), ext = addBusinessDays(cap, agency ? 20 : 30, suf);
    const appeal = new Date(rec); appeal.setDate(appeal.getDate() + 90);
    out.innerHTML = `<dl class="kv"><dt>Written response due</dt><dd><b>${longDate(r10)}</b></dd><dt>Production cap</dt><dd><b>${longDate(cap)}</b> (${agency ? 15 : 25} business days)</dd><dt>Latest with one SPR extension</dt><dd>${longDate(ext)} (only if the Supervisor grants it)</dd><dt>SPR appeal if no response</dt><dd>by ${longDate(appeal)} (90 calendar days from the request)</dd></dl>`;
    store.set('pr-primer-dc', { rec: $('#dcRec').value, kind: $('#dcKind').value, suf });
  };
  const saved = store.get('pr-primer-dc', null);
  if (saved) { $('#dcRec').value = saved.rec || ''; $('#dcKind').value = saved.kind || 'm'; $('#dcSuffolk').checked = !!saved.suf; }
  ['dcRec', 'dcKind', 'dcSuffolk'].forEach(id => $('#' + id).addEventListener('input', dc));
  ['dcKind', 'dcSuffolk'].forEach(id => $('#' + id).addEventListener('change', dc));
  dc();

  /* Fee checker */
  const money = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fc = () => {
    const pop = $('#fcPop').value, hours = +$('#fcHours').value || 0, redact = Math.min(+$('#fcRedact').value || 0, hours), rate = +$('#fcRate').value || 25, pages = +$('#fcPages').value || 0, demand = +$('#fcDemand').value || 0, late = $('#fcLate').checked;
    const free = pop === 'agency' ? 4 : pop === 'over' ? 2 : 0; const r = Math.min(rate, 25);
    const chargeable = Math.max(0, hours - redact - free); const labor = chargeable * r; const copies = pages * 0.05;
    const max = late ? 0 : labor + copies;
    const lines = [];
    if (late) lines.push('<b>No fee may be charged:</b> there was no response within 10 business days (§ 10(e)).');
    else {
      lines.push(`Chargeable hours: ${hours} − ${redact} redaction − ${free} free = <b>${chargeable}</b>`);
      lines.push(`Labor: ${chargeable} × ${money(r)}${rate > 25 ? ' (capped from ' + money(rate) + ')' : ''} = ${money(labor)}`);
      if (pages) lines.push(`Copies: ${pages} × $0.05 = ${money(copies)}`);
    }
    out(`<p>${lines.join('<br>')}</p><p class="big">Lawful maximum: ${money(max)}</p>${demand > max + 0.005 ? `<div class="bad"><p>They asked for ${money(demand)}, which is <b>${money(demand - max)}</b> over the statutory maximum based on these numbers. Higher rates or redaction charges need Supervisor approval (§ 10(d)(iv)).</p></div>` : demand ? '<div class="good"><p>The amount asked is within the statutory maximum for these numbers. Still check that the estimate is itemized and made in good faith (§ 10(b)(viii)).</p></div>' : ''}`);
  };
  const out = h => { $('#fcOut').innerHTML = h; };
  ['fcPop', 'fcHours', 'fcRedact', 'fcRate', 'fcPages', 'fcDemand', 'fcLate'].forEach(id => { $('#' + id).addEventListener('input', fc); $('#' + id).addEventListener('change', fc); });
  fc();

  /* SPR determinations sample */
  const S = window.SPR_SAMPLE;
  if (S && S.n) {
    const pct = k => Math.round(100 * k / S.n);
    const bars = arr => arr.map(([k, v]) => `<div style="margin:6px 0"><div style="display:flex;justify-content:space-between;gap:10px;font-size:14px"><span>${esc(k)}</span><b>${v} (${pct(v)}%)</b></div><div style="height:8px;background:var(--line2);border-radius:6px;overflow:hidden"><div style="width:${pct(v)}%;height:100%;background:var(--brand2)"></div></div></div>`).join('');
    $('#sprStats').innerHTML = `<p>For this primer, <b>${S.n} Supervisor of Records determinations</b> were downloaded and read by text search (from a public mirror of the official determinations, issued ${S.years.map(y => y[0]).join(', ')}). It is a sample: the Supervisor opens thousands of appeals every year (appeal numbers run past 2,000 in a single year), and outcome labels come from the mirror's classification. Still, the pattern is clear:</p>
      <h3>Outcomes</h3>${bars(S.outcomes)}
      <h3>Who the appeals were against</h3>${bars(S.kinds)}
      <h3>What came up most</h3>${bars(S.topics)}
      <details class="faq"><summary>See all ${S.n} determinations in the sample</summary><div class="tablewrap"><table><thead><tr><th>SPR number</th><th>Custodian</th><th>Opened</th><th>Result</th></tr></thead><tbody>${S.list.map(r => `<tr><td>${esc(r.no)}${r.type && r.type !== 'Initial' ? ' <span class="cite">(' + esc(r.type) + ')</span>' : ''}</td><td>${esc(r.cust)}</td><td>${esc(r.date)}</td><td>${esc(r.outcome)}</td></tr>`).join('')}</tbody></table></div><p class="cite">Look up any of these by number at <a href="https://mapublicrecord.com" target="_blank" rel="noopener">mapublicrecord.com</a> or the official appeals status page.</p></details>
      <div class="info"><p><b>Takeaway:</b> most appeals end with the Supervisor ordering the custodian to respond again, explain its exemptions, or produce records. Orders typically give 10 business days. That makes the SPR a fast way to build a record before court.</p></div>`;
  } else $('#sprStats').innerHTML = '<p class="opt">The determinations sample did not load.</p>';
  initHelp(document);
})();
