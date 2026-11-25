# Compliance: claims versus evidence

Every claim in the README and Devpost text must match a row below. "Pending" items are not claimed anywhere as done.

| Requirement / claim | Status | Evidence |
|---|---|---|
| Public repository with all source, assets and run instructions | Pending (repo not yet published) | README "Run it" |
| Open-source license visible | Done in files; visible in GitHub About after publishing | `LICENSE` (Apache-2.0) |
| Uses Firebase AI Logic hybrid inference at runtime | Done; verified on a live Firebase project (Spark plan, Gemini Developer API) | `src/ai/client.ts` |
| On-device inference (Gemini Nano) works | Done; verified on Chrome 158 (Apple Silicon), 7 to 24 s per report | `eval/RESULTS.md` |
| Cloud situation report works | Done; generated from the masked payload with App Check | `docs/HOW_IT_WORKS.md` |
| App Check enabled | Done for development (Fraud Defense / reCAPTCHA Enterprise key registered, debug token); production domain key follows hosting | `docs/SETUP_FIREBASE.md` |
| Free, unrestricted live link until 17 Dec 2026 | Pending | Hosting URL in JUDGES.md |
| Video under 3 minutes, YouTube public, shows the app running | Pending | Link in JUDGES.md |
| Works offline | Done (tested) | `tests/e2e.mjs`: 0 external requests, reports saved |
| No PII in cloud payloads (validated IDs, registered names, titled/patronymic names) | Done (tested), with limits | `tests/privacy.spec.ts`, `tests/e2e.mjs`; limits in ARCHITECTURE |
| PII never falls back to the cloud | Done (design + code) | `ONLY_ON_DEVICE` mode; route check in `extractReport` |
| No secrets in repo | Done at v27 (scan run) | `.gitignore`, `.env.example` only |
| Only synthetic data | Done | `samples/*.json` |
| Pre-existing work disclosed | Done | `PRIOR_WORK.md` |
| No third-party logos/brands implying affiliation | Done | UI shows "prototype, not an official system" |
| iOS / Android support | **Not built. Not claimed.** | - |
| Third-party licenses listed | Done | `THIRD_PARTY.md` |
