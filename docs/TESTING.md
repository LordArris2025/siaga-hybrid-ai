# Testing
| Command | What it checks |
|---|---|
| `npm test` | 28 unit tests: validators (shared vectors), scanner, vault tokens, name scanner, leakCheck, schema validation, rules, urgency floor |
| `npm run build && node tests/e2e.mjs` | Real Chromium: with the network off, sample reports are extracted and saved; critical reports flagged urgency 5; the Wire payload contains none of the synthetic PII values; leakCheck passes; zero requests leave localhost |
| `npx vite-node eval/run.ts` | Rule extractor against 20 labelled reports (see eval/RESULTS.md) |

Playwright is used by `tests/e2e.mjs` but is not listed in `package.json`; install it and Chromium separately. Not yet tested: real Gemini Nano, real cloud calls, App Check, hosting.
