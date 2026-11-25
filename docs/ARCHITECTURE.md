# Architecture

## Data flow
```
field report text
   │ (device only)
   ▼
Gemini Nano via Firebase AI Logic (ONLY_ON_DEVICE)  ──fail──► local rules (never cloud)
   │ JSON → validateReport (verbatim evidence quote check)
   ▼
mergeWithRules: urgency = max(model, rule floor)  → IndexedDB (device only)

shelter register names → Vault (RAM)           reports → scan + Vault.sanitize → tokens
   ▼
Wire view shows payload → leakCheck → user approves → Gemini cloud (ONLY_IN_CLOUD) → situation report
```

## Modules
| Path | Role |
|---|---|
| `src/ai/client.ts` | Firebase init, hybrid models, extraction, payload building, cloud sitrep |
| `src/ai/prompts.ts` | System prompts |
| `src/privacy/validators.ts` | NRIC (date + place code), Luhn card, Malaysian phone |
| `src/privacy/regexScanner.ts` | Finds validated PII spans |
| `src/privacy/nameScanner.ts` | Title/patronymic name rules and verbatim validation of model-proposed names |
| `src/privacy/vault.ts` | Token map, RAM only, registered-name masking |
| `src/privacy/leakCheck.ts` | Final gate before any cloud call |
| `src/triage/schema.ts` | Type, JSON extraction, strict validation of model output |
| `src/triage/rules.ts` | Deterministic extractor and urgency floor |
| `src/storage.ts` | IndexedDB wrapper |
| `src/main.ts` | Four screens |

## Inference modes and why
| Task | Mode | Reason |
|---|---|---|
| Extract/triage (may contain PII) | `ONLY_ON_DEVICE` | Throws if Nano is unavailable; no silent cloud fallback |
| Situation report | `ONLY_IN_CLOUD` | Sanitised payload only; `leakCheck` re-run inside `sitrep()` |

## How the model and rules are combined
Nano proposes a structured report; the deterministic rules check it. Flags confirmed by the rules are shown normally; flags only the model proposed are shown as unconfirmed. Urgency starts at the rule baseline, the model can raise it by at most one level, and it can never go below the rule floor. This bounds over-triage by a small on-device model (observed in the first real run, see `eval/RESULTS.md`).

## Reliability layers around Nano
- **Two on-device passes per report:** (1) structured extraction, (2) name detection for masking. Both are `ONLY_ON_DEVICE`. Timing of each is shown on the card.
- **Validation:** JSON is repaired (trailing commas) and retried once; each model claim needs a verbatim evidence quote or it is dropped.
- **Over-flag guard:** more than three model-only flags are all discarded (the card says how many).
- **Fallback:** if Nano is unavailable or fails, the rule extractor runs (limited mode); it also sets the urgency floor.
- **App Check:** AI Logic calls are protected by App Check (reCAPTCHA Enterprise; debug token in dev only, never committed). Setup: `docs/SETUP_FIREBASE.md`.
- **UI:** reports run sequentially with a spinner, elapsed time, a Stop button and a step checklist driven by stage callbacks from `extractReport` and `sitrep` (`src/main.ts`, `runBatch`, `stepsHtml`). The Gemini report is rendered through a small escape-first markdown renderer.

## Known limitations
- **Nano availability:** Chrome desktop only; needs a model download and roughly 22 GB free disk; not in mobile Chrome. If unavailable, the app uses limited rules mode.
- **Language:** Chrome's Prompt API lists English, Spanish and Japanese. The app, samples and eval are English. Malay input is not guaranteed on Nano; the rules also contain Malay keywords as a secondary, lightly tested extra, and always supply the safety floor.
- **On-device context:** single turn, about 9,216 tokens on web. Reports are short; long inputs are not sent to Nano.
- **PII coverage:** validated IDs, phones, cards, e-mails and names in the shelter register are masked. Names inside free text are masked when introduced by a title or a Malay-style patronymic (e.g. "Mr Ali bin Abu", "Dr Lim", "Rosli bin Abu"), by rules, and, when Nano is usable, by an on-device name-extraction pass (verbatim-checked). **Still not detected: a bare name with no title or patronymic if Nano is unavailable or misses it, street addresses, and free-text medical details.** Place names are deliberately kept (needed for response). Do not enter real data.
- **Prompt injection:** report text goes into a prompt; model output is validated against a strict schema, and urgency cannot fall below the rule floor, but the model could still mis-extract adversarial text.
- **Cloud quota:** subject to Firebase AI Logic rate limits; errors are shown to the user.
- **Not an official system:** decision support only.
