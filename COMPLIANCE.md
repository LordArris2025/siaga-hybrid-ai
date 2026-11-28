# Compliance: claims versus evidence

Every claim in the README and Devpost text must match a row below. "Pending" items are not claimed anywhere as done.

## A. Contest rules (Firebase #BuildHybridAI Hackathon 2026, Devpost rules read 25 Nov 2026)
| Rule | Status | Evidence |
|---|---|---|
| Target at least one platform: Web (Chrome) with Gemini Nano through Firebase AI Logic | Done. Web (desktop Chrome). iOS and Android are **not built and not claimed** | `src/ai/client.ts`, [README](README.md) |
| Firebase AI Logic imported **and called at runtime**, hybrid inference | Done: `getAI`, `getGenerativeModel` with `ONLY_ON_DEVICE` and `ONLY_IN_CLOUD`, `initializeDeviceModel` | `src/ai/client.ts`; [ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Working demo app | Done: live link, no login | https://siaga-hybrid-ai.web.app, [LIVE_APP_FOR_JUDGES.md](docs/LIVE_APP_FOR_JUDGES.md) |
| Free testing access through the judging period (10 to 16 Dec 2026) | Done; the Firebase Spark project and Hosting stay up until at least 17 Dec 2026 | `firebase.json` |
| App Check (debug tokens are accepted by the rules) | Done; the live site uses a production reCAPTCHA Enterprise key and no debug token | [SETUP_FIREBASE.md](docs/SETUP_FIREBASE.md) |
| New project, or existing project significantly updated after 11 Nov 2026; pre-existing code disclosed | Done: Siaga is a new TypeScript web project started 23 Nov 2026; the earlier desktop project and the author's declaration that no code was reused are in [PRIOR_WORK.md](PRIOR_WORK.md) | `PRIOR_WORK.md`, `CHANGELOG.md` |
| Public repository on GitHub or GitLab with all source, assets and setup instructions | **Pending**: the repository is private until submission day; setup instructions are done | README "Run it", [SETUP_FIREBASE.md](docs/SETUP_FIREBASE.md) |
| Open-source license visible in the repository About section | **Pending** (Apache-2.0 file is in the repo; set it in GitHub About after publishing) | `LICENSE` |
| Demo video: public on YouTube, 3 minutes maximum, English or English subtitles, shows the project running on its target platform | Done: https://youtu.be/ig8etBSnNhs (2 min 17 s, English narration, captions on screen, app running in desktop Chrome). Visibility must be Public or Unlisted | JUDGES.md, Devpost form |
| Placeholders filled in (`docs/SUBMISSION_TEXT.md` REPOSITORY_URL and VIDEO_URL, `public/llms.txt` REPO_URL, `project-manifest.json` video and repository) | Done (repository and video URLs filled in; redeploy so the live `llms.txt` carries them) | `public/llms.txt`, `project-manifest.json` |
| Text description: how Firebase AI Logic is used, features, value, what was built during the submission period | **Pending** (written for the Devpost form from README, JUDGES and PRIOR_WORK) | - |
| No production API keys, secrets, confidential data or PII in the repo, form or testing instructions | Done at v46 for the tree (scan run); `scripts/prepublic-check.sh` is run again before the repository is made public. The Firebase web key is public configuration and is restricted by domain | `.gitignore`, `.env.example` only |
| All submission materials in English | Done for the app, docs and samples; the video follows the rule above | - |
| Eligibility (legal age, not in an embargoed or sanctioned country, not an employee of Google, Devpost or a government agency, internet access since 11 Nov 2026) | Author to confirm on the Devpost form. The rules also exclude anyone employed by a government agency; the author must confirm current employment status | - |
| Entrant and ownership: entering as an individual, or on behalf of an organisation (the organisation must consent and the Submission must be solely owned by the entrant) | Author to decide before submitting | Devpost form |
| Nothing changes after the Submission Period: commits pushed after 30 Nov 2026 2:00 PM PT (Tue 1 Dec 06:00 Malaysia time) are not evaluated and the Devpost entry cannot be edited | Plan: freeze repository, live app, video and Devpost text by Sun 29 Nov night | - |
| Video shows no third-party logo, advertising or trademark | Slides use text names only and the original mascot; the screen recording shows the app, not logos | `docs/SUBMISSION_TEXT.md`, demo deck |
| Judges may judge from the text, images and video alone | Devpost gallery images are prepared from `docs/screenshots/` | `docs/screenshots/` |

## B. Technical claims
| Requirement / claim | Status | Evidence |
|---|---|---|
| Uses Firebase AI Logic hybrid inference at runtime | Done; verified on a live Firebase project (Spark plan, Gemini Developer API) | `src/ai/client.ts` |
| On-device inference (Gemini Nano) works | Done; verified on Chrome 158 (Apple Silicon), 7 to 24 s per report | `eval/RESULTS.md` |
| Cloud situation report works | Done; generated from the masked payload with App Check | `docs/HOW_IT_WORKS.md` |
| App Check enabled | Done; verified on the live domain without a debug token (Fraud Defense / reCAPTCHA Enterprise key for `siaga-hybrid-ai.web.app`). Debug token used for local development only | `docs/SETUP_FIREBASE.md` |
| Live link on Firebase Hosting (Spark plan, no login) | Done; deployed and tested end to end (Nano, Wire view, cloud sitrep) on 25 Nov 2026. Must stay up until 17 Dec 2026 | https://siaga-hybrid-ai.web.app, `firebase.json` |
| Web API key restricted to the app's domains | Done (website restrictions: hosting domains and localhost) | Google Cloud Credentials |
| Import of user documents (PDF, Word, text) | Done; read on-device, lazy-loaded readers pre-loaded for offline use; tested offline with .docx, .pdf and an empty PDF. Scanned PDFs (no text layer) are not supported | `src/docImport.ts`, `tests/e2e.mjs`, `tests/docImport.spec.ts` |
| Works offline | Done (tested) | `tests/e2e.mjs`: 0 external requests, reports saved |
| No PII in cloud payloads (validated IDs, registered names, titled/patronymic names) | Done (tested), with limits | `tests/privacy.spec.ts`, `tests/e2e.mjs`; limits in ARCHITECTURE |
| PII never falls back to the cloud | Done (design + code) | `ONLY_ON_DEVICE` mode; route check in `extractReport` |
| No secrets in repo | Done at v42 (scan run) | `.gitignore`, `.env.example` only |
| Only synthetic data | Done | `samples/*.json` |
| Pre-existing work disclosed | Done | `PRIOR_WORK.md` |
| No third-party logos/brands implying affiliation | Done | UI shows "prototype, not an official system" |
| iOS / Android support | **Not built. Not claimed.** | - |
| Third-party licenses listed | Done | `THIRD_PARTY.md` |
