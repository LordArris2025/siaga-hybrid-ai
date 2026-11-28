# Siaga: one page for judges

| | |
|---|---|
| Demo video (YouTube, under 3 minutes) | https://youtu.be/ig8etBSnNhs |
| Live app (no login) | https://siaga-hybrid-ai.web.app (Chrome desktop recommended for on-device Gemini Nano) |
| Source code | This public repository (Apache-2.0) |
| Platform / category | Web (Chrome desktop), entered for **Best Web/Chrome App** and the overall prizes. iOS and Android are not built; nothing in this repo claims them. |
| Documentation | [docs/README.md](docs/README.md) (index) · [LIVE_APP_FOR_JUDGES.md](docs/LIVE_APP_FOR_JUDGES.md) · [ARCHITECTURE.md](docs/ARCHITECTURE.md) |

**Reviewing automatically?** The live app is a JavaScript page, so a plain fetch shows little. Use the static summary https://siaga-hybrid-ai.web.app/about.html, [llms.txt](public/llms.txt) and [project-manifest.json](project-manifest.json); each claim has a file or test you can check (table below).

Start with [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md): the whole pipeline explained with a flood example.

**The name:** *siaga* is Malay for "on alert, ready to act". As an acronym: **S**tructure (free-text report to a validated record, on-device) · **I**dentify urgency (rules floor + Nano) · **A**nonymise (PII to tokens on-device) · **G**enerate (cloud situation report from sanitised text) · **A**ct (priority board and step checklists).

## Measured on a real machine
Gemini Nano ran on desktop Chrome 158 (Apple Silicon) through Firebase AI Logic: all 6 sample flood reports were processed on-device, 7 to 24 s each. Details, including over-flagging we observed and how Siaga bounds it, are in [eval/RESULTS.md](eval/RESULTS.md).

## 2-minute way to try it
1. Open the live link in **desktop Chrome**. Without Gemini Nano the app still works in a clearly labelled local-rules mode (rules only, nothing is sent to the cloud), and the demo video shows the main flow: triage, priority board, Wire view and situation report.
2. **On-device AI** starts by itself if Chrome already has Gemini Nano; otherwise press the **Start on-device AI** button in the header (the first run downloads the model).
3. **Reports → Load flood sample.** Each card shows urgency, needs and the route used ("on-device (Nano)" or "rules (limited mode)").
4. **Status → Disconnect** (or DevTools Network → Offline). Add another report: it still works.
5. **Shelter register → Load sample register**, then **Sitrep & Wire**: the payload contains tokens such as `[NRIC_1]`, no names or ID numbers, and `leakCheck` shows PASS.
6. Reconnect, approve, and generate the cloud situation report (needs the live Firebase project).
7. **Use your own data:** paste text into **Reports**, or press **Import file** and choose a PDF, Word (.docx) or text file. The file is read on your device (never uploaded) and you can edit the text before pressing **Analyse & save**. A scanned, image-only PDF has no text; paste it instead. Separate reports with a blank line (paragraphs in a PDF or Word file become separate reports).

## Stage 1 requirements and evidence
| Rule | Where to see it |
|---|---|
| Firebase AI Logic imported and called at runtime, hybrid inference | `src/ai/client.ts`: `getAI`, `getGenerativeModel` with `ONLY_ON_DEVICE` and `ONLY_IN_CLOUD`, `initializeDeviceModel`; observed live (Nano 6 to 24 s per report; cloud report about 4 s) |
| Gemini Nano on the web (Chrome) | Header button **Start on-device AI**; each card shows its route; [eval/RESULTS.md](eval/RESULTS.md) |
| App Check | Live site uses a production reCAPTCHA Enterprise key; [docs/SETUP_FIREBASE.md](docs/SETUP_FIREBASE.md) |
| Working demo, free, no login | https://siaga-hybrid-ai.web.app ([how to try it](docs/LIVE_APP_FOR_JUDGES.md)) |
| Public repository, open-source license, setup instructions | This repository (Apache-2.0); [docs/SETUP_FIREBASE.md](docs/SETUP_FIREBASE.md), README "Run it" |
| No secrets or personal data | `.env.example` only; synthetic data; `scripts/prepublic-check.sh` |
| Existing work disclosed | [PRIOR_WORK.md](PRIOR_WORK.md) |
| English | App, docs, samples and video |

The full table with status is in [COMPLIANCE.md](COMPLIANCE.md).

## Claims and how to verify each one
| Claim | Verify |
|---|---|
| Personal data never falls back to the cloud | `src/ai/client.ts`: extraction uses `ONLY_ON_DEVICE` and throws if Nano is unavailable |
| Every AI flag quotes the original text or is dropped | `src/triage/schema.ts`: `evidence_quote` must exist verbatim in the source |
| The model cannot lower urgency below the rules floor, and raises it by at most one level | `src/triage/rules.ts`: `mergeWithRules`; `tests/triage.spec.ts` |
| Nothing leaves without a leak check and your approval | `src/privacy/leakCheck.ts`; the approve button in `src/main.ts` is disabled unless `leakCheck` passes |
| Triage, masking, file import and the Wire view work offline with 0 outbound requests | `tests/e2e.mjs` (10 checks, network off): `npm run build` then see [docs/TESTING.md](docs/TESTING.md) |
| All data is synthetic | `samples/flood.json` (note field), `samples/pack/README.md`, [DATA_SOURCES.md](DATA_SOURCES.md): invented names, IDs, phones and events; only four public-domain USGS photos are real |
| Rule extractor quality | `npx vite-node eval/run.ts` reproduces [eval/RESULTS.md](eval/RESULTS.md) |

## Numbers we measured
| What | Result |
|---|---|
| Gemini Nano on desktop Chrome 158 (Apple Silicon), 6 flood reports | 6 of 6 on-device, 6 to 24 s each (first report slowest) |
| Cloud situation report (Firebase AI Logic, App Check) | 4 to 18 s (about 4 s in the first measurement; it varies with cloud load) |
| Rule extractor on 20 labelled English reports | Hazard 100%, urgency within one level 100%, no report under-triaged by two levels or more |
| Unit tests / offline end-to-end checks | 34 / 10 (0 outbound requests, 0 PII values in the Wire payload) |

## The four criteria: where to look
- **Technological implementation:** three inference modes chosen by data risk (`src/ai/client.ts`), fail-closed design, shared validators, tests including an offline end-to-end canary ([docs/TESTING.md](docs/TESTING.md)).
- **Design:** four screens only; a priority board; route badge on every card; Wire view ([docs/USER_GUIDE.md](docs/USER_GUIDE.md)).
- **Potential impact:** disaster response where connectivity fails and victim data is sensitive ([README.md](README.md)).
- **Quality of the idea:** hybrid inference driven by real constraints (offline + privacy + long context). Honest limits are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#known-limitations).

## Honest limits (read before judging)
Gemini Nano on the web runs only in desktop Chrome and officially lists English, Spanish and Japanese, so Siaga's samples and UI are English. Malay field reports are only handled by the keyword rules (secondary test set in [eval/RESULTS.md](eval/RESULTS.md)). Bare personal names with no title or patronymic rely on the on-device model pass, which is not yet measured. Details in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#known-limitations).
