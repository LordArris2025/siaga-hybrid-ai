# Evaluation results (v10)

## Rule extractor (deterministic baseline and safety floor)
Dataset: `eval/reports.json`, **20** hand-written synthetic reports (Malay/English, including hard cases). Reproduce: `npx vite-node eval/run.ts`.

| Metric | Before vocabulary update | After |
|---|---|---|
| Hazard accuracy | 70.0% (14/20) | 95.0% (19/20) |
| people_affected exact (13 labelled) | 76.9% | 76.9% |
| Vulnerable precision / recall | 90.0% / 100.0% | 90.0% / 100.0% |
| Needs precision / recall | 75.0% / 75.0% | 75.0% / 75.0% |
| Urgency exact | 50.0% | 50.0% |
| Urgency within ±1 | 70.0% | 70.0% |
| Under-triaged by 2 or more levels | 4 | 4 |

**Caveat:** the hazard vocabulary was extended after seeing this same set, so the "After" hazard number is optimistic (tuned on the test data). Urgency from rules alone is weak by design; the floor is a safety net, not the triage engine.

## Gemini Nano (on-device)
**Not yet measured.** Pending a real Chrome run. Will report: extraction accuracy on this set, Malay vs English, latency, and failure cases.

## Privacy canary
`tests/e2e.mjs`: 0 occurrences of the synthetic PII values in the Wire payload; 0 external requests. Includes a report with unregistered titled names ("Encik Ahmad Faizal bin Hassan", "Mak cik Zainab binti Omar"), which are masked by rules. Bare names without title or patronymic are covered only by the Nano pass, which is **not yet measured**; see ARCHITECTURE known limitations.
