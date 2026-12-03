/* Court Day page: personalized countdown, kit, talking points, courtroom diagram, printables, clerk directory, rehearsal packs. */
(function () {
  'use strict';
  const { $, $$, esc, chrome, initHelp, store, longDate, parseISO, iso, addCalendarDays, isBusinessDay, download, slug, toast, list } = window.PR;
  const D = window.PRDATA, C = window.PRComplaint;
  chrome('court', 'Court Day', 'Walk into a Massachusetts courtroom prepared, calm and ready to win: what to wear and bring, when to arrive, how to speak, object and make motions, what to do about dirty tricks, settlement, appeals, affirmations, rehearsal packs for your friends, and printables made from your own case.');

  const s = store.get('pr-builder-v1', {});
  const ms = store.get('pr-motions-v1', {});
  const gs = store.get('pr-guide-v1', {});
  const cs = Object.assign({ hTravel: 30, hWhat: 'dismiss', kit: {} }, store.get('pr-court-v1', {}));
  const save = () => store.set('pr-court-v1', cs);
  const di = C.defInfo(s); const court = di.county ? D.COUNTIES[di.county] : null;
  const have = !!(s.plaintiffName && s.defName);
  const caption = have ? `${C.captionName(s)} v. ${s.defName}` : 'your case';
  const docket = ms.docket || gs.docket || '';
  /* Fill names into the scripts on the page. */
  if (have) {
    const me = s.isMinor ? s.nextFriendName : s.plaintiffName;
    document.querySelectorAll('.fill-mec').forEach(e => { e.textContent = me + ', '; });
    document.querySelectorAll('.fill-intro').forEach(e => { e.textContent = me + ','; });
    document.querySelectorAll('.fill-case').forEach(e => { e.textContent = caption; });
  }
  if (docket) { document.querySelectorAll('.fill-docket').forEach(e => { e.textContent = ', number ' + docket; }); document.querySelectorAll('.fill-dk').forEach(e => { e.textContent = docket; }); }
  const has = v => (s.issues || []).includes(v);
  const issueLabel = v => { const x = D.ISSUES.find(i => i.v === v); return x ? x.label : v; };
  const exLabel = v => { const x = D.EXEMPTIONS.find(e => e.v === v); return x ? x.label : v; };

  /* ---------- minor-only content ---------- */
  $$('[data-if="minor"]').forEach(el => el.classList.toggle('hidden', !s.isMinor));

  /* ---------- glance ---------- */
  $('#glanceBox').innerHTML = have ? `<dl class="kv">
      <dt>Case</dt><dd><b>${esc(caption)}</b>${docket ? ` · No. ${esc(docket)}` : ''}</dd>
      <dt>Court</dt><dd>${court ? `${esc(court.court)}, ${esc(court.addr)}` : esc((di.county || '') + ' County Superior Court')}</dd>
      ${court ? `<dt>Clerk</dt><dd>${esc(court.phone)}${court.email ? ` · <a href="mailto:${esc(court.email)}">${esc(court.email)}</a>` : ''}${court.note ? `<br><span class="opt">${esc(court.note)}</span>` : ''}</dd>` : ''}
      <dt>You</dt><dd>${esc(s.isMinor ? (s.nextFriendName || '') + ', next friend' : s.plaintiffName)}, ${['self_attorney', 'attorney_for_client', 'represented'].includes(s.repMode) ? 'with counsel ' + esc(s.attyName || '') : 'self-represented'}</dd>
      <dt>Problems</dt><dd>${esc(list((s.issues || []).map(issueLabel).map(x => x.charAt(0).toLowerCase() + x.slice(1))))}</dd>
    </dl>` : '<div class="notice"><p><b>Fill in the <a href="index.html">🏗️ Complaint Builder</a> first.</b> This page personalizes everything (talking points, printables and rehearsal packs) from your answers saved in this browser.</p></div>';

  /* ---------- hearing inputs ---------- */
  const inputs = { hDate: 'value', hTime: 'value', hTravel: 'value', hSession: 'value', hJudge: 'value', hWhat: 'value', hLate: 'checked' };
  Object.entries(inputs).forEach(([id, prop]) => { const el = $('#' + id); if (cs[id] != null) el[prop] = cs[id]; el.addEventListener('input', () => { cs[id] = el[prop]; save(); refresh(); }); el.addEventListener('change', () => { cs[id] = el[prop]; save(); refresh(); }); });

  function hearingAt() { const d = parseISO(cs.hDate); if (!d) return null; const [h, m] = (cs.hTime || '09:00').split(':').map(Number); d.setHours(h || 9, m || 0, 0, 0); return d; }
  const tfmt = d => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  function plan() {
    const h = hearingAt(); if (!h) return null;
    const early = cs.hLate ? 90 : 60; const travel = Math.max(0, +cs.hTravel || 0);
    const arrive = new Date(h.getTime() - early * 60000); const leave = new Date(arrive.getTime() - travel * 60000); const wake = new Date(leave.getTime() - 90 * 60000);
    return { h, arrive, leave, wake, early, travel };
  }
  function leaveBox() {
    const p = plan(); const el = $('#leaveBox');
    if (!p) { el.innerHTML = '<p class="opt">Enter your hearing date and time to get your personal leave-by time.</p>'; return; }
    el.innerHTML = `<p class="big">Leave home by ${tfmt(p.leave)}</p><p>Hearing <b>${longDate(p.h)} at ${tfmt(p.h)}</b>${cs.hSession ? ' · ' + esc(cs.hSession) : ''}. Arrive by <b>${tfmt(p.arrive)}</b> (${p.early === 90 ? '1½ hours early, because you said you tend to run late: pretend the hearing is at ' + tfmt(p.arrive) : '1 hour early'}). Travel ${p.travel} minutes. Wake up by about <b>${tfmt(p.wake)}</b>. Bathroom before you leave! 🚻</p>`;
  }

  /* ---------- countdown ---------- */
  function countdown() {
    const p = plan(); const box = $('#countBox');
    if (!p) { box.innerHTML = '<p class="opt">Enter your hearing date above.</p>'; return []; }
    const day = n => addCalendarDays(new Date(p.h.getFullYear(), p.h.getMonth(), p.h.getDate()), n);
    const items = [
      [day(-21), 'Confirm the date, time and session with the session clerk' + (court ? ' (' + court.phone + ')' : '') + '. Ask whether the judge has any standing order or session rules.'],
      [day(-21), 'Need an interpreter or a disability accommodation? Request it now (accommodations: at least 72 hours, ideally 10 business days, ahead).'],
      [day(-14), 'Check the docket on MassCourts for new filings. Read everything the other side filed, twice. Highlight what you must answer.'],
      [day(-10), 'Build your binder: tabs for the complaint, their answer or motion, your opposition or motion, each exhibit, your cheat sheet and notes. Make 3 copies of anything you may hand up.'],
      [day(-7), 'Rehearsal #1 with friends using the role-play packs (judge + opposing counsel). Time your opening: 2 minutes.'],
      [day(-5), 'Try on your court outfit. Fix anything that pinches, squeaks or itches.'],
      [day(-3), 'Rehearsal #2. Practice "Objection, Your Honor. Hearsay." and "Could you repeat that more slowly?" out loud until they feel normal.'],
      [day(-2), 'Print your printables: cheat sheet, talking points, objections card, exhibit index, notes sheet, affirmations.'],
      [day(-1), 'Pack the kit. Lay out clothes. Charge your phone. Check the route and parking. Read your affirmations. Go to bed early. 😴'],
      [p.wake, 'Wake up. Eat something calm. Read your 2-minute opening once.'],
      [p.leave, 'Bathroom, then leave home. 🚗'],
      [p.arrive, 'Arrive and go through security. Find the courtroom, check the list, tell the court officer you are here.'],
      [p.h, 'Hearing. Phone OFF. Stand when you speak. "Your Honor." You got this. 💪'],
      [day(1), 'Write down everything the judge said and asked. Check the docket for the decision or the next date.']
    ];
    box.innerHTML = items.map(([d, t]) => `<div class="t"><b>${d.getHours() || d.getMinutes() ? longDate(d) + ', ' + tfmt(d) : longDate(d)}</b>${esc(t)}</div>`).join('');
    return items;
  }
  $('#cIcs').addEventListener('click', () => {
    const items = countdown(); if (!items.length) { alert('Enter your hearing date first.'); return; }
    const z = n => String(n).padStart(2, '0'); const stamp = d => `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}`; const ts = d => `${stamp(d)}T${z(d.getHours())}${z(d.getMinutes())}00`;
    const ev = items.map(([d, t], i) => { const timed = d.getHours() || d.getMinutes(); const end = timed ? new Date(d.getTime() + 30 * 60000) : addCalendarDays(d, 1); return ['BEGIN:VEVENT', `UID:court-${stamp(d)}-${i}@ma-public-records-toolkit`, `DTSTAMP:${ts(new Date())}`, timed ? `DTSTART:${ts(d)}` : `DTSTART;VALUE=DATE:${stamp(d)}`, timed ? `DTEND:${ts(end)}` : `DTEND;VALUE=DATE:${stamp(end)}`, `SUMMARY:${t.slice(0, 70).replace(/[,;]/g, ' ')}`, `DESCRIPTION:${(caption + ': ' + t).replace(/[,;]/g, ' ').replace(/\n/g, ' ')}`, 'END:VEVENT'].join('\r\n'); });
    download('court-day-countdown.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MA Public Records Toolkit//Court Day//EN', ...ev, 'END:VCALENDAR'].join('\r\n'), 'text/calendar');
  });

  /* ---------- kit ---------- */
  const KIT = [
    ['phone', 'Phone, fully charged (OFF in the courtroom; never record)'], ['laptop', 'Laptop or tablet: optional, paper is safer (closed, recording off)'], ['charger', 'Charger or power bank'],
    ['water', 'Water in a spill-proof bottle (drink outside the courtroom)'], ['bar', 'A "bar" snack (granola or protein bar) for the hallway'], ['calm', 'A "calm" food: something comforting that settles your stomach (crackers, banana, mints)'],
    ['wallet', 'Wallet with photo ID, cash or card for parking and copies'], ['binder', 'Your binder: complaint, their papers, your papers, exhibits, cheat sheet (tabbed)'], ['copies', 'Copies of everything: 3 sets of anything you might hand up (you, the judge, opposing counsel)'],
    ['papers', 'Lots of extra paper: a legal pad for notes'], ['pens', '5 pens (blue or black), plus a highlighter and sticky tabs'], ['bags', 'Spill-proof storage: zip bags or a folder for papers'],
    ['tissues', 'Small pack of tissues (Kleenex)'], ['groom', 'Small makeup kit and/or a comb or brush (unless you\'re bald 😄)'], ['cleanup', 'Spill clean-up: napkins or a few wet wipes'],
    ['notice', 'The court\'s hearing notice, directions, and the clerk\'s number'], ['meds', 'Any medication, glasses, hearing aids'], ['layer', 'A sweater or extra layer (courtrooms run cold)'],
    ['print', 'Your printables: cheat sheet, talking points, objections card, notes sheet, affirmations'], ['calendar', 'A calendar (paper or memory) to schedule the next date']
  ];
  function kit() {
    $('#kitBox').innerHTML = KIT.map(([k, t]) => `<label class="check" for="kit_${k}"><input type="checkbox" id="kit_${k}" data-kit="${k}"${cs.kit[k] ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('');
    $('#kitBox').addEventListener('change', e => { const k = e.target.dataset.kit; if (k) { cs.kit[k] = e.target.checked; save(); renderPrintables(); } });
  }

  /* ---------- talking points & likely questions ---------- */
  function askText() { return cs.hWhat === 'dismiss' ? 'deny the motion to dismiss' : cs.hWhat === 'sj' ? 'enter judgment for me and order the records produced' : cs.hWhat === 'expedite' ? 'set a fast schedule and order an index of everything withheld' : 'order the records produced'; }
  function points() {
    const P = [];
    const r0 = (s.requests || [])[0] || {};
    P.push(`The ask: "Your Honor, I'm asking the Court to ${askText()}."`);
    if (r0.receivedDate) P.push(`The facts in one breath: "${s.defName} received my request on ${longDate(r0.receivedDate)}${r0.subject ? ' for ' + r0.subject.replace(/\.$/, '') : ''}. ${s.responseStatus === 'none' ? 'It never responded.' : 'Its response did not comply with the statute.'}${s.asOfDate ? ' As of ' + longDate(s.asOfDate) + ', records are still missing.' : ''}"`);
    P.push('The burden: "Every record is presumed public, and the burden is on the defendant to prove, by a preponderance of the evidence, that any record may be withheld. Section 10A(d)(1)(iv)."');
    if (has('no_response') || has('missed_deadline') || has('deficient_response')) P.push('Deadlines: "The law required a response within ten business days, section 10(a) and (b). That didn\'t happen."');
    if (has('improper_withholding') || has('improper_redaction') || has('no_exemption_explained')) P.push(`Exemptions: "They cited ${list((s.exemptionsCited || []).map(v => exLabel(v).split(':')[0])) || 'exemptions'} but never explained how each one applies to each record, as section 10(b)(iv) requires. A citation is not an explanation. I ask the Court to review the records in camera."`);
    if (has('inadequate_search') || has('no_records_claim') || has('incomplete')) P.push(`The search: "${s.existenceEvidence ? s.existenceEvidence.replace(/\.$/, '') : 'Records that should exist were never produced or accounted for'}. That shows the search was not adequate."`);
    if (has('fees')) P.push('Fees: "The fee exceeds what section 10(d) allows, and with no timely response, section 10(e) bars any fee at all."');
    if (has('private_accounts')) P.push('Personal accounts: "Records about public business are public records wherever they are kept, including personal email and phones. G.L. c. 4, § 7(26)."');
    if (has('spr_noncompliance')) P.push('Supervisor order: "The Supervisor of Records ordered compliance, and they ignored it."');
    if (cs.hWhat === 'dismiss') P.push('Against dismissal: "Section 10A(c) lets a requester sue whether or not they appealed to the Supervisor. The complaint states a claim on its face."');
    P.push('Mootness: "Producing some records after I sued doesn\'t end the case: anything still missing keeps it alive, and production after suit triggers the presumption of fees and costs, section 10A(d)(2)."');
    P.push(`Close: "For these reasons, I ask the Court to ${askText()}. Thank you, Your Honor." Then stop talking.`);
    return P;
  }
  function questions() {
    const Q = [];
    const r0 = (s.requests || [])[0] || {};
    Q.push(['When did the defendant receive your request, and how can you prove it?', r0.receivedDate ? `${longDate(r0.receivedDate)}. Proof: the exhibit showing receipt.` : '']);
    if (!s.sprStatus || s.sprStatus === 'none') Q.push(['Why didn\'t you appeal to the Supervisor of Records first?', 'Section 10A(c) lets a requester sue "whether or not" they appealed. I chose court because only a judge can order the records produced, order a search and award my costs.']);
    Q.push(['What records, exactly, are still missing?', s.missingRecords || '']);
    if (has('inadequate_search') || has('no_records_claim')) Q.push(['What evidence do you have that those records exist?', s.existenceEvidence || '']);
    (s.exemptionsCited || []).forEach(v => Q.push([`Why doesn't ${exLabel(v).split(':')[0]} apply?`, s.whyWrong || '']));
    Q.push(['They produced records. Isn\'t this moot?', 'No: records are still missing, and production after suit triggers the fee-and-cost presumption (§ 10A(d)(2)).']);
    Q.push(['Was your request specific enough for staff to find the records?', 'Yes: it named [the record type, the date range, the people or office].']);
    Q.push(['What exactly do you want me to order, and by when?', 'Production within [30] days, an index of anything withheld, and costs.']);
    Q.push(['Would you agree to a production schedule?', 'Yes, if it has firm dates, an index, and the Court keeps enforcement.']);
    if (has('fees')) Q.push(['How did you calculate the lawful fee?', 'From their own numbers using § 10(d): $25/hour cap, free hours, no redaction time, 5 cents a page.']);
    Q.push(['What costs are you asking for?', 'The filing fee, service fees, certified mail, and copies, with receipts.']);
    return Q;
  }
  $('#talkBox').innerHTML = have ? `<ol>${points().map(p => `<li>${esc(p)}</li>`).join('')}</ol><p class="hint">These update when you change your Complaint Builder answers or the "what is being heard" choice above.</p>` : '<p class="opt">Fill in the Complaint Builder to get talking points written from your case.</p>';

  /* ---------- courtroom diagram ---------- */
  $('#roomSvg').innerHTML = `<svg viewBox="0 0 420 300" role="img" aria-label="Courtroom layout: judge's bench at the front, clerk below, witness stand to one side, jury box along the side, two counsel tables facing the bench with a podium between them, and the public gallery behind the bar" style="width:100%;max-width:440px;height:auto;font:11px system-ui,sans-serif">
    <rect x="1" y="1" width="418" height="298" rx="10" fill="none" stroke="currentColor" opacity=".35"/>
    <rect x="140" y="14" width="140" height="34" rx="6" fill="var(--brand2)" opacity=".85"/><text x="210" y="35" text-anchor="middle" fill="#fff">Judge's bench 🔨</text>
    <rect x="160" y="54" width="100" height="22" rx="5" fill="var(--pale)" stroke="var(--line)"/><text x="210" y="69" text-anchor="middle" fill="currentColor">Session clerk</text>
    <rect x="292" y="20" width="70" height="30" rx="5" fill="var(--pale)" stroke="var(--line)"/><text x="327" y="39" text-anchor="middle" fill="currentColor">Witness</text>
    <rect x="14" y="40" width="56" height="140" rx="6" fill="var(--pale2)" stroke="var(--line)"/><text x="42" y="114" text-anchor="middle" fill="currentColor" transform="rotate(-90 42 110)">Jury box</text>
    <rect x="186" y="104" width="48" height="26" rx="4" fill="var(--warn-bg)" stroke="var(--warn-line)"/><text x="210" y="121" text-anchor="middle" fill="currentColor">Podium</text>
    <rect x="86" y="146" width="120" height="36" rx="6" fill="var(--good-bg)" stroke="var(--good-line)"/><text x="146" y="162" text-anchor="middle" fill="currentColor">Plaintiff (you)</text><text x="146" y="176" text-anchor="middle" fill="currentColor" opacity=".7">usual side</text>
    <rect x="232" y="146" width="120" height="36" rx="6" fill="var(--bad-bg)" stroke="var(--bad-line)"/><text x="292" y="168" text-anchor="middle" fill="currentColor">Defendant's counsel</text>
    <rect x="376" y="70" width="36" height="60" rx="5" fill="var(--pale)" stroke="var(--line)"/><text x="394" y="104" text-anchor="middle" fill="currentColor">Officer</text>
    <line x1="10" y1="206" x2="410" y2="206" stroke="currentColor" stroke-width="3" opacity=".5"/><text x="210" y="200" text-anchor="middle" fill="currentColor" opacity=".7">the bar (railing)</text>
    <rect x="30" y="222" width="360" height="64" rx="8" fill="var(--pale2)" stroke="var(--line)"/><text x="210" y="258" text-anchor="middle" fill="currentColor">Gallery: wait here until your case is called</text>
  </svg>`;

  /* ---------- affirmations ---------- */
  const AFF = ['I got this. 💪', 'You are smart. This might be scary, but you\'ve already done a mini-win by getting to this point. 🏅', 'I did the work. I know my case better than anyone in this room.', 'The law is on my side: every record is presumed public, and the burden is on them.', 'I am allowed to take my time. Pauses are power.', 'I am allowed to ask questions. Asking is strength, not weakness.', 'I speak calmly, slowly and clearly. The judge is listening.', 'I don\'t have to be perfect. I have to be prepared, and I am.', 'Whatever happens today, I stood up for the public\'s right to know. That matters.', 'I belong in this courtroom. Courts are for people like me.', 'Breathe in for four. Hold for four. Out for six. I\'m steady.', 'I already won something today: I showed up.'];
  $('#affirmBox').innerHTML = AFF.map(a => `<p class="aff">${esc(a)}</p>`).join('');

  /* ---------- phrases ---------- */
  const PH = [['All rise', 'Stand up: the judge is entering or leaving.'], ['Calling the case of…', 'Your turn. Walk to the counsel table.'], ['Counsel', 'The lawyers (and sometimes you, as a self-represented party).'], ['May it please the Court', 'A formal way some lawyers start an argument. You don\'t have to say it.'], ['Pro se / self-represented', 'Representing yourself without a lawyer.'], ['Movant / moving party', 'The side that filed the motion being heard.'], ['Under advisement', 'The judge will decide later, in writing.'], ['Sustained', 'The judge agrees with the objection.'], ['Overruled', 'The judge disagrees with the objection.'], ['Allowed / Denied', 'Massachusetts judges "allow" (grant) or "deny" motions.'], ['In camera', 'The judge reviews something privately, in chambers.'], ['Sidebar', 'A quiet conversation at the bench with the lawyers, off to the side.'], ['Proffer', 'A summary of what evidence would show.'], ['Docket', 'The official list of everything filed and every order in the case.'], ['Rule 9A package', 'The complete set of motion papers the moving party files.'], ['Summary judgment', 'Deciding the case without a trial because the key facts aren\'t disputed.'], ['Genuine issue of material fact', 'A real dispute about a fact that matters to the outcome.'], ['De novo', 'Fresh, without deference: the court decides the records question itself (§ 10A(d)(1)(ii)).'], ['Burden of proof', 'Who has to prove it. In public records cases, the government (§ 10A(d)(1)(iv)).'], ['Preponderance of the evidence', 'More likely than not.'], ['Moot', 'Nothing left for the court to decide (they will say this; it\'s usually wrong if records are missing).'], ['Stipulate / stipulation', 'Agree / a written agreement between the parties.'], ['Continuance', 'Moving a court date to later.'], ['Recess', 'A short break.'], ['Adjourn', 'End the session for the day.'], ['Exhibit', 'A document or item offered as evidence, labeled with a letter or number.'], ['Hearsay', 'An out-of-court statement offered to prove it\'s true; often not allowed.'], ['Affidavit', 'A written statement of facts signed under the pains and penalties of perjury.'], ['Impound', 'Keep specific material out of public view (the court and parties keep access).'], ['Judgment', 'The court\'s final decision, entered on a separate document (Rule 58).'], ['Notice of appeal', 'The one-page paper that starts an appeal; filed in the trial court.'], ['Your Honor', 'The only way to address the judge.']];
  $('#phraseRows').innerHTML = PH.map(([a, b]) => `<tr><th scope="row" style="width:34%">${esc(a)}</th><td>${esc(b)}</td></tr>`).join('');

  /* ---------- clerks ---------- */
  $('#clerkRows').innerHTML = Object.entries(D.COUNTIES).map(([k, c]) => `<tr${k === di.county ? ' style="background:var(--good-bg)"' : ''}><td><b>${esc(k)}</b>${k === di.county ? ' ⭐ yours' : ''}</td><td>${esc(c.court)}<br>${esc(c.addr)}${c.note ? `<br><span class="opt">${esc(c.note)}</span>` : ''}</td><td style="white-space:nowrap"><a href="tel:${esc(c.phone.replace(/[^0-9]/g, '').slice(0, 10))}">${esc(c.phone)}</a></td><td>${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : '<span class="opt">Call the clerk\'s office</span>'}</td></tr>`).join('');

  /* ---------- appeal clock ---------- */
  function appealBox() {
    const el = $('#appealBox'); const j = parseISO(ms.judgmentDate);
    const days = di.isAgency ? 60 : 30;
    if (!j) { el.innerHTML = `<p><b>Your appeal clock:</b> ${days} days from the date judgment is <b>entered on the docket</b> (${di.isAgency ? 'a state agency is a party, so 60 days' : 'municipal defendant: 30 days'}; Mass. R. App. P. 4(a)(1)). Enter the judgment date on the <a href="motions.html#doc_appeal">Motions page</a> to see exact dates here.</p>`; return; }
    const roll = d => { while (!isBusinessDay(d, di.county === 'Suffolk')) d = addCalendarDays(d, 1); return d; };
    el.innerHTML = `<p class="big">Notice of appeal due ${longDate(roll(addCalendarDays(j, days)))}</p><p>Judgment entered ${longDate(j)}. Rule 59 motion: serve by <b>${longDate(roll(addCalendarDays(j, 10)))}</b>. Error-based reconsideration (Rule 9D): serve by <b>${longDate(roll(addCalendarDays(j, 21)))}</b>. If you file a timely Rule 59 motion, the appeal period runs from the order deciding it.</p>`;
  }

  /* ---------- printables ---------- */
  const P = { font: cs.pFont || "Georgia, 'Times New Roman', serif", size: +cs.pSize || 13, lh: cs.pLh || '1.5' };
  $('#pFont').value = P.font; $('#pSize').value = P.size; $('#pLh').value = P.lh;
  function applyStyle() { const b = $('#printBox'); b.style.setProperty('--pf', P.font); b.style.setProperty('--ps', P.size + 'pt'); b.style.setProperty('--pl', P.lh); $('#pSizeOut').textContent = P.size + ' pt'; }
  [['pFont', 'font'], ['pSize', 'size'], ['pLh', 'lh']].forEach(([id, k]) => $('#' + id).addEventListener('input', e => { P[k] = id === 'pSize' ? +e.target.value : e.target.value; cs[id] = P[k]; save(); applyStyle(); }));
  let exMeta = [];
  function lab(i) { let x = ''; i += 1; while (i > 0) { const k = (i - 1) % 26; x = String.fromCharCode(65 + k) + x; i = Math.floor((i - 1) / 26); } return x; }
  const lines = n => '<div class="ruled">' + '<div></div>'.repeat(n) + '</div>';
  function printables() {
    const p = plan(); const r0 = (s.requests || [])[0] || {};
    const head = t => `<header class="ph"><b>${esc(t)}</b><span>${esc(caption)}${docket ? ' · No. ' + esc(docket) : ''}</span></header>`;
    const out = [];
    out.push(['checklist', '✅ Court Day checklist', `${head('Court Day checklist')}${p ? `<p><b>Hearing:</b> ${longDate(p.h)}, ${tfmt(p.h)}${cs.hSession ? ', ' + esc(cs.hSession) : ''}${court ? ', ' + esc(court.court) + ', ' + esc(court.addr) : ''}</p><p><b>Wake:</b> ${tfmt(p.wake)} · <b>Bathroom, then leave by:</b> ${tfmt(p.leave)} · <b>Arrive by:</b> ${tfmt(p.arrive)}</p>` : ''}<ul class="boxes">${KIT.map(([k, t]) => `<li>${cs.kit[k] ? '☑' : '☐'} ${esc(t)}</li>`).join('')}</ul><p><b>Remember:</b> phone OFF · never, ever, EVER record · "Your Honor" · stand to speak · breathe.</p>`]);
    out.push(['cheat', '📌 Case cheat sheet', `${head('Case cheat sheet')}<dl class="kv"><dt>Caption</dt><dd>${esc(caption)}</dd><dt>Docket</dt><dd>${esc(docket || 'from the clerk')}</dd><dt>Court</dt><dd>${court ? esc(court.court + ', ' + court.addr) : ''}</dd><dt>Clerk</dt><dd>${court ? esc(court.phone) : ''}</dd><dt>Judge</dt><dd>${esc(cs.hJudge || '')}</dd><dt>Opposing counsel</dt><dd>${esc([ms.oppName, ms.oppFirm, ms.oppEmail].filter(Boolean).join(' · '))}</dd><dt>Request</dt><dd>${esc(r0.subject || '')}${r0.receivedDate ? ' · received ' + longDate(r0.receivedDate) : ''}</dd><dt>Their response</dt><dd>${esc(s.responseSummary || (D.RESPONSE_STATUS.find(x => x[0] === s.responseStatus) || [, ''])[1])}</dd><dt>Problems</dt><dd>${esc(list((s.issues || []).map(issueLabel)))}</dd><dt>Missing</dt><dd>${esc(s.missingRecords || '')}</dd><dt>I want</dt><dd>${esc(list((s.relief || []).map(v => ({ declare: 'declaration', produce: 'production', search: 'adequate search', index: 'withholding index', incamera: 'in camera review', expedite: 'expedited case', feewaive: 'fee waiver', preserve: 'preservation order', costs: 'costs', attyfees: 'attorney fees', punitive: 'punitive assessment' }[v] || v))))}</dd><dt>Key law</dt><dd>§ 10(a)–(b) 10 business days · § 10(b)(iv) specific reasons · § 10A(c) sue without SPR appeal · § 10A(d)(1)(iv) burden on them · § 10A(d)(2) fees/costs presumption</dd></dl>`]);
    out.push(['talk', '🗣️ Talking points & 2-minute opening', `${head('Talking points')}<ol>${points().map(x => `<li>${esc(x)}</li>`).join('')}</ol><h4>2-minute opening (read slowly)</h4><p>"Good ${p && p.h.getHours() >= 12 ? 'afternoon' : 'morning'}, Your Honor. ${esc(s.isMinor ? s.nextFriendName + ', next friend of the plaintiff, ' + C.minorShort(s) : s.plaintiffName)}, representing myself. This is a public records case. On ${esc(longDate(r0.receivedDate) || 'the date in my complaint')}, ${esc(s.defName || 'the defendant')} received my request for ${esc((r0.subject || 'public records').replace(/\.$/, ''))}. ${s.responseStatus === 'none' ? 'It never responded.' : 'Its response did not comply with the law.'} Under section 10A(d)(1)(iv), every record is presumed public and the burden is on ${esc(s.defName || 'the defendant')} to prove otherwise. It has not. I'm asking the Court to ${cs.hWhat === 'dismiss' ? 'deny the motion to dismiss' : 'order the records produced within thirty days, with an index of anything withheld,'} and to award my costs. Thank you, Your Honor."</p>`]);
    out.push(['objections', '✋ Objections & oral motions card', `${head('Pocket card')}<p><b>Object:</b> stand · "Objection, Your Honor." · one word · stop (Superior Court Rule 8).</p><ul class="cols"><li>Hearsay</li><li>Relevance</li><li>Not in the record (Rule 9A(a)(4))</li><li>Leading</li><li>Speculation</li><li>Foundation</li><li>Asked and answered</li><li>Argumentative</li><li>Compound</li><li>Never served on me</li></ul><p><b>Ask out loud:</b></p><ul><li>"May I request a brief recess?"</li><li>"May I have a moment, Your Honor?"</li><li>"May I be heard briefly in response?"</li><li>"May I approach? / May I hand up a copy?"</li><li>"I move to strike that statement; it isn't in the record."</li><li>"I ask the Court to review the records in camera, § 10A(d)(1)(ii)."</li><li>"I respectfully move for a short continuance to respond in writing."</li><li>"I respectfully note my objection for the record."</li></ul>`]);
    out.push(['confused', '🧩 "Help me understand" + etiquette card', `${head('If I don\'t understand')}<ul><li>"I'm sorry, Your Honor, could you please repeat that?"</li><li>"Could you say that a little more slowly?"</li><li>"I'm not familiar with that term. Could you explain it?"</li><li>"May I have a moment to write that down?"</li><li>"Are you asking whether…?"</li><li>"I don't know right now. May I answer in writing within seven days?"</li></ul><h4>Etiquette</h4><ul><li>Only "Your Honor." Courteous, not flattering.</li><li>Stand to speak. Speak to the judge, not counsel.</li><li>Never interrupt. Face neutral.</li><li>Never, ever, EVER record.</li></ul>`]);
    out.push(['exhibits', '📎 Exhibit index', `${head('Exhibit index')}${exMeta.length ? `<table class="pt"><thead><tr><th>Ex.</th><th>Description</th><th>Date</th><th>3 copies?</th></tr></thead><tbody>${exMeta.map((e, i) => `<tr><td><b>${lab(i)}</b></td><td>${esc(e.desc)}</td><td>${esc(e.date ? longDate(e.date) : '')}</td><td>☐ ☐ ☐</td></tr>`).join('')}</tbody></table>` : '<p>Add exhibits in the Complaint Builder (Step 8) and they appear here.</p>'}`]);
    out.push(['notes', '📝 Hearing notes sheet', `${head('Hearing notes')}<h4>The judge asked</h4>${lines(6)}<h4>They argued</h4>${lines(6)}<h4>My answer</h4>${lines(6)}<h4>Rulings, next dates, deadlines</h4>${lines(4)}`]);
    out.push(['qa', '❔ Questions to expect (with my answers)', `${head('Questions to expect')}${questions().map(([q, a]) => `<p><b>Q: ${esc(q)}</b><br>A: ${a ? esc(a) : ''}</p>${a ? '' : lines(2)}`).join('')}`]);
    out.push(['timeline', '🗓️ My case timeline', `${head('Timeline')}<ul>${(s.requests || []).filter(r => r.receivedDate || r.sentDate).map((r, i) => `<li><b>${esc(longDate(r.sentDate || r.receivedDate))}</b>: Request ${i + 1} sent${r.receivedDate ? '; received ' + esc(longDate(r.receivedDate)) : ''}</li>`).join('')}${s.responseDate ? `<li><b>${esc(longDate(s.responseDate))}</b>: response</li>` : ''}${(s.timeline || []).filter(e => e && e.date).map(e => `<li><b>${esc(longDate(e.date))}</b>: ${esc([e.who, e.what].filter(Boolean).join(' '))}${e.exhibit ? ' (' + esc(e.exhibit) + ')' : ''}</li>`).join('')}${p ? `<li><b>${longDate(p.h)}</b>: hearing</li>` : ''}</ul>`]);
    out.push(['after', '🏁 After-hearing plan', `${head('After the hearing')}<h4>If I win 🏆</h4><ul><li>Front steps. Arms out. Hands up. <b>You took on the Man. And you WON. Let that sink in.</b></li><li>Calendar every deadline in the order.</li><li>File the Motion for Costs.</li><li>If they don't comply: motion to enforce or for contempt.</li></ul><h4>If I lose 🔁</h4><ul><li>Rule 59(e): serve within 10 days of entry of judgment.</li><li>Rule 9D reconsideration (error): within 21 days.</li><li>Notice of appeal: within ${di.isAgency ? 60 : 30} days of entry of judgment, filed with the Superior Court clerk.</li><li>New, sharper request + Supervisor of Records appeal.</li></ul>`]);
    out.push(['affirm', '💛 Affirmations card', `${head('Affirmations')}${AFF.map(a => `<p class="aff">${esc(a)}</p>`).join('')}`]);
    return out;
  }
  function renderPrintables() {
    $('#printBox').innerHTML = printables().map(([id, title, html]) => `<details class="faq pwrap" open><summary>${esc(title)} <button type="button" class="btn small" data-print="${id}">🖨️ Print this</button></summary><article class="printable" id="pr_${id}">${html}</article></details>`).join('');
    applyStyle();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-print]'); if (b) { e.preventDefault(); $$('.printable').forEach(a => a.classList.toggle('print-me', a.id === 'pr_' + b.dataset.print)); document.body.classList.add('printing'); window.print(); }
    if (e.target.id === 'pAll') { $$('.printable').forEach(a => a.classList.add('print-me')); document.body.classList.add('printing'); window.print(); }
  });
  window.addEventListener('afterprint', () => { document.body.classList.remove('printing'); $$('.printable').forEach(a => a.classList.remove('print-me')); });

  /* ---------- rehearsal packs ---------- */
  function ctx() { return { s, ms, cs, caption, docket, court, di, points: points(), questions: questions() }; }
  const R = window.PRRehearsal;
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-reh], #rehZip'); if (!b) return;
    const st = $('#rehStatus'); st.classList.remove('hidden');
    try {
      if (b.id === 'rehZip') { st.textContent = 'Building all rehearsal packs…'; const files = []; for (const k of R.KINDS) files.push({ path: R.fileName(k), data: await R.make(k, ctx()) }); files.push({ path: 'READ-ME.txt', data: R.readme(ctx()) }); download('rehearsal-packs-NOT-for-court.zip', await window.PROut.zip(files)); st.textContent = 'Rehearsal packs downloaded. Hand them to your friends without reading them. 🎭'; }
      else { const k = b.dataset.reh; st.textContent = 'Building…'; download(R.fileName(k), new Blob([await R.make(k, ctx())], { type: 'application/pdf' })); st.textContent = 'Downloaded. Don\'t peek: hand it straight to your friend. 😉'; }
    } catch (err) { st.textContent = 'Error: ' + err.message; }
  });

  /* ---------- init ---------- */
  function refresh() { leaveBox(); countdown(); renderPrintables(); }
  kit(); appealBox(); refresh(); initHelp(document.querySelector('main'));
  window.PREvidence.loadMeta().then(m => { exMeta = m || []; renderPrintables(); }).catch(() => {});
})();
