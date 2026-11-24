# Evaluation results (v17)

## Rule extractor (deterministic baseline and safety floor)
Primary dataset: `eval/reports.json`, **20** hand-written synthetic English reports (including hard cases). Reproduce: `npx vite-node eval/run.ts`. A secondary Malay version of the same 20 reports is in `eval/reports_ms.json` (`npx vite-node eval/run.ts ms`).

| Metric | English set (v17) | Malay set (v17) |
|---|---|---|
| Hazard accuracy | 100.0% (20/20) | 95.0% (19/20) |
| people_affected exact (13 labelled) | 84.6% (11/13) | 84.6% (11/13) |
| Vulnerable precision / recall | 90.0% / 100.0% | 90.0% / 100.0% |
| Needs precision / recall | 95.0% / 95.0% | 100.0% / 95.0% |
| Urgency exact | 60.0% | 60.0% |
| Urgency within ±1 | 100.0% | 100.0% |
| Under-triaged by 2 or more levels | 0 | 0 |

**Caveat:** the keyword rules were extended after seeing both these sets and the failures the sample pack exposed (whole-word matching, negations, SMS wording), so the numbers are optimistic (tuned on the data they are measured on). The one Malay hazard miss ("Kg Tok Bali, rumah roboh…") contains no hazard word at all. Urgency from rules alone is weak by design; the floor is a safety net, not the triage engine.

## Gemini Nano (on-device)
**Not yet measured.** Pending a real Chrome run. Will report: extraction accuracy on the English set, latency, and failure cases.

## Privacy canary
`tests/e2e.mjs`: 0 occurrences of the synthetic PII values in the Wire payload; 0 external requests. Includes a report with unregistered titled names ("Mr Ahmad Faizal bin Hassan", "Mrs Zainab binti Omar"), which are masked by rules. Bare names without title or patronymic are covered only by the Nano pass, which is **not yet measured**; see ARCHITECTURE known limitations.
