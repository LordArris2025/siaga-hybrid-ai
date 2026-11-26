# Testing

## Commands
| Command | What it checks |
|---|---|
| `npm test` | 34 unit tests (below), about 2 seconds |
| `npm run build && node tests/e2e.mjs` | End-to-end in real Chromium with the network off (10 checks, below) |
| `npx vite-node eval/run.ts` | Rule extractor against 20 labelled English reports; `npx vite-node eval/run.ts ms` for the Malay set (results in [eval/RESULTS.md](../eval/RESULTS.md)) |
| `npm run build` | Type check (`tsc --noEmit`) and production build |
| `bash scripts/prepublic-check.sh` | Scans the tree and git history for keys and App Check debug tokens, and fails while placeholders are still pending (by design, until submission day) |

Playwright is used by `tests/e2e.mjs` but is not in `package.json`. Install it once: `npm i -D playwright && npx playwright install chromium`.

## Unit tests (34)
| File | Tests | Covers |
|---|---|---|
| `tests/docImport.spec.ts` | 5 | Text normalisation; plain text, markdown and CSV import; unsupported types, empty files and oversized files give readable messages |
| `tests/privacy.spec.ts` | 17 | National ID, phone and card validators against shared vectors (`tests/vectors.json`); scanner finds fake-but-valid PII; vault tokenises, reuses tokens, restores locally; `leakCheck` blocks raw payloads and catches PII the vault never saw; titled and patronymic names; places are not names; model-suggested names must appear verbatim; address, card spacing and "Saya <Name>" masking; CSV register parsing; Malay word edge cases ("bantuan" is not "tua") |
| `tests/split.spec.ts` | 2 | Splitting pasted text into reports on blank lines |
| `tests/triage.spec.ts` | 10 | Hazard, people, vulnerable and needs extraction; model cannot lower urgency below the floor and can raise by at most one level; too many model-only flags are discarded; JSON repair and fenced JSON; evidence quote must exist in the source; out-of-range fields are sanitised |

## End-to-end checks (10, `tests/e2e.mjs`)
Run in real Chromium against the production build, with the network off after the page and readers have loaded.
1. Six reports extracted and saved with no network.
2. Critical reports flagged urgency 5.
3. Canary: none of the synthetic personal-data values (registered and unregistered names, ID, phone) appear in the Wire payload.
4. The payload uses tokens.
5. A place name containing a title word is kept.
6. `leakCheck` passes.
7. Import of a `.docx` offline, paragraphs separated by a blank line.
8. Import of a `.pdf` offline, two paragraphs.
9. Import of a scanned (empty) PDF offline gives a clear message and no crash.
10. Zero outbound requests to any other origin.

## Manual tests done on real hardware
| What | Result |
|---|---|
| Gemini Nano on desktop Chrome 158 (Apple Silicon), 6 flood reports | 6 of 6 on-device, 7 to 24 s each ([eval/RESULTS.md](../eval/RESULTS.md)) |
| Live Firebase Hosting URL: Nano, Wire view, cloud situation report | Works with production App Check and a restricted web API key |
| Header Nano button | Shows the ready state once the model is on the device (auto-start without a click is designed for that case and is not separately measured) |

## Manual checklist before submission
1. Open the live URL in a fresh Chrome profile: the page loads, the header explains the name, the status shows offline or online correctly.
2. Reports, then Load flood sample: six cards with route badges.
3. Disconnect the network and add a report: it still works.
4. Sitrep and Wire: tokens only, `leakCheck` PASS, approve, situation report arrives.
5. Import a PDF and a Word file of your own.
6. In a browser without Nano (Safari or mobile): the app shows limited mode and sends nothing to the cloud.

## Not tested
- Import of PDFs and Word files from real third-party documents (tested with generated fixtures only).
- Name detection on bare names without a title or patronymic is not measured.
- Other desktop platforms than macOS on Apple Silicon for Gemini Nano.
- Load or stress testing; the cloud step is bound by Firebase free-tier limits.
