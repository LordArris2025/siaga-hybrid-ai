# How Siaga works: a flood walkthrough

This page follows six synthetic flood reports through Siaga from start to finish. All names, ID numbers and phone numbers are fictional.

## The idea in one paragraph
A field officer types a report. Siaga understands and triages it **on the computer itself** (Gemini Nano in Chrome, no network needed). Personal data is replaced by tokens on the device. The user reviews the exact text that would leave the device, approves it, and only then does Gemini in the cloud write the situation report for the operations manager.

## The six example reports
| # | Report (short) |
|---|---|
| 1 | Kg Tok Bali: houses damaged, 5 families homeless, hungry, need drinking water |
| 2 | A woman (name, ID number and phone in the text) is 8 months pregnant in Kampung Pahi, knee-deep water, needs a clinic |
| 3 | Kampung Pahi: water rising fast, 12 people trapped on a roof including a baby and an elderly woman, boat needed urgently |
| 4 | Jalan Kuala: water receding, no injuries, only help cleaning mud |
| 5 | A dialysis patient (name and ID in the text) in Taman Seri Murni needs transport to hospital tomorrow morning, road closed by flood |
| 6 | The road to Taman Seri Murni is under water, about 30 people to evacuate, 2 in wheelchairs |

## End-to-end flow
```mermaid
flowchart TD
  A[1 Field report text] --> B[2 Keyword rules: urgency floor]
  B --> C[3 Gemini Nano on-device: extract facts as JSON]
  C --> D[4 Validate: evidence quote required, AI-only flags marked ?, over-flagging discarded]
  D --> E[5 Priority board: urgency 5 to 1]
  E --> F[6 Mask names, ID numbers, phones as tokens, RAM only]
  F --> G[7 Wire view + leakCheck + user approves]
  G --> H[8 App Check token + Gemini in the cloud]
  H --> I[9 Situation report, no personal data]
  subgraph ON_DEVICE [Runs on this computer]
    B
    C
    D
    E
    F
    G
  end
```

## What happens to the flood reports
1. **Understand (steps 2 to 4).** Report 3 contains "trapped", "roof", "baby", "boat". The rules set a high urgency floor. Nano extracts location (Kampung Pahi), 12 people, need (rescue boat), vulnerable (infant, elderly) and a verbatim evidence sentence. A claim without a matching quote from the report is dropped.
2. **Do not trust the small model blindly.** On report 4 (water receding, no injuries) Nano once proposed several needs the text never mentions. Siaga lets the model raise urgency by at most one level, never go below the rule floor, marks AI-only flags with a dashed "?" tag, and discards all of them if there are more than three. Report 4 stays low priority.
3. **Priority board (step 5).** Trapped people and the pregnant woman rise to Critical. Mud clean-up stays at the bottom. On this sample: 6 reports, 2 critical, 1 high, 47 people affected.
4. **Mask (step 6).** Reports 2 and 5 contain personal data. Before anything leaves, "Mrs <name> (IC <number>, tel <number>)" becomes "Mrs [NAME_1] (IC [NRIC_1], tel [PHONE_1])". Place names stay because rescuers need them. The token map is held in memory only.
5. **Review and approve (step 7).** The Wire view shows exactly the text that will be sent. `leakCheck` must pass (0 personal data found), otherwise sending is blocked. Nothing is sent until the user presses approve.
6. **Cloud report (steps 8 and 9).** Firebase App Check proves the call comes from this app. Gemini writes a situation report: summary, most critical areas (Kampung Pahi, Taman Seri Murni, Kg Tok Bali) and needs by priority (boat for 12, evacuation of 30 including wheelchair users, dialysis transport tomorrow).

## What stays on the device and what leaves
| Data | Stays on device | Sent to cloud |
|---|---|---|
| Original report text | Yes | No |
| Names, ID numbers, phones, e-mails, cards | Yes (RAM) | No, only tokens |
| Shelter register | Yes (IndexedDB) | No |
| Extracted facts (location, needs, counts) | Yes | Yes, after masking and approval |
| Gemini Nano | Runs in Chrome | No |

## Progress you can see while it runs
Nothing runs silently. The Reports tab shows a spinner, "report N of M", elapsed seconds and a Stop button, plus a checklist for the current report: reading, Nano extraction, checking against the rules, name detection, saving. The Sitrep tab shows its own checklist: masked, final leakCheck, sending to Gemini, report received, with elapsed time and a readable message if something fails (for example an App Check problem). Start Nano shows model download progress.

## Why App Check (reCAPTCHA)
The Firebase web config is public by design. Without App Check anyone could copy it and spend the Gemini quota from another site. App Check attaches a token that proves the request comes from this registered app, so other callers are refused. Only the cloud situation report uses it; Nano never calls the cloud.

## Verified on real hardware
- Gemini Nano on desktop Chrome 158 (Apple Silicon): all six flood reports processed on-device, 7 to 24 s each (see `eval/RESULTS.md`).
- Cloud situation report through Firebase AI Logic with App Check (debug token in development): generated from the masked payload, no personal data in the output.

## Honest limits
Decision support only, not an official system. Nano is Chrome desktop only and takes several seconds per report. A bare name with no title or patronymic can be missed if Nano does not catch it. Use synthetic data only. In an emergency call 999.
