# Data and interfaces

Siaga has no server of its own, so there is no REST API. The interfaces are the data shapes below, the three prompts, the browser storage, the configuration and the network calls the app makes.

## 1. The field report record (`src/triage/schema.ts`)
Gemini Nano is asked for one JSON object. It is validated before use (unknown values dropped, `urgency` forced to 1 to 5, `evidence_quote` must be an exact substring of the report).

```json
{
  "hazard": "flood",
  "location_text": "Kampung Pahi",
  "people_affected": 12,
  "vulnerable": ["infant", "elderly"],
  "needs": ["rescue", "evacuate"],
  "urgency": 5,
  "evidence_quote": "Water is rising fast in Kampung Pahi",
  "unconfirmed": ["evacuate"],
  "discarded": 0
}
```
| Field | Values |
|---|---|
| `hazard` | `flood`, `landslide`, `quake`, `other` |
| `people_affected` | integer 0 to 99,999, or `null` when not stated |
| `vulnerable` | any of `elderly`, `infant`, `oku` (person with a disability), `pregnant` |
| `needs` | any of `evacuate`, `medical`, `food`, `water`, `shelter`, `rescue` |
| `urgency` | 1 Low, 2 Moderate, 3 Elevated, 4 High, 5 Critical |
| `evidence_quote` | verbatim sentence from the report that supports the record |
| `unconfirmed` | flags only the model proposed (set by the merge step, not by the model) |
| `discarded` | number of model-only flags thrown away because there were more than three |

## 2. The three prompts (`src/ai/prompts.ts`)
| Prompt | Used for | Mode |
|---|---|---|
| `EXTRACT_SYSTEM` | Return the JSON above for one report; "never invent facts"; `evidence_quote` must be an exact substring | `ONLY_ON_DEVICE` |
| `NAMES_SYSTEM` | List person names copied exactly from the text, as `{"names": [...]}` | `ONLY_ON_DEVICE` |
| `SITREP_SYSTEM` | Write a situation report from sanitised reports: summary, most critical areas, needs by priority, suggested actions; do not guess identities behind tokens; say it is decision support | `ONLY_IN_CLOUD` |

## 3. The wire payload (what may leave the device)
`buildPayload()` joins the sanitised reports, one per line. Example (synthetic data):
```
REPORT 1: Mrs [NAME_1] (IC [NRIC_1], tel [PHONE_1]) is 8 months pregnant in Kampung Pahi and must be taken to a clinic. The water is knee-deep.
REPORT 2: Water is rising fast in Kampung Pahi, 12 people are trapped on the roof of a house, including a baby and an elderly woman. A boat is needed urgently.
```
Token types: `NRIC`, `PHONE`, `EMAIL`, `CARD`, `NAME`, `ADDRESS`. Numbering restarts every session. The map from token to original value is held in RAM by the `Vault` and is never written to storage or sent anywhere.

## 4. Browser storage (`src/storage.ts`)
| IndexedDB database `siaga` (v1) | Content |
|---|---|
| `reports` | Original report text, the validated record, route (`on_device`, `rules`), timing, names found |
| `registry` | Shelter register entries (fictional people: name, ID, phone, special needs) |

"Clear all" empties a store. Nothing else is persisted (no cookies, no analytics, no accounts).

## 5. Configuration (`.env.local`, template `.env.example`)
| Variable | Meaning |
|---|---|
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` | Firebase web app config (public by design; restrict the key by domain) |
| `VITE_APPCHECK_SITE_KEY` | reCAPTCHA Enterprise site key for App Check |

Without these the app still runs, in local-rules mode. The values are read at build time and compiled into the static files.

## 6. Firebase products and models
| Item | Use |
|---|---|
| Firebase AI Logic (`firebase/ai`, `getAI` with `GoogleAIBackend`) | Hybrid inference: `InferenceMode.ONLY_ON_DEVICE` and `InferenceMode.ONLY_IN_CLOUD`, `initializeDeviceModel`, `InferenceSource` check |
| Gemini Nano (Chrome) | On-device extraction and name detection, through the Prompt API behind AI Logic |
| `gemini-3.5-flash-lite` | Cloud situation report |
| Firebase App Check (reCAPTCHA Enterprise) | Proves calls come from this app |
| Firebase Hosting | Serves the static app at `https://siaga-hybrid-ai.web.app` |

## 7. Network calls the app makes
| When | To | What is sent |
|---|---|---|
| Page load | Firebase Hosting (same origin) | Nothing; downloads the app files |
| Start of Firebase AI Logic / App Check | Google endpoints for App Check and reCAPTCHA | The App Check handshake (no report data) |
| After the user approves in the Wire view | Firebase AI Logic (cloud Gemini) | The sanitised payload only |
| Report extraction, names, file import, triage, register | None | Everything stays on the device |

In the offline end-to-end test (`tests/e2e.mjs`) the app made 0 requests to any other origin.
