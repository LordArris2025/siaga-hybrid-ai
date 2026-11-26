# Architecture

How Siaga is built, why each part runs where it runs, and what happens when something fails. Diagram sources are in [`diagrams/`](diagrams/) (Mermaid); rendered images are in [`images/`](images/). A flood example followed step by step is in [HOW_IT_WORKS.md](HOW_IT_WORKS.md). Data shapes and network calls are in [INTERFACES.md](INTERFACES.md). Stack, versions and requirements are in [TECH_SPEC.md](TECH_SPEC.md).

## 1. Overview
Siaga is a static web app (Vite + TypeScript, no backend of our own) for desktop Chrome. A coordinator pastes or imports field reports. Gemini Nano, the model built into Chrome, structures and triages them on the device. Personal data is replaced by tokens on the device. Only after the user has read the exact sanitised text and approved it does a cloud Gemini model (through Firebase AI Logic) write the situation report.

| Job | Runs | Inference mode | Why |
|---|---|---|---|
| Extract facts, triage, find person names | On this computer, Gemini Nano | `ONLY_ON_DEVICE` | Must work offline; the text contains personal data, so it has no cloud fallback |
| Situation report across all reports | Cloud, `gemini-3.5-flash-lite` | `ONLY_IN_CLOUD` | Needs a large context; receives sanitised text only |
| Nano unavailable or failed | On this computer, keyword rules | none | Fail-closed: personal data never falls back to the cloud |

## 2. System context
![System context](images/architecture.png)

Everything inside "This computer" works with the network off (tested, see [TESTING.md](TESTING.md)). Firebase provides three things only: static hosting, App Check (proof that calls come from this registered app) and the AI Logic gateway to cloud Gemini. There is no database or server of ours; reports and the shelter register are in the browser's IndexedDB.

## 3. Runtime flows
### 3.1 One field report
![Report flow](images/report-flow.png)

### 3.2 The situation report
![Situation report flow](images/sitrep-flow.png)

## 4. Triage: rules and model together
![Triage decision](images/triage.png)

The small on-device model is useful but can over-flag (observed in real runs, see [eval/RESULTS.md](../eval/RESULTS.md)), so it never has the last word:
- **Urgency floor (`floorUrgency`, `src/triage/rules.ts`).** Deterministic rules set a minimum: rescue need, medical need, evacuation, 20 or more people with a stated need, a gas leak, or a vulnerable person together with a rescue or medical need raise it; an infant needing rescue, or rising water with a rescue need, is always 5.
- **Merge (`mergeWithRules`).** `urgency = max(floor, min(model, floor + 1))`: the model can add at most one level and can never go below the floor.
- **Flags.** Needs and vulnerable groups confirmed by the rules are shown normally. Flags only the model proposed are kept but marked unconfirmed (dashed, "?"). More than three model-only flags are all discarded.
- **Validation (`validateReport`, `src/triage/schema.ts`).** Model output is untrusted: unknown values are dropped, numbers are range-checked, and `evidence_quote` must appear verbatim in the report or the answer is rejected. JSON is repaired once (trailing commas) and the call is retried once before falling back to rules.

## 5. Privacy architecture
![Privacy pipeline](images/privacy-pipeline.png)

| Layer | File | What it does |
|---|---|---|
| Validators | `src/privacy/validators.ts` | Malaysian NRIC (date and place code), Luhn card numbers, Malaysian phone numbers |
| Pattern scanner | `src/privacy/regexScanner.ts` | Finds validated NRIC, card, phone, e-mail and house number plus street spans |
| Name scanner | `src/privacy/nameScanner.ts` | Names introduced by a title or a Malay patronymic ("Mr Ali bin Abu"), and verbatim checking of names proposed by Nano |
| Vault | `src/privacy/vault.ts` | Replaces each value with a token (`[NRIC_1]`, `[NAME_2]`); the map is in RAM only and disappears when the tab closes |
| leakCheck | `src/privacy/leakCheck.ts` | Last gate: blocks if any original value known to the vault, or anything the scanner flags, is still in the payload; runs in the Wire view and again inside `sitrep()` |
| Wire view | `src/main.ts` | Shows the exact payload and requires an explicit approval |

Place names are deliberately kept because responders need them. Limits of name detection are listed under Known limitations.

## 6. Components and source files
| Path | Role |
|---|---|
| `src/ai/client.ts` | Firebase init, App Check, hybrid models, extraction, payload building, cloud situation report |
| `src/ai/prompts.ts` | The three system prompts (extract, names, situation report) |
| `src/triage/schema.ts` | `FieldReport` type, JSON extraction, strict validation of model output |
| `src/triage/rules.ts` | Deterministic extractor (Malay and English keywords), urgency floor, merge |
| `src/privacy/*` | Validators, scanners, vault, leakCheck (section 5) |
| `src/docImport.ts` | Reads PDF (pdf.js), Word (Mammoth) and text files on the device; lazy-loaded and pre-loaded for offline use |
| `src/storage.ts` | IndexedDB wrapper (`reports`, `registry`); the vault is never stored |
| `src/splitReports.ts`, `src/csv.ts` | Split pasted text on blank lines; shelter register CSV import |
| `src/main.ts` | The four screens, header Nano button, progress checklists, Wire view |
| `public/logo.svg` | Mascot (original artwork) |

## 7. Deployment and security
- **Hosting:** Firebase Hosting serves the built static files (`npm run deploy` runs `vite build` and `firebase deploy --only hosting`). `firebase.json` rewrites all paths to `index.html` and sets cache and basic security headers.
- **App Check:** the web app is registered with reCAPTCHA Enterprise (Fraud Defense) for the hosting domain. Without it anyone could copy the public web config and spend the Gemini quota from another site. A debug token is used for local development only and is never committed; the live site runs without one.
- **API key:** the Firebase web `apiKey` is public by design, so it is restricted to the hosting domains and localhost (Google Cloud, Credentials, Website restrictions) and to the Firebase APIs.
- **Secrets:** `.env.local` (git-ignored) holds the web config; `.env.example` is the template. `scripts/prepublic-check.sh` scans the tree and the git history for keys and tokens before the repository is made public.
- **Cost:** Spark plan, Gemini Developer API; no billing account.

## 8. Failure modes and fallbacks
| What fails | What the user sees | What the app does |
|---|---|---|
| Nano not available (not desktop Chrome, model missing, disk space) | Badge "limited mode"; cards say "rules (limited mode)" | Keyword rules extract and set urgency; nothing goes to the cloud |
| Nano returns malformed JSON | Step note "retrying" | Repairs trailing commas, retries once, then rules |
| Nano claims something not in the text | Flag shown dashed with "?" or discarded | Needs verbatim evidence; merge limits urgency |
| leakCheck finds personal data | Send blocked, findings listed | Nothing leaves the device |
| No network | Badge "Offline"; reports still work | Sitrep waits for a connection |
| Cloud error (quota, App Check, key restriction) | Readable error under the situation report | Reports and board are unaffected |
| Scanned PDF (no text layer) | "No selectable text found" | Asks the user to paste the text |

## 9. Offline behaviour
After the page has loaded once, extraction, triage, masking, the register, the Wire view and file import work with the network off. The PDF and Word readers are lazy-loaded for speed and pre-loaded a moment after start while online, so they also work offline. The Firebase/AI Logic cloud call is the only step that needs a connection. There is no service worker, so a page that was never loaded cannot be opened offline.

## 10. Testing and evaluation
34 unit tests, an end-to-end test in a real Chromium with the network off (10 checks, including a PII canary and zero outbound requests), a rule-extractor evaluation on 20 labelled reports, and manual runs of Nano and the cloud report on real hardware. Details: [TESTING.md](TESTING.md), [eval/RESULTS.md](../eval/RESULTS.md).

## Known limitations
- **Nano availability:** Chrome desktop only; needs a model download and roughly 22 GB free disk; not in mobile Chrome. If unavailable, the app uses limited rules mode.
- **Language:** Chrome's Prompt API lists English, Spanish and Japanese. The app, samples and eval are English. Malay input is not guaranteed on Nano; the rules also contain Malay keywords as a secondary, lightly tested extra, and always supply the safety floor.
- **On-device context:** single turn, about 9,216 tokens on web. Reports are short; long inputs are not sent to Nano.
- **PII coverage:** validated IDs, phones, cards, e-mails and names in the shelter register are masked. Names inside free text are masked when introduced by a title or a Malay-style patronymic (e.g. "Mr Ali bin Abu", "Dr Lim", "Rosli bin Abu"), by rules, and, when Nano is usable, by an on-device name-extraction pass (verbatim-checked). **Still not detected: a bare name with no title or patronymic if Nano is unavailable or misses it, street addresses, and free-text medical details.** Place names are deliberately kept (needed for response). Do not enter real data.
- **Prompt injection:** report text goes into a prompt; model output is validated against a strict schema, and urgency cannot fall below the rule floor, but the model could still mis-extract adversarial text.
- **Cloud quota:** subject to Firebase AI Logic rate limits; errors are shown to the user.
- **Not an official system:** decision support only.
