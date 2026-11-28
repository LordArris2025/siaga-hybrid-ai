# Siaga

<img src="public/logo.svg" alt="Siaga mascot: a friendly shield with an alert light" width="140" />

**Siaga** is Malay for *on alert, ready to act*. It also stands for the five steps of the app: **S**tructure, **I**dentify urgency, **A**nonymise, **G**enerate the situation report, **A**ct.

**An offline-first disaster co-pilot built on Firebase AI Logic hybrid inference.**
Entry for the Firebase #BuildHybridAI Hackathon 2026 (platform: web, Chrome desktop). Licence: Apache-2.0 ([LICENSE](LICENSE)). Not affiliated with any government agency.

> Status: v47 working prototype core. See [COMPLIANCE.md](COMPLIANCE.md) for the rule-by-rule status.

**Live app:** https://siaga-hybrid-ai.web.app (desktop Chrome, no login) · **Judges:** [JUDGES.md](JUDGES.md) and [how to try it](docs/LIVE_APP_FOR_JUDGES.md) · **Demo video:** https://youtu.be/ig8etBSnNhs · **Source code:** https://github.com/LordArris2025/siaga-hybrid-ai (Apache-2.0)

![Siaga priority board, filled by Gemini Nano on a real machine](docs/screenshots/05_priority_board.png)
![Wire view: exactly what would leave the device](docs/screenshots/02_wire_view.png)

New here? Read [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md): a flood example followed step by step, with a flow diagram.

## Competition entry
Built for the **Firebase #BuildHybridAI Hackathon 2026** (Devpost). Platform: **Web (Chrome desktop)** with Gemini Nano through Firebase AI Logic, entered for Best Web/Chrome App and the overall prizes. iOS and Android are not built and not claimed.

**New work:** Siaga is a new TypeScript project started on 23 Nov 2026, inside the submission period. Everything in this repository was written for the contest. An earlier desktop project by the same author supplied only the general idea; see [PRIOR_WORK.md](PRIOR_WORK.md).

## Links
| | |
|---|---|
| Live app (no login, desktop Chrome) | https://siaga-hybrid-ai.web.app · [QR code](docs/images/live-app-qr.png) |
| Demo video (YouTube, 2 min 18 s) | https://youtu.be/ig8etBSnNhs |
| For judges: rules, criteria and where the evidence is | [JUDGES.md](JUDGES.md) |
| Rule-by-rule compliance table | [COMPLIANCE.md](COMPLIANCE.md) |
| Licence | Apache-2.0, see [LICENSE](LICENSE) |
| How to try the live app, with your own files | [docs/LIVE_APP_FOR_JUDGES.md](docs/LIVE_APP_FOR_JUDGES.md) |

## The problem
Floods, landslides and earthquakes cut connectivity at the moment coordinators most need to triage messy field reports. The same reports contain sensitive personal data about victims (names, national ID numbers, medical conditions). A cloud-only tool fails offline and leaks data; an offline-only tool cannot synthesise many reports into a long situation report.

## Inspiration
The author spent 15 years as an IT Director running command-and-control centres and has worked in cybersecurity and government IT for over 25 years. In a flood or landslide the people at a coordination desk receive a stream of rushed, messy messages that, in a real disaster, name real victims, and they have to decide who is helped first. Everything in this project uses invented data. The tools that could help either need a connection that is often gone, or send those names to a server. Chrome now ships a small model (Gemini Nano) that runs on the device, and Firebase AI Logic can route work between that model and the cloud. That made it possible to keep the sensitive part on the computer and use the cloud only for the part that needs a large model.

## What Siaga does
1. **Structures field reports on-device.** Free-text reports typed, pasted or imported from PDF, Word or text files (English; Malay keywords are also understood by the rules) become a validated JSON record (hazard, location, people affected, vulnerable people, needs, urgency, verbatim evidence quote) with Gemini Nano via Firebase AI Logic. Works with no network.
2. **Triages with a safety floor.** Deterministic rules set a minimum urgency; the model can raise urgency but never lower it below the floor.
3. **Protects victim data.** Validators find national ID, phone, card and e-mail values, shelter-register names and titled/patronymic names in free text are masked (plus an on-device name pass), and everything is replaced by tokens (`[NRIC_1]`). The token map lives in RAM only.
4. **Shows what leaves the device.** The Wire view displays the exact sanitised payload, `leakCheck` blocks the send if any PII remains, and the user must approve.
5. **Writes the situation report in the cloud.** Only sanitised text goes to Gemini (long context) through Firebase AI Logic when a connection exists.

## Architecture at a glance
![System context](docs/images/architecture.png)

More diagrams (report flow, situation report flow, triage decision, privacy pipeline): [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Why hybrid is essential here (not decoration)
| Need | Where it runs | Reason |
|---|---|---|
| Extract + triage reports | On-device (`ONLY_ON_DEVICE`) | Must work offline; contains PII, so no cloud fallback |
| Long situation report | Cloud (`ONLY_IN_CLOUD`) | Needs large context; receives sanitised text only |
| Nano unavailable | Local rules | Fail-closed: PII never falls back to the cloud |

## Where Firebase AI Logic is used
`src/ai/client.ts`: `getAI`, `getGenerativeModel` with `InferenceMode.ONLY_ON_DEVICE` and `InferenceMode.ONLY_IN_CLOUD`, `initializeDeviceModel`, and `inferenceSource` checking.

## How I built it
Siaga is a new project started on 23 Nov 2026, inside the submission period (see [PRIOR_WORK.md](PRIOR_WORK.md) for the earlier desktop project that supplied only the idea). It was built iteratively (38 versions; see [CHANGELOG.md](CHANGELOG.md)):
- **Inference layer** (`src/ai/client.ts`): Firebase AI Logic with `ONLY_ON_DEVICE` for anything that contains personal data and `ONLY_IN_CLOUD` for the situation report. Stage callbacks drive the progress UI.
- **Triage** (`src/triage/`): Nano proposes a JSON record; the code validates it (a verbatim evidence quote is required) and merges it with deterministic rules that set a safety floor.
- **Privacy** (`src/privacy/`): validators for national ID, phone and card numbers, name detection (rules plus a Nano pass), RAM-only token vault, `leakCheck`, and the Wire view with explicit approval.
- **Interface** (`src/main.ts`): priority board, shelter register, step checklists, header button for Nano, PDF / Word / text import read on the device.
- **Quality:** 34 unit tests, 10 offline end-to-end checks in real Chromium, an evaluation set, and measured runs of Gemini Nano on a real machine.

## Models and tools used
| Component | Role |
|---|---|
| Gemini Nano (Chrome Prompt API) through Firebase AI Logic `ONLY_ON_DEVICE` | Extracts facts and triages each report, and finds person names, on the device |
| `gemini-3.5-flash-lite` through Firebase AI Logic `ONLY_IN_CLOUD` | Writes the situation report from sanitised text only |
| Firebase AI Logic (`firebase` ^13.4, `firebase/ai`) | Hybrid inference gateway |
| Firebase App Check (reCAPTCHA Enterprise, shown as Fraud Defense) | Proves calls come from the registered web app |
| Firebase Hosting | Live link for judges |
| Vite, TypeScript, IndexedDB | App, build and on-device storage |
| pdf.js, Mammoth | Read PDF and Word files on the device |
| Vitest, Playwright | Unit and offline end-to-end tests |
| Mermaid | Architecture diagrams ([`docs/diagrams/`](docs/diagrams/)) |

## Hosting
The app is static files on **Firebase Hosting** (Spark plan, free): https://siaga-hybrid-ai.web.app. Firebase also provides App Check and the AI Logic gateway. The project and the live link stay online at least until 17 Dec 2026 (the judging period is 10 to 16 Dec). The web API key is public configuration and is restricted to the app's domains.

## Evaluation
`npx vite-node eval/run.ts` scores the deterministic rule extractor (the safety floor) on 20 hand-labelled synthetic English reports; a Malay copy is the secondary set. Details and caveats are in [eval/RESULTS.md](eval/RESULTS.md).

| Metric (English set) | Result |
|---|---|
| Hazard accuracy | 100% (20/20) |
| Urgency within one level | 100% |
| Reports under-triaged by two or more levels | 0 |
| Gemini Nano on a real machine (Chrome 158, Apple Silicon), 6 flood reports | 6 of 6 on-device, 7 to 24 s each |

The rules were tuned on these sets, so the numbers are optimistic; this is stated in the results file.

## Tests and checks
`npm test` (34 unit tests) and `npm run build && node tests/e2e.mjs` (10 checks in real Chromium with the network off: reports are saved, critical ones flagged, no personal data in the Wire payload, PDF and Word import works, zero outbound requests). `scripts/prepublic-check.sh` scans for secrets before the repository is made public. See [docs/TESTING.md](docs/TESTING.md).

## What's next
- Malay and other languages once on-device models list them (Siaga's keyword rules already understand common Malay words, but Nano's officially supported languages are English, Spanish and Japanese).
- Export of the situation report and a map view of locations.
- A pilot with real coordinators, to measure how much the priority board changes triage time.
- iOS (Apple Foundation Models) and Android clients using the same Firebase AI Logic hybrid design. **Not built and not claimed in this entry.**

## Run it
**Prerequisites:** Node.js 22 or newer, desktop Chrome 139 or newer (for Gemini Nano), about 22 GB free disk for the model, and a free Firebase project for the cloud part. Firebase and Gemini setup (free tier, about 20 minutes): [docs/SETUP_FIREBASE.md](docs/SETUP_FIREBASE.md). To only look at the app, use the live link above; no installation is needed.
```
./run.sh                       # macOS/Linux: installs dependencies, starts the dev server, opens Chrome (./run.sh stop to stop)
# or by hand (any OS):
npm install
cp .env.example .env.local     # fill in your Firebase web config (optional: without it the app runs in local-rules mode)
npm run dev                    # use desktop Chrome for Gemini Nano
npm test                       # unit tests (vitest)
npm run build && node tests/e2e.mjs        # end-to-end (needs Playwright + Chromium installed separately)
npx vite-node eval/run.ts      # evaluation of the rule extractor
```
Click **Start on-device AI** in the header once (a user gesture is required to download the model), then **Reports → load flood sample**.

## Tech and requirements
Vite + TypeScript, Firebase JS SDK (`firebase/ai`), IndexedDB. Gemini Nano in Chrome needs desktop Chrome with the Prompt API available, about 22 GB free disk and a supported GPU/CPU; it is not available in mobile Chrome. The cloud model is `gemini-3.5-flash-lite`.

## Documentation
| Document | What it covers |
|---|---|
| [JUDGES.md](JUDGES.md) | One page for reviewers: rules and the four criteria, with where the evidence is |
| [COMPLIANCE.md](COMPLIANCE.md) | Contest rules and claims against evidence, with open items |
| [docs/LIVE_APP_FOR_JUDGES.md](docs/LIVE_APP_FOR_JUDGES.md) | How to try the live app, with your own files, and troubleshooting |
| [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md) | A flood example followed step by step |
| [project-manifest.json](project-manifest.json) · [public/llms.txt](public/llms.txt) | Machine-readable facts and a documentation index for automated reviewers; the live app also serves [about.html](https://siaga-hybrid-ai.web.app/about.html) and `/llms.txt` |
| [docs/TECH_SPEC.md](docs/TECH_SPEC.md) | Technology stack, components, requirements and limits |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design, diagrams, triage logic, privacy architecture, deployment, failure modes, limits |
| [docs/INTERFACES.md](docs/INTERFACES.md) | Record schema, prompts, wire payload, storage, configuration, network calls |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | The screens and reading the priority board |
| [docs/SETUP_FIREBASE.md](docs/SETUP_FIREBASE.md) | Install and run from source; Firebase, App Check, hosting |
| [docs/TESTING.md](docs/TESTING.md) · [eval/RESULTS.md](eval/RESULTS.md) | Tests, evaluation and real Gemini Nano observations |
| [PRIVACY.md](PRIVACY.md) · [SAFETY.md](SAFETY.md) | Data handling and safety limits |
| [PRIOR_WORK.md](PRIOR_WORK.md) · [DATA_SOURCES.md](DATA_SOURCES.md) · [THIRD_PARTY.md](THIRD_PARTY.md) · [CHANGELOG.md](CHANGELOG.md) | Disclosures and history |

Full index: [docs/README.md](docs/README.md).

## How Siaga answers the four judging criteria
| Criterion | Where to look |
|---|---|
| Technological implementation | Hybrid inference chosen by data risk, fail-closed design, shared validators, offline end-to-end test: [ARCHITECTURE](docs/ARCHITECTURE.md), [TESTING](docs/TESTING.md) |
| Design (complete product) | Four screens, priority board, per-report progress, Wire view, header Nano button, file import: [USER_GUIDE](docs/USER_GUIDE.md) |
| Potential impact | Disaster response where connectivity fails and victim data is sensitive: [The problem](#the-problem) |
| Quality of the idea | Hybrid inference that is needed (offline plus privacy plus long context), not decoration: [Why hybrid](#why-hybrid-is-essential-here-not-decoration) |

## Repository layout
    src/ai/        Firebase AI Logic client and prompts
    src/triage/    record schema and validation, rules and urgency floor
    src/privacy/   validators, scanners, token vault, leakCheck
    src/main.ts    interface; src/docImport.ts PDF / Word / text import
    tests/         unit tests, offline end-to-end test, fixtures
    eval/          labelled report sets and RESULTS.md
    samples/       synthetic reports and a synthetic register (no real people)
    docs/          architecture, interfaces, setup, user guide, diagrams, screenshots
    scripts/       prepublic-check.sh (secret and placeholder scan)
    public/        logo, about.html and llms.txt (static pages for reviewers that cannot run JavaScript)
    project-manifest.json   machine-readable project facts
    JUDGES.md, COMPLIANCE.md, PRIVACY.md, SAFETY.md, SECURITY.md, PRIOR_WORK.md, DATA_SOURCES.md, THIRD_PARTY.md, CHANGELOG.md, LICENSE

## Safety and data
Prototype only. In an emergency call 999. All example data is synthetic: names, ID numbers, phone numbers and events are invented, and no real person appears. Some place names are real or realistic localities used only as settings. The only real photographs are four public-domain USGS landscape and damage photos (see [DATA_SOURCES.md](DATA_SOURCES.md)). See [SAFETY.md](SAFETY.md).

## License
Apache-2.0, see [LICENSE](LICENSE).
