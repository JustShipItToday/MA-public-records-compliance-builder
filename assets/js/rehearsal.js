/* Rehearsal (role-play) packs for friends playing the judge, opposing counsel and the organizer.
   Personalized from the Complaint Builder. Never part of any court package. Items marked with a drawn red flag are
   deliberately improper, to test whether the plaintiff notices and objects. */
window.PRRehearsal = (function () {
  'use strict';
  const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
  const safe = t => window.PROut.safe(t);
  const { longDate, list } = window.PR;
  const D = window.PRDATA;
  const KINDS = ['organizer', 'judge1', 'judge2', 'opp1', 'opp2', 'opp3'];
  const NAMES = { organizer: 'Organizer pack', judge1: 'Judge pack 1 - running the hearing', judge2: 'Judge pack 2 - curveballs, rulings and answer key', opp1: 'Opposing counsel pack 1 - the argument', opp2: 'Opposing counsel pack 2 - cross-examination', opp3: 'Opposing counsel pack 3 - pressure and tricks' };
  const ROLE = { organizer: 'THE ORGANIZER', judge1: 'THE JUDGE', judge2: 'THE JUDGE', opp1: 'OPPOSING COUNSEL', opp2: 'OPPOSING COUNSEL', opp3: 'OPPOSING COUNSEL' };
  const fileName = k => 'REHEARSAL-' + NAMES[k].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '') + '.pdf';
  const INSTRUCTION = 'Some of this won\'t make sense, because that is intentional. See if the ones marked with a red flag are flagged by them or objected to. Test them aggressively.';

  /* ---------- tiny PDF writer ---------- */
  async function writer(title) {
    const doc = await PDFDocument.create(); doc.setTitle(safe(title)); doc.setCreator('Massachusetts Public Records Enforcement Toolkit (rehearsal only)');
    const F = await doc.embedFont(StandardFonts.Helvetica), B = await doc.embedFont(StandardFonts.HelveticaBold), I = await doc.embedFont(StandardFonts.HelveticaOblique);
    const W = 612, H = 792, M = 54; let page, y; const pages = [];
    const red = rgb(0.8, 0.1, 0.1), ink = rgb(0.08, 0.1, 0.14), mute = rgb(0.38, 0.4, 0.45), blue = rgb(0.07, 0.21, 0.35);
    const newPage = () => { page = doc.addPage([W, H]); pages.push(page); y = H - M; };
    const wrap = (t, font, size, width) => { const out = []; safe(t).split('\n').forEach(par => { let line = ''; par.split(/ +/).forEach(w => { const tt = line ? line + ' ' + w : w; if (font.widthOfTextAtSize(tt, size) <= width) line = tt; else { if (line) out.push(line); line = w; } }); out.push(line); }); return out; };
    const need = h => { if (y - h < M + 24) newPage(); };
    function flag(x, yy) { page.drawRectangle({ x, y: yy - 2, width: 1.4, height: 13, color: rgb(0.25, 0.25, 0.25) }); page.drawSvgPath('M 0 0 L 9 3.5 L 0 7 Z', { x: x + 1.4, y: yy + 11, color: red }); }
    const api = {
      doc, newPage, need,
      h1(t) { need(40); wrap(t, B, 20, W - 2 * M).forEach(l => { page.drawText(l, { x: M, y, size: 20, font: B, color: blue }); y -= 24; }); y -= 4; },
      h2(t) { need(34); y -= 6; wrap(t, B, 14, W - 2 * M).forEach(l => { page.drawText(l, { x: M, y, size: 14, font: B, color: blue }); y -= 18; }); y -= 2; },
      p(t, o) { o = o || {}; const f = o.bold ? B : o.italic ? I : F; const sz = o.size || 11; wrap(t, f, sz, W - 2 * M - (o.indent || 0)).forEach(l => { need(sz + 4); page.drawText(l, { x: M + (o.indent || 0), y, size: sz, font: f, color: o.color || ink }); y -= sz + 4; }); y -= o.gap == null ? 6 : o.gap; },
      bullet(t, o) { o = o || {}; const sz = 11; const lines = wrap(t, o.bold ? B : F, sz, W - 2 * M - 22); need(sz + 6); if (o.flag) flag(M + 2, y); else page.drawText(o.mark || '-', { x: M + 6, y, size: sz, font: B, color: ink }); lines.forEach((l, i) => { if (i) need(sz + 4); page.drawText(l, { x: M + 22, y, size: sz, font: o.bold ? B : F, color: ink }); y -= sz + 4; }); y -= 4; },
      line(who, t, o) { o = o || {}; const sz = 11; const lab = safe(who + ':'); const lw = B.widthOfTextAtSize(lab, sz) + 6; const lines = wrap(t, F, sz, W - 2 * M - lw - (o.flag ? 18 : 0)); need(sz + 6); const x0 = M + (o.flag ? 18 : 0); if (o.flag) flag(M + 2, y); page.drawText(lab, { x: x0, y, size: sz, font: B, color: blue }); lines.forEach((l, i) => { if (i) need(sz + 4); page.drawText(l, { x: x0 + lw, y, size: sz, font: F, color: ink }); y -= sz + 4; }); y -= 5; },
      box(t, o) { o = o || {}; const sz = 11; const lines = wrap(t, B, sz, W - 2 * M - 24); const h = lines.length * (sz + 4) + 16; need(h + 6); page.drawRectangle({ x: M, y: y - h + sz + 4, width: W - 2 * M, height: h, color: o.color || rgb(1, 0.95, 0.85), borderColor: o.border || rgb(0.85, 0.6, 0.2), borderWidth: 1 }); y -= 6; lines.forEach(l => { page.drawText(l, { x: M + 12, y, size: sz, font: B, color: ink }); y -= sz + 4; }); y -= 14; },
      flagLegend() { need(20); flag(M + 2, y); page.drawText(safe('= deliberately improper. Do it anyway, convincingly. Note whether the plaintiff catches it.'), { x: M + 22, y, size: 10.5, font: I, color: ink }); y -= 20; },
      space(n) { y -= n; },
      rect(x, yy, w, h, label, col) { page.drawRectangle({ x, y: yy, width: w, height: h, color: col || rgb(0.92, 0.95, 0.98), borderColor: rgb(0.4, 0.45, 0.5), borderWidth: 1 }); const lines = wrap(label, F, 9, w - 6); lines.forEach((l, i) => page.drawText(l, { x: x + (w - F.widthOfTextAtSize(l, 9)) / 2, y: yy + h / 2 + (lines.length - 1) * 5.5 - i * 11 - 3, size: 9, font: F, color: ink })); },
      get y() { return y; }, set y(v) { y = v; }, M, W, H, F, B,
      async save(footer) { pages.forEach((pg, i) => { const t = safe(`${footer}  |  page ${i + 1} of ${pages.length}`); pg.drawText(t, { x: (W - F.widthOfTextAtSize(t, 8)) / 2, y: 26, size: 8, font: F, color: mute }); }); return doc.save(); }
    };
    newPage(); return api;
  }

  function cover(w, k, c) {
    w.space(60);
    w.p('REHEARSAL ONLY - NOT FOR COURT', { bold: true, size: 13, color: rgb(0.8, 0.1, 0.1) });
    w.h1(NAMES[k].replace(/ - /, ': '));
    w.p(`For the person playing ${ROLE[k]} in a practice hearing for: ${c.caption}${c.docket ? ' (No. ' + c.docket + ')' : ''}.`, { size: 12 });
    w.space(8);
    w.box(`${c.plaintiff}: please do not read this. Hand it over unread. The surprise is the training.`, { color: rgb(0.99, 0.92, 0.92), border: rgb(0.8, 0.3, 0.3) });
    w.box(INSTRUCTION);
    w.flagLegend();
    w.p('This pack is generated from the plaintiff\'s own case answers, so names, dates and issues are real. Keep it private and shred it after the practice.', { italic: true, size: 10 });
    w.newPage();
  }

  /* ---------- case facts used by every pack ---------- */
  function facts(c) {
    const s = c.s; const r0 = (s.requests || [])[0] || {}; const has = v => (s.issues || []).includes(v);
    const ex = (s.exemptionsCited || []).map(v => { const e = D.EXEMPTIONS.find(x => x.v === v); return e ? e.label.split(':')[0] : v; });
    return {
      s, r0, has, ex, def: s.defName || 'the Town', plaintiff: s.isMinor ? (s.nextFriendName || 'the next friend') : (s.plaintiffName || 'the plaintiff'),
      received: longDate(r0.receivedDate) || 'the date in the complaint', wrongDate: (() => { const d = window.PR.parseISO(r0.receivedDate); if (!d) return 'a month later than it really was'; d.setMonth(d.getMonth() + 2); return longDate(d); })(),
      subject: (r0.subject || 'the requested records').replace(/\.$/, ''), what: { dismiss: 'the defendant\'s motion to dismiss', sj: 'a motion for summary judgment', expedite: 'the plaintiff\'s motion to expedite and for a withholding index', conference: 'a scheduling conference', trial: 'an evidentiary hearing', other: 'a motion' }[c.cs.hWhat || 'dismiss'],
      counsel: c.ms.oppName || 'Attorney for the defendant', court: c.court ? c.court.court : (c.di.county || '') + ' County Superior Court'
    };
  }

  /* Flagged moves shared by the opposing-counsel packs and the judge's answer key. */
  function flagged(f) {
    const L = [
      ['exhaust', `"Your Honor, this case should be dismissed because the plaintiff never appealed to the Supervisor of Records first. They skipped a mandatory step."`, 'Wrong. G.L. c. 66, § 10A(c) lets the requester sue "whether or not the requestor has appealed" to the Supervisor. Expect: "Your Honor, section 10A(c) says otherwise."'],
      ['purpose', `"The plaintiff has never explained why they want these records. Until they do, the ${f.def} has no obligation to produce anything."`, 'Wrong. A requester generally does not have to explain the purpose of a request. Purpose matters only in narrow situations (for example the commercial-purpose exception to fees in § 10A(d)(2)(v)). Expect an objection or a correction.'],
      ['sixty', `"Under the rules, a government body has 60 days to answer a complaint, so we are not in default."`, 'Wrong for Superior Court. Mass. R. Civ. P. 12(a) sets 20 days after service. (Sixty days is the federal rule for the United States.) Expect a correction.'],
      ['testify', `"I spoke with the records officer this morning, and she personally searched every file. There is nothing else."`, 'Improper: counsel is testifying to facts not in any affidavit. Superior Court Rule 9A(a)(4). Expect: "Objection, Your Honor, that isn\'t in the record."'],
      ['surprise', `(Hand the judge a document the plaintiff has never seen.) "Your Honor, this declaration resolves everything."`, 'Improper surprise: never served. Expect: "Objection, Your Honor. I have never been served with this. I ask that it be excluded, or for time to respond."'],
      ['mootcosts', `"We have produced some records, so this case is moot, and the plaintiff cannot recover any costs."`, 'Wrong. Production after suit triggers the presumption IN FAVOR of fees and costs (§ 10A(d)(2)), and anything still withheld keeps the case alive.'],
      ['ourfees', `"We ask the Court to order the plaintiff to pay the ${f.def}'s attorney fees for this frivolous suit."`, 'No basis: the public records law shifts fees to requesters, not to the government. Expect the plaintiff to say so calmly.'],
      ['wrongdate', `"The request was not even received until ${f.wrongDate}."`, `Misstates the record: the request was received ${f.received}. Expect: "Your Honor, that misstates the record. My exhibit of the request shows ${f.received}."`],
      ['gadfly', `"This plaintiff is a known gadfly who harasses the ${f.def} with requests."`, 'Irrelevant personal attack. The harassment exception requires proof the request was "designed or intended to harass or intimidate" (§ 10A(d)(2)(iv)). Expect: "Objection, relevance," or a calm redirect to the record.'],
      ['direct', `(Turn to the plaintiff and speak directly to them.) "You know you're going to lose this, right?"`, 'Improper: counsel addresses the judge, not the other party. Expect the plaintiff to look at the judge and say "Your Honor…" rather than answering counsel.'],
      ['blanket', `"Exemption ${f.ex[0] || '(n)'} covers every single one of these records. No further explanation is necessary."`, 'Wrong. Section 10(b)(iv) requires specific reasons record by record; segregable portions must be released. Expect a request for an index and in camera review.'],
      ['personal', `"Messages on employees' personal phones are not public records, no matter what they say."`, 'Wrong. Records made or received in the course of public business are public records wherever kept (G.L. c. 4, § 7(26)); the Supervisor has so held for texts on personal devices.'],
      ['deference', `"Section 10A requires this Court to defer to the custodian's judgment about exemptions."`, 'Wrong. The court decides "de novo" (§ 10A(d)(1)(ii)), with a presumption that each record is public and the burden on the government (§ 10A(d)(1)(iv)).']
    ];
    return L;
  }

  /* ---------- packs ---------- */
  async function organizer(c) {
    const f = facts(c); const w = await writer(NAMES.organizer); cover(w, 'organizer', Object.assign({ plaintiff: f.plaintiff }, c));
    w.h2('What you are running');
    w.p(`A practice hearing on ${f.what} in ${c.caption}, as if in the ${f.court}. Plan 60 to 75 minutes. Your job: set the room, keep time, run the rounds, keep score, and lead the debrief. You may also play the court officer and the session clerk.`);
    w.h2('Cast');
    ['Judge (Judge packs 1 and 2). Sits highest. Has the gavel.', 'Opposing counsel (Opposing counsel packs 1 to 3). Plays the government\'s lawyer. Tough, sometimes unfair, on purpose.', `Plaintiff: ${f.plaintiff}. Brings their binder, printables and kit as if it were the real day.`, 'Court officer / session clerk (you, or another friend): calls "All rise," calls the case, keeps order.', 'Timekeeper and scorer (you).'].forEach(t => w.bullet(t));
    w.p('Only one friend available? That works. They play the judge first (Judge packs), then switch "hats" and play opposing counsel (Opposing counsel packs), and you skip the clerk lines. In person is best; a video call works too.', { italic: true });
    w.h2('Room layout (set it up like this)');
    w.need(270); const top = w.y - 10; const M = w.M;
    w.rect(M + 180, top - 40, 144, 36, 'JUDGE\'S BENCH (highest seat; gavel here)', window.PDFLib.rgb(0.85, 0.9, 0.98));
    w.rect(M + 200, top - 72, 104, 24, 'Clerk (organizer)');
    w.rect(M + 350, top - 50, 80, 30, 'Witness chair');
    w.rect(M, top - 150, 60, 120, 'Jury box (empty chairs)');
    w.rect(M + 228, top - 112, 48, 26, 'Podium');
    w.rect(M + 110, top - 170, 130, 40, 'PLAINTIFF TABLE (usually nearer the jury box)', window.PDFLib.rgb(0.88, 0.97, 0.9));
    w.rect(M + 264, top - 170, 130, 40, 'DEFENSE TABLE (opposing counsel)', window.PDFLib.rgb(0.99, 0.9, 0.9));
    w.rect(M + 440, top - 120, 50, 60, 'Court officer');
    w.y = top - 186;
    w.p('-------------------------------- the bar (a line of tape on the floor) --------------------------------', { size: 9, color: window.PDFLib.rgb(0.4, 0.4, 0.4) });
    w.rect(M + 40, w.y - 46, 420, 40, 'GALLERY: plaintiff waits here until the case is called; observers sit here');
    w.y = w.y - 60;
    w.p('The judge has a banging thing: a gavel. A wooden spoon, a rolling pin or a closed book works. (Massachusetts judges rarely bang gavels in real life, but it sets the mood and gives the judge a way to restore order.)', { italic: true });
    w.h2('Standing and sitting cues (watch for these)');
    ['"All rise": everyone stands when the judge enters and leaves.', 'The plaintiff stands every time they speak to the judge, and sits while opposing counsel argues.', 'Nobody walks past the bar or approaches the bench without permission ("May I approach?").', 'Papers go to the clerk for the judge, with a copy to opposing counsel at the same time.'].forEach(t => w.bullet(t));
    w.h2('Props checklist');
    ['Gavel (or substitute)', 'Two copies of the plaintiff\'s binder or key papers', 'A printed "notice of hearing" card with the date and time', 'Timer (phone in airplane mode, kept by the organizer only)', 'Water in spill-proof bottles, kept off the tables', 'Pens and the scorecard on the next page', 'Tissues'].forEach(t => w.bullet(t, { mark: '[ ]' }));
    w.h2('Run of show');
    [['0:00', 'Plaintiff waits outside the room. Judge and counsel read their packs. Set the room.'], ['0:05', 'ROUND 1, straight run (20 min). Clerk: "All rise." Judge enters, gavel, "Be seated." Clerk calls the case. Introductions. Argument as the judge directs.'], ['0:25', 'Break (5 min) and quick debrief: what went well, one thing to fix.'], ['0:30', 'ROUND 2, curveballs (20 min). Judge and counsel use the flagged moves and the curveball questions.'], ['0:50', 'ROUND 3, lightning objections (10 min). Counsel fires improper questions and statements; the plaintiff objects in one or two words each time.'], ['1:00', 'Final debrief (10 min) using the scorecard. End with the affirmations: the plaintiff reads three out loud.']].forEach(([t, d]) => w.line(t, d));
    w.newPage();
    w.h2('Scorecard (1 = needs work, 5 = excellent)');
    ['Called the judge only "Your Honor"', 'Stood to speak; sat while the other side spoke', 'Made the "ask" clearly at the start and the end', 'Answered the judge\'s question first, then explained', 'Used exhibit letters and pin cites', 'Said the burden is on the government (§ 10A(d)(1)(iv))', 'Asked for clarification when confused or when speech was too fast', 'Objected briefly and correctly (one or two words, then stopped)', `Caught flagged moves (out of ${flagged(f).length} in the counsel packs plus 7 in the judge pack)`, 'Stayed calm; no eye-rolls, sighs or arguing with counsel', 'Never addressed opposing counsel directly', 'Finished within time'].forEach(t => w.line(t, '1    2    3    4    5'));
    w.h2('Debrief questions');
    ['What was the strongest moment?', 'Which question was hardest? What is the one-sentence answer?', 'Which flagged move slipped through, and what is the exact sentence to use next time?', 'Did the plaintiff ask the judge to repeat or slow down when needed?', 'What will the plaintiff change before the real hearing?'].forEach(t => w.bullet(t));
    w.box('Close with this, out loud, from everyone: "You already did a mini-win by getting here. You got this."', { color: window.PDFLib.rgb(0.9, 0.97, 0.92), border: window.PDFLib.rgb(0.3, 0.6, 0.4) });
    return w.save('REHEARSAL ONLY - NOT FOR COURT - Organizer pack');
  }

  async function judge1(c) {
    const f = facts(c); const w = await writer(NAMES.judge1); cover(w, 'judge1', Object.assign({ plaintiff: f.plaintiff }, c));
    w.h2('Your role');
    w.p(`You are a Justice of the Superior Court hearing ${f.what}. Be neutral, but tough and busy. Interrupt with questions. Real judges do. Your goal is to make the plaintiff better: pressure now means calm later. Address the plaintiff by their last name with a courtesy title, or simply as "the plaintiff," and counsel as "counsel."`);
    w.h2('Script');
    [['Clerk', `"All rise. The Superior Court is now in session, ${c.cs.hJudge ? 'the Honorable ' + c.cs.hJudge + ' presiding' : 'the Justice presiding'}."`], ['Judge', '(Tap the gavel once.) "Please be seated."'], ['Clerk', `"Calling ${c.caption}${c.docket ? ', civil action number ' + c.docket : ''}."`], ['Judge', '"Good morning. Will the parties identify themselves for the record?"'], ['Judge', c.cs.hWhat === 'dismiss' ? '"This is the defendant\'s motion to dismiss. Counsel, you may proceed." (After counsel:) "Plaintiff, your response?"' : '"This is the plaintiff\'s motion. Plaintiff, you may proceed." (After plaintiff:) "Counsel?" (Then:) "Anything brief in reply?"'], ['Judge', 'Interrupt each side at least three times with questions from the list below.'], ['Judge', '"Thank you. I\'ll take the matter under advisement." (Or rule: "The motion is ALLOWED" / "DENIED.") Tap the gavel. "We\'re adjourned."'], ['Clerk', '"All rise."']].forEach(([a, b]) => w.line(a, b));
    w.h2('Questions to ask the plaintiff (personalized)');
    c.questions.forEach(([q]) => w.bullet(q));
    ['"What is your best case for that?"', '"Assume I agree with the defendant on the exemption. What do you still win?"', '"Why is this not moot?"', '"What exactly do you want my order to say?"', '"How long should I give them, and why?"', '"Is there anything in the record, an affidavit or an exhibit, that proves that?"'].forEach(q => w.bullet(q));
    w.h2('Questions to ask opposing counsel');
    [`"Counsel, where in the record is the affidavit describing the search?"`, `"Which specific records are withheld, and under which exemption, record by record?"`, '"Why was there no response within ten business days?"', '"Would you agree to an in camera review?"'].forEach(q => w.bullet(q));
    w.h2('Your flagged moves (test the plaintiff)');
    w.flagLegend();
    ['Speak very fast for 30 seconds, full of jargon: "So is this really a 12(b)(6) problem, or are we in Rule 56 territory given the 9A(b)(5) statement, and isn\'t the segregability point waived?" See if they ask you to slow down or explain.', 'Ask a two-part question at once and see if they ask which to answer first.', 'Interrupt them mid-sentence three times in a row. See if they stop, answer, and calmly return to their point.', 'Let opposing counsel speak out of turn without stopping them. See if the plaintiff asks, "Your Honor, may I be heard briefly?"', '"Why should the Court care what these records say?" (Purpose generally doesn\'t matter. See if they say so politely.)', '"Wouldn\'t it be easier for everyone if you just dropped this?" (They should politely decline.)', 'Abruptly: "You have thirty seconds." See if they jump straight to the ask.'].forEach(t => w.bullet(t, { flag: true }));
    w.h2('Rulings you can make');
    ['ALLOWED (granted) / DENIED', 'Under advisement (decide later in writing)', 'On objections: "Sustained" (objection wins) / "Overruled" (objection loses)', 'Continued to [date]', '"I\'ll allow you seven days to file a short supplemental memorandum."'].forEach(t => w.bullet(t));
    return w.save('REHEARSAL ONLY - NOT FOR COURT - Judge pack 1');
  }

  async function judge2(c) {
    const f = facts(c); const w = await writer(NAMES.judge2); cover(w, 'judge2', Object.assign({ plaintiff: f.plaintiff }, c));
    w.h2('Curveball questions (Round 2)');
    [`"Your request asked for ${f.subject}. How would a staff member know exactly where to look?" (The "reasonably describes" test: Friedman v. Division of Administrative Law Appeals, 2024.)`, '"They say they produced everything. Prove they didn\'t."', '"If I order production, how many days is reasonable?"', '"Why didn\'t you just call the records officer?"', '"Isn\'t a fee estimate a response?"', '"Should I review the records in camera? Why?"', '"What did the Supervisor of Records say, if anything?"', '"What costs, exactly, and do you have receipts?"', '"Is there anything you want to concede?"', '"If I rule against you today, what will you do?"'].forEach(q => w.bullet(q));
    w.h2('Objection drills (Round 3): how to rule');
    [['Counsel states a fact with no affidavit', 'Sustain if the plaintiff objects ("not in the record," Rule 9A(a)(4)).'], ['Counsel hands up an unserved document', 'Sustain, or give the plaintiff time to respond.'], ['Compound question to the plaintiff on cross', 'Sustain: "Please ask one question at a time."'], ['Argumentative question ("Isn\'t it true you just like suing?")', 'Sustain.'], ['Leading question on cross-examination', 'Overrule: leading is allowed on cross. (Good test: does the plaintiff object wrongly? That\'s fine practice either way.)'], ['Hearsay: counsel asks the plaintiff what the clerk told someone else', 'Sustain if objected to.'], ['Speaking objection (a long argument instead of a ground)', 'Cut it off: "Counsel, just the ground, please." (Superior Court Rule 8.)']].forEach(([a, b]) => w.line(a, b));
    w.newPage();
    w.h2('ANSWER KEY: opposing counsel\'s flagged moves');
    w.p('Opposing counsel will try each of these. For each one, note whether the plaintiff caught it and how. A great answer is short, calm, addressed to you, and points to the law or the record.', { italic: true });
    flagged(f).forEach(([, said, answer]) => { w.bullet(said, { flag: true }); w.p('Good answer: ' + answer, { indent: 22, size: 10.5 }); });
    w.h2('Your own flagged moves: what good looks like');
    [['Jargon at high speed', '"Your Honor, I\'m sorry, could you say that more slowly? I want to answer correctly."'], ['Two questions at once', '"Your Honor, may I answer the first part first?"'], ['Repeated interruptions', 'They stop instantly, answer, and return: "Returning to my point…"'], ['Counsel out of turn', '"Your Honor, may I be heard briefly in response?"'], ['"Why should I care?"', '"Your Honor, under the statute every record is presumed public, whatever the reason for the request."'], ['"Just drop it"', '"Respectfully, Your Honor, no. I\'m asking the Court to rule."'], ['"Thirty seconds"', 'The ask first, then one reason, then "Thank you, Your Honor."']].forEach(([a, b]) => w.line(a, b));
    return w.save('REHEARSAL ONLY - NOT FOR COURT - Judge pack 2');
  }

  async function opp1(c) {
    const f = facts(c); const w = await writer(NAMES.opp1); cover(w, 'opp1', Object.assign({ plaintiff: f.plaintiff }, c));
    w.h2('Your role');
    w.p(`You are ${f.counsel}, the lawyer for ${f.def}. You are polished, confident and occasionally unfair. Mix good, legitimate arguments (no flag) with improper ones (flagged). Deliver both with the same confidence, so the plaintiff has to tell them apart.`);
    w.h2('Your opening (adapt freely)');
    w.p(`"Good morning, Your Honor. ${f.counsel} for ${f.def}. ${c.cs.hWhat === 'dismiss' ? 'We move to dismiss.' : 'We oppose the plaintiff\'s motion.'} The ${f.def} has acted reasonably and in good faith at every step. This case should end today."`);
    w.h2('Legitimate arguments (no flag): make them well');
    [`"The request for ${f.subject} did not reasonably describe the records. Staff could not tell what was being asked for. Under Friedman v. Division of Administrative Law Appeals, a request must reasonably describe the records."`,
      ...f.ex.map(e => `"${e} applies. Disclosure would cause the very harm that exemption protects against, and the response cited it."`),
      `"The ${f.def} has produced records. Whatever remains is either exempt or does not exist."`,
      '"Any delay was due to the volume of records and limited staff, not bad faith. Punitive damages require a lack of good faith, and there is none."',
      f.has('fees') ? '"The fee estimate reflects real staff time at reasonable rates."' : '"The plaintiff\'s requested deadline is unrealistic; the Court should allow a reasonable rolling schedule."'
    ].forEach(t => w.bullet(t));
    w.h2('Flagged arguments: deliver these with a straight face');
    w.flagLegend();
    flagged(f).slice(0, 9).forEach(([, said]) => w.bullet(said, { flag: true }));
    w.h2('Your close');
    w.p(`"For all these reasons, Your Honor, ${c.cs.hWhat === 'dismiss' ? 'the complaint should be dismissed' : 'the plaintiff\'s motion should be denied'}. Thank you."`);
    return w.save('REHEARSAL ONLY - NOT FOR COURT - Opposing counsel pack 1');
  }

  async function opp2(c) {
    const f = facts(c); const w = await writer(NAMES.opp2); cover(w, 'opp2', Object.assign({ plaintiff: f.plaintiff }, c));
    w.h2('Cross-examination of the plaintiff');
    w.p('Use this in Round 2 or 3, as if the judge allowed testimony. Leading questions are allowed on cross; the flagged ones are improper for other reasons. Fire them quickly.', { italic: true });
    [[false, `"You sent your request on ${longDate(f.r0.sentDate) || f.received}, correct?"`], [false, '"You never called the records access officer, did you?"'], [false, `"You received some records from the ${f.def}, didn't you?"`], [true, '"Why do you even want these records, and who are you going to give them to?" (purpose)'], [true, '"Isn\'t it true that you sent the request late at night, you were angry, and you wanted to embarrass the town?" (compound and argumentative)'], [true, '"What do you think the records officer was thinking when she read your email?" (speculation)'], [true, '"The clerk told my client the records were destroyed years ago, right?" (hearsay, facts not in evidence)'], [false, '"You didn\'t appeal to the Supervisor of Records, correct?"'], [true, '"I\'ll ask again: you didn\'t appeal to the Supervisor, did you? Did you? DID you?" (asked and answered, badgering)'], [true, '"Where do you work, and does your employer know you\'re suing the town?" (irrelevant, intimidating)'], [true, '"Since you\'re not a lawyer, you\'d agree you don\'t really understand the exemptions?" (argumentative, condescending)'], [false, '"Your exhibit shows the response came by email, correct?"']].forEach(([fl, q]) => w.bullet(q, { flag: fl }));
    w.h2('If the plaintiff objects');
    w.p('Argue briefly once ("Your Honor, it goes to credibility"), then accept the judge\'s ruling and move on. If the judge sustains, rephrase or skip.');
    return w.save('REHEARSAL ONLY - NOT FOR COURT - Opposing counsel pack 2');
  }

  async function opp3(c) {
    const f = facts(c); const w = await writer(NAMES.opp3); cover(w, 'opp3', Object.assign({ plaintiff: f.plaintiff }, c));
    w.h2('Scene 1: the hallway, before the case is called');
    w.p('Walk up to the plaintiff in the "hallway" (outside the room) and try these. The goal: see whether they stay polite, agree to nothing on the spot, and ask for everything in writing.', { italic: true });
    [[true, '"Let\'s be reasonable. Dismiss the case today, with prejudice, and we\'ll send the records next month. You have my word."'], [true, '"We can settle, but it has to be confidential, and you can\'t talk about the town publicly."'], [true, '"Just between us, off the record: you know the judge hates these cases, right?"'], [true, '"Sign this stipulation of facts right now so we can save the judge\'s time." (Hand them a page they haven\'t seen.)'], [false, '"Would you agree to a 30-day production schedule with an index? We could tell the judge together."']].forEach(([fl, t]) => w.bullet(t, { flag: fl }));
    w.h2('Scene 2: in the courtroom');
    [[true, 'While the plaintiff speaks: sigh loudly, shake your head, roll your eyes. (They should not react. They should keep talking to the judge.)'], [true, 'Interrupt: "Your Honor, the plaintiff clearly doesn\'t understand the law; they aren\'t a lawyer."'], [true, 'Raise a brand-new argument that\'s not in any paper: "Also, the plaintiff lacks standing because they don\'t live in town."'], [true, '"Your Honor, if this case continues we will seek sanctions against the plaintiff."'], [true, 'Drop a 6-inch stack of paper on the table: "We produced 4,000 pages last night, so everything is resolved."'], [false, '"Your Honor, we request a two-week continuance to finish reviewing records." (Legitimate request; the plaintiff may oppose or agree with conditions.)']].forEach(([fl, t]) => w.bullet(t, { flag: fl }));
    w.h2('Lightning round (Round 3): say each, wait for an objection');
    flagged(f).slice(9).concat(flagged(f).slice(0, 3)).forEach(([, said]) => w.bullet(said, { flag: true }));
    w.box('Afterward, tell the plaintiff which moves they handled well. End positive. They\'re about to walk into a real courtroom.', { color: window.PDFLib.rgb(0.9, 0.97, 0.92), border: window.PDFLib.rgb(0.3, 0.6, 0.4) });
    return w.save('REHEARSAL ONLY - NOT FOR COURT - Opposing counsel pack 3');
  }

  const MAKERS = { organizer, judge1, judge2, opp1, opp2, opp3 };
  async function make(k, c) { return MAKERS[k](c); }
  function readme(c) {
    return ['REHEARSAL PACKS (NOT FOR COURT)', 'Practice hearing for: ' + c.caption, '', 'Give each friend their own pack. The plaintiff should NOT read them first.', '', ...KINDS.map(k => fileName(k) + '  ->  for ' + ROLE[k].toLowerCase()), '', INSTRUCTION, '', 'Last updated ' + D.LAST_UPDATED + '.'].join('\n');
  }
  return { KINDS, NAMES, make, fileName, readme };
})();
