# Devpost submission text (ready to paste)

Every statement below is backed by a row in [COMPLIANCE.md](../COMPLIANCE.md) or a file in this repository. Replace the two placeholders (video and repository link) before submitting.

## Devpost form fields

**Platform(s):** Web (Chrome) only. iOS and Android are not built.

**Explain how your project meets the main technology requirement:**
Siaga uses Firebase AI Logic hybrid inference (`firebase/ai`, Firebase JS SDK 13.4) in a web app, with the split enforced in code.
On-device: personal data never leaves the browser. Gemini Nano (Chrome Prompt API, `InferenceMode.ONLY_ON_DEVICE`) reads each field report, extracts hazard, location, people count, needs and a proposed urgency, and detects person names. Every claim must quote the original words, and rule-based checks set a minimum urgency. If Nano is missing, the app does not fall back to the cloud.
Cloud: only after the user approves the exact payload in the Wire view, and only after a final leak check passes, sanitised text (names, ID numbers and phone numbers replaced by tokens) is sent through Firebase AI Logic (`InferenceMode.ONLY_IN_CLOUD`) to `gemini-3.5-flash-lite`, which writes the situation report. Tokens are restored locally.
Calls are protected by Firebase App Check (reCAPTCHA Enterprise), and the app is hosted on Firebase Hosting. Triage, masking and file import work fully offline (10 end-to-end checks, 0 outbound requests).

**Working demo URL:** https://siaga-hybrid-ai.web.app

**Testing instructions or credentials:**
No login or credentials needed. Open https://siaga-hybrid-ai.web.app in desktop Chrome 139 or newer.
1. If the header badge is not green, click **Start on-device AI** (Gemini Nano must be on the device; the one-time download needs about 22 GB free).
2. **Reports → Load flood sample**, then run triage and open the priority board.
3. **Shelter register → Load sample register**, then **Sitrep & Wire**: the payload shows tokens such as `[NRIC_1]` and the leak check shows PASS. Approve, then generate the situation report.
Without Nano the app runs in limited mode (rules only, nothing is sent to the cloud). The demo video shows the full flow. Full guide, claims and how to verify them: JUDGES.md in the repository. Use synthetic data only.

## Short problem statement (for form fields that ask why this matters)
Drawing on 15 years as an IT Director running command-and-control centres, and more than 25 years in cybersecurity and government IT, I built Siaga for a coordination bottleneck I know well. In floods and landslides, coordinators receive rushed, unstructured reports that can name affected people, often while connectivity is unreliable or down. Tools that need a stable connection fail when the network does, and many that keep working send those names straight to a server. Siaga uses on-device AI (Gemini Nano in Chrome) where it is available, and Firebase AI Logic to route work between the device and the cloud: sensitive details are handled locally, and the cloud sees only approved, sanitised text to write the situation report. It is a prototype that uses synthetic data only. It is not an official emergency system.

## Tagline
Disaster field-report triage that works offline and keeps victims' personal data on the device.

## Inspiration
In a flood or landslide, the people at a coordination desk receive a stream of rushed, messy messages that, in a real disaster, name real victims, and they must decide who is helped first. Everything in this project uses invented data. The tools that could help either need a connection that is often gone, or send those names to a server. I spent 15 years as an IT Director running command-and-control centres, and more than 25 years in cybersecurity and government IT. Chrome now ships a small model, Gemini Nano, that runs on the device, and Firebase AI Logic can route work between that model and the cloud. That made a split possible: keep the sensitive part on the computer and use the cloud only for the part that needs a large model.

## What it does
Siaga ("on alert, ready to act" in Malay) turns free-text disaster reports into a ranked priority board.
1. **Structure.** Reports are typed, pasted, or imported from PDF, Word or text. Gemini Nano, on the device, returns a validated record: hazard, location, people, vulnerable groups, needs, urgency and a verbatim evidence quote. It works with no network.
2. **Identify.** Keyword rules set a minimum urgency. The model can raise it by one level and can never lower it.
3. **Anonymise.** National ID, phone, card and e-mail values and person names are replaced by tokens such as `[NRIC_1]`. The token map is held in memory only.
4. **Generate.** The Wire view shows the exact sanitised text. `leakCheck` must pass and the user must approve. Only then does Gemini in the cloud write the situation report.
5. **Act.** A priority board ranks reports from urgency 5 to 1, with step checklists.

## How Firebase AI Logic is used
`src/ai/client.ts` uses `getAI`, `getGenerativeModel`, `InferenceMode.ONLY_ON_DEVICE` for anything that may contain personal data (Gemini Nano, no cloud fallback, it throws if Nano is missing) and `InferenceMode.ONLY_IN_CLOUD` (`gemini-3.5-flash-lite`) for the situation report, plus `initializeDeviceModel` for the on-device model download. Firebase App Check (reCAPTCHA Enterprise) protects the cloud calls, and Firebase Hosting serves the app.

## How I built it
A static web app in TypeScript with Vite and no backend of our own. A deterministic rules layer is the safety net; the model proposes JSON and the code validates it, requiring a verbatim quote for every claim. A privacy layer (validators, name detection, RAM-only vault, `leakCheck`, Wire view) sits between the device and the cloud. 34 unit tests, an offline end-to-end suite in real Chromium (0 outbound requests, personal-data canary), a labelled evaluation set, and measured runs of Gemini Nano on a real machine. Full design: [ARCHITECTURE.md](ARCHITECTURE.md) and [TECH_SPEC.md](TECH_SPEC.md).

## Challenges
- **Small-model over-flagging.** Nano once marked a "water is receding, no injuries" report with several needs the text never mentions. Siaga bounds it: a verbatim evidence quote is required, unconfirmed flags are shown dashed with "?", more than three are discarded, and urgency can rise at most one level above the rules floor.
- **Privacy must fail closed.** Anything with personal data uses `ONLY_ON_DEVICE`; if Nano is unavailable the app uses rules only and sends nothing.
- **Offline everything.** PDF and Word readers are lazy-loaded and pre-warmed so file import also works with the network off.
- **Nano needs a user gesture to download.** The app starts it silently when the model is already on the device and shows a clear header button otherwise.

## Accomplishments
- Gemini Nano on desktop Chrome 158 processed all 6 sample flood reports on the device, 7 to 24 s each; the cloud situation report took about 4 s.
- Offline end-to-end test: 0 outbound requests and 0 personal-data values in the Wire payload.
- Rule extractor on 20 labelled reports: hazard 100%, urgency within one level 100%, no report under-triaged by two levels or more (tuned on this data, so optimistic).
- Live with production App Check and a restricted web API key: https://siaga-hybrid-ai.web.app

## What I learned
Splitting work by data risk, not by model size, is what makes hybrid inference useful. A small on-device model is good enough when the code around it checks its claims.

## What's next
Better Malay support in the on-device pass, a measured evaluation of name detection, a service worker for a true offline first load, and field testing with real coordinators using synthetic-equivalent data.

## Built with
TypeScript, Vite, Firebase AI Logic, Gemini Nano (Chrome Prompt API), Gemini 3.5 Flash-Lite, Firebase App Check (reCAPTCHA Enterprise), Firebase Hosting, IndexedDB, pdf.js, Mammoth, Vitest, Playwright.

## Links
- Try it: https://siaga-hybrid-ai.web.app (desktop Chrome, no login)
- Code: https://github.com/LordArris2025/siaga-hybrid-ai (Apache-2.0)
- Video: https://youtu.be/ig8etBSnNhs

## Built during the submission period, and prior work
Siaga is a new project started on 23 November 2026, inside the submission period. Everything in the repository was written for the contest. An earlier desktop project by the same author (Jarvis Disaster AI, Python, August 2026) supplied only the general idea and no source code. See [PRIOR_WORK.md](../PRIOR_WORK.md).

## Honest limits
Gemini Nano runs only in desktop Chrome and needs about 22 GB free disk. Names without a title or patronymic can be missed if Nano misses them. Decision-support prototype, not an official system; synthetic data only. iOS and Android are not built.

## YouTube description (paste under the video)
Siaga: offline-first disaster field-report triage. Gemini Nano on the device structures and ranks reports and replaces personal data with tokens; only approved, sanitised text goes to cloud Gemini through Firebase AI Logic. Try it: https://siaga-hybrid-ai.web.app (desktop Chrome). Code and documentation: https://github.com/LordArris2025/siaga-hybrid-ai
