# Siaga

<img src="public/logo.svg" alt="Siaga mascot: a friendly shield with an alert light" width="140" />

**Siaga** is Malay for *on alert, ready to act*. It also stands for the five steps of the app: **S**tructure, **I**dentify urgency, **A**nonymise, **G**enerate the situation report, **A**ct.

**An offline-first disaster co-pilot built on Firebase AI Logic hybrid inference.**
Entry for the Firebase #BuildHybridAI Hackathon 2026 (platform: web, Chrome desktop). Not affiliated with any government agency.

> Status: v32 working prototype core. See [COMPLIANCE.md](COMPLIANCE.md) for exactly what is done and what is still pending.

![Siaga priority board](docs/screenshots/01_reports.png)
![Wire view](docs/screenshots/02_wire_view.png)

New here? Read [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md): a flood example followed step by step, with a flow diagram.

## The problem
Floods, landslides and earthquakes cut connectivity at the moment coordinators most need to triage messy field reports. The same reports contain sensitive personal data about victims (names, national ID numbers, medical conditions). A cloud-only tool fails offline and leaks data; an offline-only tool cannot synthesise many reports into a long situation report.

## What Siaga does
1. **Structures field reports on-device.** Free-text reports typed, pasted or imported from PDF, Word or text files (English; Malay keywords are also understood by the rules) become a validated JSON record (hazard, location, people affected, vulnerable people, needs, urgency, verbatim evidence quote) with Gemini Nano via Firebase AI Logic. Works with no network.
2. **Triages with a safety floor.** Deterministic rules set a minimum urgency; the model can raise urgency but never lower it below the floor.
3. **Protects victim data.** Validators find national ID, phone, card and e-mail values, shelter-register names and titled/patronymic names in free text are masked (plus an on-device name pass), and everything is replaced by tokens (`[NRIC_1]`). The token map lives in RAM only.
4. **Shows what leaves the device.** The Wire view displays the exact sanitised payload, `leakCheck` blocks the send if any PII remains, and the user must approve.
5. **Writes the situation report in the cloud.** Only sanitised text goes to Gemini (long context) through Firebase AI Logic when a connection exists.

## Why hybrid is essential here (not decoration)
| Need | Where it runs | Reason |
|---|---|---|
| Extract + triage reports | On-device (`ONLY_ON_DEVICE`) | Must work offline; contains PII, so no cloud fallback |
| Long situation report | Cloud (`ONLY_IN_CLOUD`) | Needs large context; receives sanitised text only |
| Nano unavailable | Local rules | Fail-closed: PII never falls back to the cloud |

## Where Firebase AI Logic is used
`src/ai/client.ts`: `getAI`, `getGenerativeModel` with `InferenceMode.ONLY_ON_DEVICE` and `InferenceMode.ONLY_IN_CLOUD`, `initializeDeviceModel`, and `inferenceSource` checking.

## Run it
Firebase and Gemini setup (free tier): [docs/SETUP_FIREBASE.md](docs/SETUP_FIREBASE.md).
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
[JUDGES.md](JUDGES.md) · [COMPLIANCE.md](COMPLIANCE.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/USER_GUIDE.md](docs/USER_GUIDE.md) · [docs/TESTING.md](docs/TESTING.md) · [eval/RESULTS.md](eval/RESULTS.md) · [PRIVACY.md](PRIVACY.md) · [SAFETY.md](SAFETY.md) · [DATA_SOURCES.md](DATA_SOURCES.md) · [THIRD_PARTY.md](THIRD_PARTY.md) · [PRIOR_WORK.md](PRIOR_WORK.md) · [CHANGELOG.md](CHANGELOG.md)

## Safety and data
Prototype only. In an emergency call 999. All example data is synthetic; no real people appear anywhere. See [SAFETY.md](SAFETY.md).

## License
Apache-2.0, see [LICENSE](LICENSE).
