# Testing
| Command | What it checks |
|---|---|
| `npm test` | 34 unit tests: document import (txt, limits, errors), validators (shared vectors), scanner, vault tokens, name scanner, leakCheck, schema validation, rules, urgency floor |
| `npm run build && node tests/e2e.mjs` | Real Chromium: with the network off, sample reports are extracted and saved; critical reports flagged urgency 5; the Wire payload contains none of the synthetic PII values; leakCheck passes; PDF and Word import works offline (paragraphs become separate reports; a scanned PDF gives a clear message); zero requests leave localhost |
| `npx vite-node eval/run.ts` | Rule extractor against 20 labelled reports (see eval/RESULTS.md) |

Playwright is used by `tests/e2e.mjs` but is not listed in `package.json`; install it and Chromium separately. Tested manually on a real machine: Gemini Nano on Chrome 158 (see `eval/RESULTS.md`) and the cloud situation report with App Check (debug token). Also tested manually on the live Firebase Hosting URL (Nano, Wire view, cloud situation report with production App Check and a restricted web API key). Not yet tested: import of PDFs and Word files from real judges' documents (tested with generated fixtures only).
