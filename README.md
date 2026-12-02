# 🏛️ Massachusetts Public Records Enforcement Toolkit

A free, private, browser-only toolkit for enforcing the Massachusetts Public Records Law (G.L. c. 66, §§ 10, 10A) against **any** covered government body: cities, towns, school districts, local boards and authorities, state agencies, authorities, universities, sheriffs, district attorneys and the State Police.

**Last updated December 2, 2026.**

| Page | What it does |
|---|---|
| `index.html`: **Complaint Builder** | Step-by-step questions (every field has a **?** help button, every dropdown has **Other**) that produce a Superior Court complaint under § 10A(c) as PDF, editable Word and text; a prefilled official **civil action cover sheet**; a labeled, page-stamped **exhibit binder**; and a ZIP filing package. Covers attorney/BBO modes, minors (full legal name in the caption as Massachusetts practice requires, next friend or guardian ad litem, a motion to impound specific sensitive material under Trial Court Rule VIII that keeps everything available to the court, and the parent-employee conflict of interest under G.L. c. 268A), SPR history, fee calculations, and punitive damages arguments. Fills in the county automatically from the town's name (all 351 municipalities). The ZIP also includes the motions to file with the complaint (expedite, next friend, impoundment) when they apply. |
| `spr.html`: **SPR Appeal Builder** | Petition to the Supervisor of Records (950 CMR 32.08), noncompliance letter after an ignored order (§ 10A(b)), or notice letter before suit. Required attachments, required cc to the records access officer, 90-day deadline, ready-to-send email. |
| `primer.html`: **Law Primer** | Coverage, records, requests (the *Friedman* "reasonably describes" test), deadlines with a business-day calculator, the § 10(b) response, a fee checker, every exemption, redaction, police records, texts and personal devices, the SPR, court, fees, costs and punitive damages, with a sample of 300+ SPR determinations. |
| `guide.html`: **Filing, Service & Tracking** | Personalized plan (court, e-file or in person, summons, sheriff or certified-mail service, AG service for state agencies), a live case timeline, `.ics` calendar export, and a case log. |
| `motions.html`: **Motions & Filings** | Superior Court Rule 9A explained in plain English, plus ready-to-file motions, oppositions, affidavits, proposed orders and certificates (Rule 9B service, Rule 9C conference): expedite, in camera review and index, summary judgment (with the Rule 9A(b)(5) statement of facts and an appendix), opposition to dismissal or mootness, notice of no opposition, impoundment, next friend, default, costs, continuance, reconsideration, amendment, affidavit of service, notice of appeal and stipulation of dismissal. Live deadline calculators (Rule 6(a)) and a one-click ZIP. |
| `court.html`: **Court Day** | Everything for the hearing itself: a leave-by countdown (1 hour early, or 1.5 hours if you run late) with calendar export, what to wear, the 20-item kit checklist, how the courtroom works, etiquette and what never to say, what to do when you don't understand, personalized talking points and judge questions, witnesses, objections, oral and written motions, recess, adjournment and continuance, dirty tricks and settlement, what to do if you win or lose (with appeal deadlines), affirmations, 11 customizable printables (font, size, spacing), phrase decoder, FAQ and every clerk's office contact. |
| Rehearsal packs (on the Court Day page) | Six personalized practice PDFs for friends playing the judge, opposing counsel and the organizer: seating diagram, run of show, scorecard, scripts, cross-examination, and deliberately improper moves marked with a red flag, plus an answer key. They are never included in any court package. |
| `faq.html`: **FAQ** | The questions people ask most. |

Also in this repository:

- [`LAW_LIBRARIAN_QUESTIONS.md`](LAW_LIBRARIAN_QUESTIONS.md): six short questions for the Trial Court Law Library.
- [`CASES_TO_LOOK_UP.md`](CASES_TO_LOOK_UP.md): exact docket numbers and search steps for real public records cases to use as examples.

## Privacy

There is no server and no account. Answers are saved in the browser's `localStorage`, and uploaded exhibit files (with their captions and notes) are saved in the browser's IndexedDB so they survive a reload. **Save draft file** writes one `.json` file holding every answer and every exhibit file; **Load draft file** restores all of it on any computer. Nothing is ever sent anywhere. Every document is generated on the user's device.

## Publish on GitHub Pages

1. On GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, pick the `main` branch and the `/ (root)` folder, and save.
3. The site appears at `https://<owner>.github.io/<repository>/` within a minute or two.

The repository includes `.nojekyll`, so files are served exactly as committed.

## Run it on your own computer (no internet needed)

1. Download the ZIP (on GitHub: **Code → Download ZIP**) and unzip it.
2. Double-click **`index.html`**. That's it. Every page, the cover sheet, PDFs, the exhibit binder and the ZIP package all work offline.

Your drafts are saved in that browser for that folder. If you move the folder, use **Save draft file** first and **Load draft file** afterward.

## How it is built

Plain HTML, CSS and JavaScript with no build step.

- `assets/js/data.js`: counties, courthouses, sheriffs, defendant types, exemptions, issues, Massachusetts holidays.
- `assets/js/common.js`: page chrome, help popovers, storage, business-day math.
- `assets/js/form.js`: the schema-driven form engine shared by both builders.
- `assets/js/builder-schema.js`, `complaint.js`, `outputs.js`, `plan.js`, `builder.js`: the Complaint Builder.
- `assets/js/spr.js`, `primer.js`, `spr-sample.js`, `guide.js`: the other pages.
- `assets/js/munis.js`: all 351 Massachusetts cities and towns by county (county autofill and the Guide's county finder).
- `assets/js/evstore.js`: exhibit file storage (IndexedDB) and the draft-file format.
- `assets/js/motions-lib.js`, `motions.js`: the Motions & Filings page.
- `assets/js/court.js`, `rehearsal.js`: the Court Day page and the rehearsal packs.
- `assets/forms/superior-court-civil-action-cover-sheet-SC0001.pdf`: the official cover sheet (SC0001, 02/24) that the builder fills in.
- `assets/vendor/`: [pdf-lib](https://github.com/Hopding/pdf-lib) 1.17.1 (MIT) and [JSZip](https://github.com/Stuk/jszip) 3.10.1 (MIT), with their licenses.

## Before filing anything

**You must review every document and sign your name before filing.** Do not fill in anything reserved for the court, including the civil action (docket) number, the clerk's signature, or the court seal on a summons.
