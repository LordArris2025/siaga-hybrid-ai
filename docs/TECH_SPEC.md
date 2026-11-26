# Technical specification

What Siaga is made of, what it needs to run, and the limits it was measured against. For the design reasoning see [ARCHITECTURE.md](ARCHITECTURE.md); for a worked example see [HOW_IT_WORKS.md](HOW_IT_WORKS.md); for data shapes see [INTERFACES.md](INTERFACES.md).

## 1. Summary
| Item | Value |
|---|---|
| Type | Static single-page web app, no backend of our own |
| Target platform | Desktop Chrome 139 or newer (tested on Chrome 158, Apple Silicon) |
| Language | TypeScript (strict), about 860 lines of application source in `src/` |
| Build | Vite 8; production bundle about 2 MB including lazy-loaded PDF and Word readers |
| Hosting | Firebase Hosting, Spark plan: https://siaga-hybrid-ai.web.app |
| Licence | Apache-2.0 |
| Cost to run | No billing account; Spark plan and the Gemini Developer API free tier |

## 2. Technology stack
| Layer | Technology | Version | Role |
|---|---|---|---|
| Language and build | TypeScript, Vite | 5.9, 8.3 | Type-checked build (`tsc --noEmit && vite build`), static output in `dist/` |
| UI | Plain DOM and CSS, no framework | none | Four screens, header Nano button, progress checklists, Wire view |
| AI orchestration | Firebase JS SDK, `firebase/ai` (Firebase AI Logic) | 13.4 | Hybrid inference: `ONLY_ON_DEVICE` and `ONLY_IN_CLOUD`, `initializeDeviceModel` |
| On-device model | Gemini Nano through the Chrome Prompt API | built into Chrome | Extraction, urgency proposal and person-name detection, offline |
| Cloud model | `gemini-3.5-flash-lite` (Gemini Developer API) | n/a | Situation report from sanitised text only |
| App protection | Firebase App Check, reCAPTCHA Enterprise | n/a | Proves calls come from the registered app; debug token for development only |
| Hosting | Firebase Hosting | n/a | Static files, SPA rewrite, cache and security headers (`firebase.json`) |
| Storage | IndexedDB (`reports`, `registry`) | browser | Reports and shelter register; the token vault is RAM only |
| File import | pdf.js (`pdfjs-dist`), Mammoth | 6.5, 1.13 | PDF and Word text read on the device, lazy-loaded, pre-warmed for offline use |
| Tests | Vitest, Playwright (Chromium) | 3.2 | 34 unit tests; offline end-to-end suite with 0 outbound requests |
| Docs tooling | Mermaid CLI | n/a | Renders `docs/diagrams/*.mmd` to PNG |

Full third-party list and licences: [../THIRD_PARTY.md](../THIRD_PARTY.md).

## 3. Components and what each one does
| Component | Source | Function |
|---|---|---|
| Keyword rules | `src/triage/rules.ts` | Safety net. Finds words such as "trapped", "baby", "pregnant", "road closed" (Malay and English) and sets a minimum urgency. Works if the AI is missing or wrong |
| Gemini Nano | `src/ai/client.ts`, `src/ai/prompts.ts` | Reads the text and returns JSON: hazard, location, people count, needs, vulnerable groups, proposed urgency. Free and offline |
| Schema validation | `src/triage/schema.ts` | Strict check of model output. Every claim needs a verbatim `evidence_quote` found in the report |
| Merge | `src/triage/rules.ts` | urgency = max(rules floor, min(model, floor + 1)). Model-only flags are shown dashed with "?"; more than three are discarded |
| Validators and scanners | `src/privacy/validators.ts`, `regexScanner.ts` | NRIC, Luhn (cards), phone and e-mail detection |
| Name detection | `src/privacy/nameScanner.ts` | Titles and patronymics by rules, plus a verbatim-checked Nano pass |
| Vault | `src/privacy/vault.ts` | Replaces personal data with tokens such as `[NAME_1]`; the map lives in RAM only |
| leakCheck | `src/privacy/leakCheck.ts` | Final scan of the payload. If anything is found, sending is blocked |
| Wire view | `src/main.ts` | Shows the exact payload and needs the user's explicit approval |
| AI Logic client | `src/ai/client.ts` | Firebase init, App Check, models, payload building, cloud situation report |
| File import | `src/docImport.ts` | PDF, Word and text extraction on the device |
| Storage | `src/storage.ts` | IndexedDB wrapper |

## 4. Runtime requirements
| Requirement | Detail |
|---|---|
| Browser | Desktop Chrome 139 or newer with the Prompt API available. Not in mobile Chrome, Safari or Firefox |
| Disk | About 22 GB free for the Gemini Nano model download (one time) |
| Memory and CPU | A supported GPU or CPU; model processing takes 7 to 25 seconds per report on the test machine |
| Network | Needed once to load the page and download the model, and for the situation report. Triage, masking, the register, the Wire view and file import work offline after the page has loaded |
| Without Nano | The app runs in limited mode: rules only, nothing is sent to the cloud |

## 5. Interfaces and data flow
| Direction | From | To | Data |
|---|---|---|---|
| In | User (paste, PDF, Word, text, CSV register) | Browser | Raw field reports, never uploaded |
| Internal | App | Gemini Nano | Report text, extraction prompt |
| Internal | App | IndexedDB | Reports and shelter register |
| Out (only after approval) | App | Firebase AI Logic, then `gemini-3.5-flash-lite` | Sanitised payload with tokens, no personal data |
| In | Cloud | App | Situation report text; tokens are restored locally |

Exact schemas and network calls: [INTERFACES.md](INTERFACES.md).

## 6. Limits and measured values
| Item | Value |
|---|---|
| File import | 8 MB, 40 PDF pages, 30,000 characters per file; scanned (image-only) PDFs are refused with a clear message |
| On-device context | Single turn, about 9,216 tokens on the web; reports are short |
| Nano time per report | 7.3 to 24.3 s (6 reports in about 81 s, Chrome 158, Apple Silicon) |
| Rule extractor, English set | Hazard 100% (20/20); urgency within one level 100%; no report under-triaged by two or more levels (tuned on this data, so optimistic) |
| Offline end-to-end | 10 checks, 0 requests to other origins, personal-data canary never leaves |
| Cloud quota | Free-tier Gemini limits apply; errors are shown under the situation report |

Failure modes and known limitations: [ARCHITECTURE.md](ARCHITECTURE.md) sections 8 and "Known limitations". Siaga is decision support, not an official system. Use synthetic data only. In an emergency call 999.
