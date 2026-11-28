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
Without Nano the app runs in limited mode (rules only, nothing is sent to the cloud). The demo video shows the main flow: triage, priority board, Wire view and situation report. Full guide, claims and how to verify them: JUDGES.md in the repository. Use synthetic data only.

## Short problem statement (for form fields that ask why this matters)
Drawing on 15 years as an IT Director running command-and-control centres, and more than 25 years in cybersecurity and government IT, I built Siaga for a coordination bottleneck I know well. In floods and landslides, coordinators receive rushed, unstructured reports that can name affected people, often while connectivity is unreliable or down. Tools that need a stable connection fail when the network does, and many that keep working send those names straight to a server. Siaga uses on-device AI (Gemini Nano in Chrome) where it is available, and Firebase AI Logic to route work between the device and the cloud: sensitive details are handled locally, and the cloud sees only approved, sanitised text to write the situation report. It is a prototype that uses synthetic data only. It is not an official emergency system.

## Tagline
Disaster field-report triage that works offline and keeps victims' personal data on the device.

## Project story (as entered on Devpost)
The Devpost project story below is the same text, with its own headings.

### Inspiration
In a flood or landslide, the people at a coordination desk get a stream of rushed, messy messages, in more than one language, that, in a real disaster, name real victims. They must decide who is helped first, often when the network is unreliable. Cloud AI could help, but pasting names, ID numbers and phone numbers of people in distress into a cloud service is not acceptable. I spent 15 years as an IT Director running command-and-control centres, and more than 25 years in cybersecurity and government IT, and that problem stayed with me. When Chrome began shipping Gemini Nano on the device and Firebase AI Logic made it possible to route work between that model and the cloud, the split became obvious: keep everything sensitive on the computer, and use the cloud only for the part that needs a large model.

"Siaga" is Malay for "on alert, ready to act". Each letter is a step: Structure, Identify, Anonymise, Generate, Act.

### What it does
Siaga turns free-text disaster field reports into a ranked priority board, and keeps victims' personal data on the device. Everything in the demo and the repository is synthetic: names, ID numbers, phone numbers and events are invented.

* **Structure and Identify (on-device, Gemini Nano):** Reports are typed, pasted, or imported from PDF, Word or text files that are read locally. Gemini Nano returns a validated record: hazard, location, people, vulnerable groups, needs, proposed urgency, and a verbatim evidence quote. It works with no network. Keyword rules (Malay and English) set a minimum urgency; the model can raise it by one level and can never lower it.
* **Anonymise (on-device):** National ID, phone, card and e-mail values and person names are replaced with tokens such as `[NRIC_1]` and `[NAME_1]`. The token map lives in memory only.
* **Generate (cloud, only after approval):** A Wire view shows the exact sanitised text that would leave the device. A `leakCheck` must pass and the user must approve. Only then does cloud Gemini, through Firebase AI Logic, write a situation report. Names are restored locally.
* **Act:** A priority board ranks reports from urgency 5 to 1 with step checklists, plus a shelter register.

If Gemini Nano is not available, Siaga says so, runs in a labelled rules-only mode, and sends nothing to the cloud.

### How I built it
A static web app in TypeScript and Vite, with no backend of our own, hosted on Firebase Hosting.
* **Firebase AI Logic hybrid inference:** `src/ai/client.ts` uses `getAI` and `getGenerativeModel` with `InferenceMode.ONLY_ON_DEVICE` for anything that may contain personal data (Gemini Nano, no cloud fallback, it throws if Nano is missing), and `InferenceMode.ONLY_IN_CLOUD` (`gemini-3.5-flash-lite`) for the sanitised situation report, plus `initializeDeviceModel` for the on-device model.
* **Firebase App Check** with reCAPTCHA Enterprise protects cloud calls, and the web API key is restricted to the app's domains.
* **Trust the code, not the model:** a deterministic rules layer is the safety net. The model proposes JSON, and the code validates it: every claim needs a verbatim quote found in the report, unconfirmed flags are shown dashed with "?", and more than three model-only flags are discarded.
* **Privacy layer:** validators, name detection, a RAM-only token vault, `leakCheck`, and the Wire view with explicit approval.
* **Quality:** 34 unit tests, an end-to-end suite in real Chromium with the network off (0 outbound requests, personal-data canary), a labelled evaluation set, and measured runs of Gemini Nano on a real machine.

### Challenges I ran into
* **Small-model over-flagging:** Nano once marked a "water is receding, no injuries" report with several needs the text never mentions. Siaga bounds this with the evidence-quote rule, dashed "?" flags, a cap on model-only flags, and an urgency floor set by rules.
* **Privacy must fail closed:** anything with personal data uses `ONLY_ON_DEVICE`, so a missing model never silently turns into a cloud call.
* **Offline everything:** the PDF and Word readers are lazy-loaded and pre-warmed so file import also works with the network off.
* **On-device model start-up:** Chrome needs a user gesture to download Nano. Siaga starts it silently when the model is already on the device and shows a clear header button when it is not.

### Accomplishments that I'm proud of
* Gemini Nano on desktop Chrome processed all 6 sample flood reports on the device, 7 to 24 seconds each, and the cloud situation report took about 4 to 18 seconds.
* An offline end-to-end test with 0 outbound requests and no personal-data value in the Wire payload.
* A rule extractor measured on 20 labelled reports: hazard 100% and urgency within one level 100% (tuned on this data, so optimistic), with no report under-triaged by two levels or more.
* A live app with production App Check and a restricted API key, with documentation, architecture diagrams, tests and an evaluation anyone can reproduce.

### What I learned
Hybrid inference works best when work is split by data risk, not only by model size. A small on-device model is good enough when the code around it checks its claims, and the cloud model is most useful when it only ever sees text that has been cleaned and approved.

### What's next for Siaga
* Better Malay support in the on-device pass, and a measured evaluation of name detection (names without a title or patronymic can still be missed).
* A service worker for a true offline first load.
* Android and iOS companions through Firebase AI Logic, so reports can be captured in the field and synced to the desk (not built yet).
* Field testing with emergency coordinators, on synthetic exercises first and only with their consent and approval.

### Built during the submission period, and prior work
Siaga is a new project started on 23 November 2026, inside the submission period, and everything in the repository was written for this contest. An earlier desktop project by the same author supplied only the general idea and no source code (see PRIOR_WORK.md in the repository).

### Honest limits
Gemini Nano runs only in desktop Chrome and needs about 22 GB of free disk. Siaga is a decision-support prototype, not an official system, and it is not affiliated with any government agency. Use synthetic data only; no real personal data is used anywhere in this project. In an emergency call 999.

## How Firebase AI Logic is used
`src/ai/client.ts` uses `getAI`, `getGenerativeModel`, `InferenceMode.ONLY_ON_DEVICE` for anything that may contain personal data (Gemini Nano, no cloud fallback, it throws if Nano is missing) and `InferenceMode.ONLY_IN_CLOUD` (`gemini-3.5-flash-lite`) for the situation report, plus `initializeDeviceModel` for the on-device model download. Firebase App Check (reCAPTCHA Enterprise) protects the cloud calls, and Firebase Hosting serves the app.

## Built with
TypeScript, Vite, Firebase AI Logic, Gemini Nano (Chrome Prompt API), Gemini 3.5 Flash-Lite, Firebase App Check (reCAPTCHA Enterprise), Firebase Hosting, IndexedDB, pdf.js, Mammoth, Vitest, Playwright.

## Links
- Try it: https://siaga-hybrid-ai.web.app (desktop Chrome, no login)
- Code: https://github.com/LordArris2025/siaga-hybrid-ai (Apache-2.0)
- Video: https://youtu.be/ig8etBSnNhs

## YouTube description (paste under the video)
Siaga: offline-first disaster field-report triage. Gemini Nano on the device structures and ranks reports and replaces personal data with tokens; only approved, sanitised text goes to cloud Gemini through Firebase AI Logic. Try it: https://siaga-hybrid-ai.web.app (desktop Chrome). Code and documentation: https://github.com/LordArris2025/siaga-hybrid-ai
