# User guide

## Screens
| Screen | What you do |
|---|---|
| **Header button** | **Start on-device AI** sits next to the Siaga name on every tab. Chrome needs one click to start Gemini Nano (and to download it the first time). If the model is already on your computer, Siaga tries to start it by itself when the page opens. |
| **Reports** | Type, paste or import (PDF, Word .docx, .txt, .md, .csv) one or many reports. Files are read on your device and never uploaded; a scanned (image-only) PDF has no text and cannot be read, so paste the text instead. Separate reports with a blank line (paragraphs in a PDF or Word file become separate reports) (separate reports with a blank line), or load a sample. `samples/pack/` holds a full synthetic test pack (see its README); `samples/field_reports.txt` has 5 quick ones. |
| **Shelter register** | Add or load fictional evacuees (or import CSV). Names are kept on this device and used to mask names everywhere. |
| **Sitrep & Wire** | Review the exact sanitised payload, see the `leakCheck` result, approve, and generate the cloud situation report (needs a connection and Firebase config). |
| **Status** | Start Gemini Nano (a click is required the first time) and simulate a network outage for demos. |

## Reading the priority board
- Cards are sorted by urgency (5 Critical, 4 High, 3 Elevated, 2 Moderate, 1 Low), with hazard, location, people stated, needs, vulnerable people and the verbatim evidence sentence.
- **Processed** shows the route and the time: `on-device (Nano)` means Gemini Nano on this computer; `rules (limited mode)` means Nano was not used. The brackets show how long extraction and name detection took.
- **Solid tags** are confirmed by the keyword rules. **Dashed tags with "?"** were proposed only by the on-device AI and are not confirmed; treat them as hints. If the AI proposes more than three unconfirmed flags they are all ignored and the card says so.
- The AI can raise urgency by at most one level above the rule baseline, and it can never lower it below the rule floor.

## While reports are being analysed
A checklist under the spinner shows the current step for each report: reading, Gemini Nano extraction, checking against the rules, name detection, saving. Gemini Nano runs on your computer, so each report takes roughly 7 to 25 seconds (the first one is slowest because Chrome loads the model). A spinner shows "report N of M" with elapsed seconds, cards appear one by one, and **Stop** cancels the rest. Measured timings are in `eval/RESULTS.md`.

## Situation report
On **Sitrep & Wire**, check the Wire view and the leakCheck result, then press approve. A checklist shows masking, the final leakCheck, sending to Gemini and receiving the report, with elapsed time. The report is shown formatted (headings, bold, bullets) and can be copied. If it fails, the message says why (for example App Check or no connection).

## Badges
The header badges show Online/Offline and the on-device AI state (green when Nano is ready). Use fictional data only. Siaga is a prototype and not an official system; in an emergency call 999.
