# 🏛️ Massachusetts Public Records Enforcement Toolkit

A free, private, browser-only toolkit for enforcing the Massachusetts Public Records Law (G.L. c. 66, §§ 10, 10A) against **any** covered government body: cities, towns, school districts, local boards and authorities, state agencies, authorities, universities, sheriffs, district attorneys and the State Police.

**Last updated December 2, 2026.**

| Page | What it does |
|---|---|
| `index.html`: **Complaint Builder** | Step-by-step questions (every field has a **?** help button, every dropdown has **Other**) that produce a Superior Court complaint under § 10A(c) as PDF, editable Word and text; a prefilled official **civil action cover sheet**; a labeled, page-stamped **exhibit binder**; and a ZIP filing package. Covers attorney/BBO modes, minors (next friend, guardian ad litem, impoundment, parent-employee conflict of interest under G.L. c. 268A), SPR history, fee calculations, and punitive damages arguments. |
| `spr.html`: **SPR Appeal Builder** | Petition to the Supervisor of Records (950 CMR 32.08), noncompliance letter after an ignored order (§ 10A(b)), or notice letter before suit. Required attachments, required cc to the records access officer, 90-day deadline, ready-to-send email. |
| `primer.html`: **Law Primer** | Coverage, records, requests (the *Friedman* "reasonably describes" test), deadlines with a business-day calculator, the § 10(b) response, a fee checker, every exemption, redaction, police records, texts and personal devices, the SPR, court, fees, costs and punitive damages, with a sample of 300+ SPR determinations. |
| `guide.html`: **Filing, Service & Tracking** | Personalized plan (court, e-file or in person, summons, sheriff or certified-mail service, AG service for state agencies), a live case timeline, `.ics` calendar export, and a case log. |
| `faq.html`: **FAQ** | The questions people ask most. |

Also in this repository:

- [`LAW_LIBRARIAN_QUESTIONS.md`](LAW_LIBRARIAN_QUESTIONS.md): six short questions for the Trial Court Law Library.
- [`CASES_TO_LOOK_UP.md`](CASES_TO_LOOK_UP.md): exact docket numbers and search steps for real public records cases to use as examples.

## Privacy

There is no server and no account. Answers are saved in the browser's `localStorage`; uploaded exhibit files stay in memory and are never sent anywhere. Every document is generated on the user's device.

## Publish on GitHub Pages

1. On GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, pick the branch and the `/ (root)` folder, and save.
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
- `assets/forms/superior-court-civil-action-cover-sheet-SC0001.pdf`: the official cover sheet (SC0001, 02/24) that the builder fills in.
- `assets/vendor/`: [pdf-lib](https://github.com/Hopding/pdf-lib) 1.17.1 (MIT) and [JSZip](https://github.com/Stuk/jszip) 3.10.1 (MIT), with their licenses.

## Before filing anything

**You must review every document and sign your name before filing.** Do not fill in anything reserved for the court, including the civil action (docket) number, the clerk's signature, or the court seal on a summons.
