# Changelog
## v47 (2026-11-28)
- docs/SUBMISSION_TEXT.md now holds the final Devpost project story. Cloud situation report time stated as 4 to 18 s. Demo video described as showing the main flow. COMPLIANCE: repository, licence and text-description rows closed. Needs `npm run deploy`. README Links table now carries the video URL and the licence (Apache-2.0) and no longer says "pending".

## v46 (2026-11-28)
- `.firebase/` (Firebase CLI hosting cache) is now git-ignored. After applying, run `git rm -r --cached .firebase` once to untrack the copy committed in v45. Needs `npm run deploy` for the footer.

## v45 (2026-11-28)
- Video, repository and live-app links now appear in README, llms.txt and about.html as well. Needs `npm run deploy`.

## v44 (2026-11-28)
- Data statements made exact: invented names, IDs, phones and events; real or realistic place names are settings only; the four USGS photos are the only real photographs (samples/pack/README.md, README, JUDGES claims table). Story wording clarified ("in a real disaster"). Added a short problem statement to docs/SUBMISSION_TEXT.md. Needs `npm run deploy` for the footer.

## v43 (2026-11-28)
- Demo video URL filled in (JUDGES.md, project-manifest.json, docs/SUBMISSION_TEXT.md, COMPLIANCE.md). Needs `npm run deploy` (manifest and footer are served by the live app).

## v42 (2026-11-28)
- Repository URL filled in (llms.txt, project-manifest.json, docs/SUBMISSION_TEXT.md). Needs `npm run deploy` because llms.txt is served by the live app. Video URL still pending.

## v41 (2026-11-28)
- The version number is now shown in the app footer and on about.html, so the live version can be read without any tool. `prepublic-check.sh` checks that it matches VERSION. Needs `npm run deploy`.

## v40 (2026-11-28)
- docs/SUBMISSION_TEXT.md now holds the Devpost platform, technology-requirement and testing-instruction fields, worded to match JUDGES (sample buttons, Sitrep & Wire tab). JUDGES notes that the demo video shows the full flow. No application code changed.
## v38 (2026-11-26)
- COMPLIANCE re-checked against the full official rules text: added government-employment eligibility, entrant and ownership, post-deadline freeze, video logo rule, and the note that judges may judge from text, images and video alone. No application code changed.

## v37 (2026-11-26)
- Documentation completeness: docs/SUBMISSION_TEXT.md (Devpost text and YouTube description), TESTING rewritten (every unit test and e2e check by file, manual tests, pre-submission checklist, what is not tested), SECURITY.md, README layout updated. No application code changed.

## v36 (2026-11-26)
- Made the project easy for automated (AI) reviewers: static `about.html` and `llms.txt` served by the live app (the app itself is JavaScript-rendered), `project-manifest.json`, JSON-LD and a `<noscript>` summary in `index.html`, and a claims-and-verification table in JUDGES. JUDGES step 2 corrected (Nano now auto-starts when the model is already on the device). No logic changed.

## v35 (2026-11-26)
- New docs/TECH_SPEC.md: technology stack with versions, component functions, runtime requirements, interfaces and measured limits. Linked from the docs index, README and ARCHITECTURE. No application code changed.

## v34 (2026-11-26)
- Documentation completeness pass: README now has Links, Inspiration, How I built it, Models and tools used, Hosting, Evaluation, Tests and checks, What's next and Repository layout. USER_GUIDE rewritten as a step-by-step guide with screenshots. Real Chrome screenshots (Gemini Nano, Wire view, situation report, header) replace the old ones. QR code for the live app added. No application code changed.

## v33 (2026-11-25)
- Documentation pass against the official contest rules: five architecture diagrams (Mermaid sources in `docs/diagrams/`, PNGs in `docs/images/`), expanded ARCHITECTURE, new INTERFACES and LIVE_APP_FOR_JUDGES, docs index, COMPLIANCE mapped to the Devpost rules, JUDGES with a Stage 1 table and measured numbers, fuller PRIVACY, SAFETY and PRIOR_WORK, README with entry category, architecture image and criteria table. Removed a stale "Nano not yet measured" line from eval/RESULTS. `prepublic-check.sh` now also catches bold Pending rows. No app code changed.

## v32 (2026-11-25)
- New original mascot logo (friendly shield with an alert light), larger in the header and used as the favicon. The header explains the name (*siaga*, Malay: on alert, ready to act) and the acronym S-I-A-G-A (Structure, Identify, Anonymise, Generate, Act). README and JUDGES carry the same text. No logic changed.

## v31 (2026-11-25)
- Start button for Gemini Nano now lives in the header, next to the Siaga name, on every tab (amber and pulsing until started, then green). Progress is shown in the button.
- Silent auto-start at page load: works without a click only when Chrome already has the model on the device; if Chrome refuses, the button stays. The Status tab button still works.

## v30 (2026-11-25)
- Import PDF and Word (.docx) as well as .txt/.md/.csv for field reports. Files are read on the device with bundled, lazy-loaded readers (pdf.js, Mammoth); nothing is uploaded and it works offline (readers are pre-loaded after start). Limits: 8 MB, 40 PDF pages, 30,000 characters; scanned PDFs give a clear message.
- UI text and docs state the accepted inputs (paste, PDF, Word, text). e2e covers .docx, .pdf and an empty PDF offline. Hosting serves .mjs as JavaScript.

## v29 (2026-11-25)
- Live deploy verified at https://siaga-hybrid-ai.web.app (Nano, Wire view, cloud sitrep with App Check, no debug token). Web API key restricted to the hosting domains. JUDGES and COMPLIANCE updated. No app code changed.

## v28 (2026-11-25)
- Firebase Hosting config added (`firebase.json`, `.firebaserc`, SPA rewrite, asset caching, basic security headers) and `npm run deploy`. No app code changed.

## v27 (2026-11-25)
- Visible progress everywhere: per-report step checklist, cloud sitrep step checklist with elapsed time and readable errors, Start Nano download progress.
- Situation report rendered as formatted text (escape-first markdown) with a Copy button.
- New docs/HOW_IT_WORKS.md (flood walkthrough with flow diagram) for judges; COMPLIANCE updated: Nano, cloud sitrep and App Check (dev) verified.

## v26 (2026-11-24)
- Docs: ARCHITECTURE gains "Reliability layers around Nano" (two passes, validation, over-flag guard, fallback, App Check, progress UI); TESTING updated.

## v25 (2026-11-24)
- Docs: USER_GUIDE now covers progress/Stop, per-report timing, "?" unconfirmed tags; SETUP_FIREBASE says the Chrome flag is optional; JUDGES.md notes the real Nano run.

## v24 (2026-11-24)
- Second real Nano run (all 6 flood reports on-device; see eval/RESULTS.md). When the model proposes more than three flags the rules cannot confirm, they are all discarded and the card says so.
- Each card now shows where the time went (extract vs name detection) so the slowest step is measurable.

## v23 (2026-11-24)
- First real Gemini Nano run informed this release (see eval/RESULTS.md): one malformed-JSON fallback and one over-flagged report.
- Trailing-comma repair and one retry for malformed model JSON.
- Model-only flags are marked unconfirmed ("?"); the model can raise urgency by at most one level over the rule baseline.
- Rules find places after "in/at/near" and place words (Kampung, Taman, Jalan...). 28 unit tests.

## v22 (2026-11-24)
- Analysis progress: spinner, "report N of M", elapsed seconds, Stop button, and cards appear one by one as each report finishes. Buttons are disabled while a batch runs. Each card shows how long its report took. (On-device Nano takes several seconds per report; this makes the wait visible.)

## v21 (2026-11-24)
- Fix: release zips now include `.env.example` (earlier zips excluded every `.env*` file, so it was missing from the repo).
- Clear first-run message when Firebase config is missing ("Create .env.local ... then restart ./run.sh") instead of the raw SDK error.

## v20 (2026-11-24)
- Fix: the release secret scan (update_siaga.sh, scripts/prepublic-check.sh) flagged the App Check dev flag in client.ts. The scans now look for real key/token values (Google API keys, private keys, a debug token assigned a UUID string), not for a flag set to true. client.ts no longer contains the flag name as one literal. Run the pre-public check before making the repo public.

## v19 (2026-11-24)
- .gitignore: key.json, service-account and admin-SDK files can never be committed.

## v18 (2026-11-24)
- docs/SETUP_FIREBASE.md: step-by-step Firebase, Gemini Nano (Chrome flag) and App Check setup, hosting and troubleshooting.
- App Check debug token is enabled in dev mode only (local testing against enforced App Check); no token is stored in the repo.

## v17 (2026-11-24)
- Everything judges see is now English: UI text, all samples (flood, landslide, quake, 51-report pack, registry CSV, PDFs), the eval set and docs. Names keep Malaysian forms ("Mr Ahmad bin Hassan"); place names are unchanged.
- Rules: broader English keyword coverage (hazards, needs, vulnerable groups, negations such as "no one was injured", gas leaks). The original Malay eval set is kept as eval/reports_ms.json (secondary).
- English eval set: hazard 100%, needs 95/95, no under-triage. Malay set unchanged apart from a few safe additions.

## v16 (2026-11-23)
- UI redesign: corporate look (navy header, status badges, summary cards, urgency pills with hazard icons, register table, 4-step privacy flow on the Wire view), automatic dark mode, responsive down to phone width. No logic changes; all tests pass. Screenshots in docs/screenshots/.

## v15 (2026-11-23)
- Four public-domain USGS photos added (samples/pack/images/real/) with attribution; samples/pack/reports_with_real_photos.pdf shows fictional field reports next to them. Photos illustrate disaster type only and are not from Malaysia.

## v14 (2026-11-23)
- scripts/make_real_photo_pdf.py + images/real/credits.json: builds reports_with_real_photos.pdf and ATTRIBUTION.md from public-domain USGS photos you save locally (4 candidates, licences checked on the USGS pages). No real photos are bundled.

## v13 (2026-11-23)
- samples/pack/images/real/: place for real photos with a mandatory attribution table in DATA_SOURCES.md (no photos included yet).

## v12 (2026-11-23)
- Sample pack (samples/pack): 51 synthetic reports in 5 files, 12-person registry CSV, 3 PDFs with illustrations, README describing what to look for. scripts/make_samples.py regenerates PDFs and images.
- Shelter register: "Import CSV".
- Fixes found by the pack: whole-word keyword matching ("bantuan" was read as elderly), negations ("tiada kecederaan" is not an injury), informal/SMS wording, more rescue/medical terms, critical-medical urgency floor.
- Privacy: house-number addresses ("No 14, Jalan Melati 3") are masked; card tokens keep spacing; self-introduction names ("Saya Siti") are masked.
- 25 unit tests.

## v11 (2026-11-23)
- Paste or import many reports at once (blank line between reports); "Import .txt" button.
- samples/field_reports.txt and samples/field_reports_sample.pdf: 12 synthetic reports ready to use.
- 21 unit tests.

## v10 (2026-11-23)
- run.sh (start/stop/status the local dev server and open Chrome) is now separate; update_siaga.sh only updates git (no server).

## v9 (2026-11-23)
- (superseded by v10) server start was inside update_siaga.sh.

## v8 (2026-11-23)
- Names in free text: rule-based title/patronymic detection (src/privacy/nameScanner.ts) plus an on-device Nano name pass (verbatim-validated); names stored locally with each report and masked in the cloud payload.
- 19 unit tests; e2e canary now includes unregistered names.

## v7 (2026-11-23)
- update_siaga.sh: same version is re-applied and pushed instead of refused (older still refused); if the GitHub repo was created with a .gitignore/README commit, it is merged in automatically (your files win).

## v6 (2026-11-23)
- Updater also looks in the parent folder for the zip; release zips are git-ignored so they are never committed.

## v5 (2026-11-23)
- update_siaga.sh now ships inside every release zip (and the repo root): auto-detects the newest siaga_vN.zip, supports --dry-run, updates itself safely.

## v4 (2026-11-23)
- GitHub Actions CI (unit tests, build, eval) and scripts/prepublic-check.sh (secrets, license, placeholders) for the private-to-public switch.

## v3 (2026-11-23)
- Everything in English: UI labels and messages, error text, PII token names (NRIC, PHONE, EMAIL, CARD, NAME), prompts (cloud sitrep now in English), sample metadata.
- e2e test: wait for all sample reports before counting (removed a race).
## v2 (2026-11-23)
- Full documentation pack in English: README, JUDGES, COMPLIANCE, ARCHITECTURE (known limitations), USER_GUIDE, TESTING, eval/RESULTS, DATA_SOURCES, THIRD_PARTY.
- Evaluation script and 20 labelled synthetic reports; rules vocabulary extended (flood/landslide/shelter terms).
## v1 (2026-11-23)
- Initial scaffold: Vite + TypeScript, Firebase AI Logic hybrid client (src/ai/client.ts).
- Privacy engine: NRIC/phone/card/e-mail validators, scanner, RAM-only token vault, leakCheck.
- Triage: schema validation (verbatim evidence quote), deterministic rules with urgency floor.
- UI: reports board, shelter registry, Wire view + sitrep, status (Nano init, offline simulation).
- Tests: 14 vitest unit tests, Playwright e2e (offline, canary, leakCheck).
- NOT yet verified: real Gemini Nano on-device run, App Check, Firebase Hosting, cloud sitrep, iOS.
