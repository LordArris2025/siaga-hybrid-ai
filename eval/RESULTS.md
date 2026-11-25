# Evaluation results (v28)

## Rule extractor (deterministic baseline and safety floor)
Primary dataset: `eval/reports.json`, **20** hand-written synthetic English reports (including hard cases). Reproduce: `npx vite-node eval/run.ts`. A secondary Malay version of the same 20 reports is in `eval/reports_ms.json` (`npx vite-node eval/run.ts ms`).

| Metric | English set (v24) | Malay set (v17) |
|---|---|---|
| Hazard accuracy | 100.0% (20/20) | 95.0% (19/20) |
| people_affected exact (13 labelled) | 84.6% (11/13) | 84.6% (11/13) |
| Vulnerable precision / recall | 90.0% / 100.0% | 90.0% / 100.0% |
| Needs precision / recall | 95.0% / 95.0% | 100.0% / 95.0% |
| Urgency exact | 60.0% | 60.0% |
| Urgency within ±1 | 100.0% | 100.0% |
| Under-triaged by 2 or more levels | 0 | 0 |

**Caveat:** the keyword rules were extended after seeing both these sets and the failures the sample pack exposed (whole-word matching, negations, SMS wording), so the numbers are optimistic (tuned on the data they are measured on). The one Malay hazard miss ("Kg Tok Bali, rumah roboh…") contains no hazard word at all. Urgency from rules alone is weak by design; the floor is a safety net, not the triage engine.

## Observed Gemini Nano behaviour, second real run (v24)
Same machine and sample (6 flood reports). Observation, not a benchmark.

| Observation | Detail |
|---|---|
| Processed on-device | 6 of 6 (v21: 5 of 6) |
| Time per report | 7.3 to 24.3 s; the first report (model load) was slowest; total about 81 s for 6 reports |
| Over-flagging | The Kg Tok Bali report now shows only food, water, shelter at urgency 3 (v21: medical, evacuate and four vulnerable flags at urgency 5) |
| Remaining over-flagging | The "water is receding" report received 6 model-only flags (all shown as unconfirmed). v24 discards more than 3 model-only flags |
| Urgency vs labelled expectation | Dialysis report scored 3 (labelled 4): model proposed no more than the rule baseline |

## Observed Gemini Nano behaviour (first real run, v21)
Chrome 158 on Apple Silicon (MacBook Air), Firebase AI Logic `ONLY_ON_DEVICE`, the 6-report flood sample. This is an observation, not a benchmark.

| Observation | Count / detail |
|---|---|
| Reports processed on-device by Nano | 5 of 6 |
| Fell back to rules | 1 of 6 (Nano returned JSON with a trailing comma) |
| Clear over-flagging by Nano | 1 of 6: a plain "houses damaged, hungry, need water" report got medical, evacuate and all four vulnerable flags, so urgency 5 |
| Correct, well-grounded extractions | the rest (hazard, place, people count, vulnerable groups) |

Changes made in v23 because of this: (1) trailing-comma repair plus one retry before falling back to rules; (2) flags only the model proposed are shown as unconfirmed ("?" tag), and the model may raise urgency by at most one level over the rule baseline; (3) the rules now also find places introduced by "in/at/near" and place words (Kampung, Taman, Jalan...). Nano has not yet been re-measured after these changes.

## Gemini Nano (on-device)
**Not yet measured.** Pending a real Chrome run. Will report: extraction accuracy on the English set, latency, and failure cases.

## Privacy canary
`tests/e2e.mjs`: 0 occurrences of the synthetic PII values in the Wire payload; 0 external requests. Includes a report with unregistered titled names ("Mr Ahmad Faizal bin Hassan", "Mrs Zainab binti Omar"), which are masked by rules. Bare names without title or patronymic are covered only by the Nano pass, which is **not yet measured**; see ARCHITECTURE known limitations.
