# Compliance: claims versus evidence

Every claim in the README and Devpost text must match a row below. "Pending" items are not claimed anywhere as done.

| Requirement / claim | Status | Evidence |
|---|---|---|
| Public repository with all source, assets and run instructions | Pending (repo not yet published) | README "Run it" |
| Open-source license visible | Done in files; visible in GitHub About after publishing | `LICENSE` (Apache-2.0) |
| Uses Firebase AI Logic hybrid inference at runtime | Done; verified on a live Firebase project (Spark plan, Gemini Developer API) | `src/ai/client.ts` |
| On-device inference (Gemini Nano) works | Done; verified on Chrome 158 (Apple Silicon), 7 to 24 s per report | `eval/RESULTS.md` |
| Cloud situation report works | Done; generated from the masked payload with App Check | `docs/HOW_IT_WORKS.md` |
| App Check enabled | Done; verified on the live domain without a debug token (Fraud Defense / reCAPTCHA Enterprise key for `siaga-hybrid-ai.web.app`). Debug token used for local development only | `docs/SETUP_FIREBASE.md` |
| Live link on Firebase Hosting (Spark plan, no login) | Done; deployed and tested end to end (Nano, Wire view, cloud sitrep) on 25 Nov 2026. Must stay up until 17 Dec 2026 | https://siaga-hybrid-ai.web.app, `firebase.json` |
| Web API key restricted to the app's domains | Done (website restrictions: hosting domains and localhost) | Google Cloud Credentials |
| Video under 3 minutes, YouTube public, shows the app running | Pending | Link in JUDGES.md |
| Import of user documents (PDF, Word, text) | Done; read on-device, lazy-loaded readers pre-loaded for offline use; tested offline with .docx, .pdf and an empty PDF. Scanned PDFs (no text layer) are not supported | `src/docImport.ts`, `tests/e2e.mjs`, `tests/docImport.spec.ts` |
| Works offline | Done (tested) | `tests/e2e.mjs`: 0 external requests, reports saved |
| No PII in cloud payloads (validated IDs, registered names, titled/patronymic names) | Done (tested), with limits | `tests/privacy.spec.ts`, `tests/e2e.mjs`; limits in ARCHITECTURE |
| PII never falls back to the cloud | Done (design + code) | `ONLY_ON_DEVICE` mode; route check in `extractReport` |
| No secrets in repo | Done at v30 (scan run) | `.gitignore`, `.env.example` only |
| Only synthetic data | Done | `samples/*.json` |
| Pre-existing work disclosed | Done | `PRIOR_WORK.md` |
| No third-party logos/brands implying affiliation | Done | UI shows "prototype, not an official system" |
| iOS / Android support | **Not built. Not claimed.** | - |
| Third-party licenses listed | Done | `THIRD_PARTY.md` |
