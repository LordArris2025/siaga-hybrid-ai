# User guide

Siaga helps a coordinator turn a pile of messy field reports into a ranked to-do list, without sending victims' names or ID numbers anywhere. Use **desktop Chrome**. Use fictional data only: Siaga is a prototype and not an official system. In an emergency call 999.

Live app: https://siaga-hybrid-ai.web.app (no login). The first two minutes, step by step, are in [LIVE_APP_FOR_JUDGES.md](LIVE_APP_FOR_JUDGES.md); a flood example explained in detail is in [HOW_IT_WORKS.md](HOW_IT_WORKS.md).

![Header and Status tab](screenshots/07_header_status.png)

## 1. Start (once per visit)
1. Open the app in desktop Chrome.
2. Click **▶ Start on-device AI (Gemini Nano)** in the header (amber and pulsing). Chrome needs one click to start Gemini Nano, and the first time it downloads the model (several minutes; the button shows progress). If the model is already on your computer, Siaga tries to start it by itself when the page opens and the button turns green: **✓ On-device AI ready**.
3. If Nano is not available (another browser, not enough disk), the app still works in a clearly labelled **limited mode** that uses keyword rules only; each card says "rules (limited mode)".

The badge on the right shows **Online** or **Offline · everything on-device**.

## 2. The four screens
| Screen | What you do |
|---|---|
| **Reports** | Type, paste or import field reports and see the ranked priority board |
| **Shelter register** | Add fictional evacuees; their names are then masked everywhere |
| **Sitrep & Wire** | Check exactly what would leave the device, approve, and generate the situation report |
| **Status** | Start Nano, simulate a network outage, see the cloud configuration |

## 3. Reports
![Priority board](screenshots/05_priority_board.png)

**Add reports** in any of three ways:
- Type or paste text in the box. Put a blank line between reports.
- Press **Import file (PDF, Word, .txt)** and choose a PDF, a Word (.docx), or a .txt / .md / .csv file. Paragraphs in a PDF or Word file become separate reports. The file is read on your computer and never uploaded, and the text appears in the box so you can check and edit it before analysing. Limits: 8 MB, 40 PDF pages, 30,000 characters. A scanned, image-only PDF has no text, so Siaga says so; paste the text instead.
- Press **Flood sample**, **Landslide sample** or **Quake sample** to load synthetic example reports.

Then press **Analyse & save**. A checklist shows each step for the current report (reading, Gemini Nano extraction, checking against the rules, name detection, saving) with elapsed time and a **Stop** button. On a laptop each report takes roughly 7 to 25 seconds; the first is slowest because the model loads. Everything is saved in your browser (IndexedDB) and survives a refresh. **Clear all** removes everything.

**The four counters** at the top show reports received, critical (urgency 5), high (urgency 4) and people affected (as stated in the reports).

### Reading a card on the priority board
- Cards are sorted by urgency: 5 Critical, 4 High, 3 Elevated, 2 Moderate, 1 Low.
- Each card shows hazard, location, people stated, **needs** and **vulnerable groups** as tags, and the **verbatim evidence sentence** from the report so you can verify it.
- **Solid tags** are confirmed by the keyword rules. **Dashed tags with "?"** were proposed only by the on-device AI; treat them as hints. If the AI proposes more than three unconfirmed flags they are all ignored and the card says so.
- Under the quote, **Processed** shows the route and time: `on-device (Nano)` means Gemini Nano on this computer; `rules (limited mode)` means Nano was not used. The brackets show how long extraction and name detection took.
- The AI can raise urgency by at most one level above the rule baseline and can never lower it below the rule floor ([how triage works](ARCHITECTURE.md#4-triage-rules-and-model-together)).

## 4. Shelter register
![Shelter register](screenshots/03_register.png)

Add people staying in a shelter with **Add person**, press **Load sample register** for fictional people, or **Import CSV**. These names stay on this device. Siaga uses them to recognise and mask those people wherever their names appear in a report. Use fictional names only.

## 5. Sitrep & Wire
![Wire view](screenshots/02_wire_view.png)

1. **Wire view** shows the exact text that would be sent to the cloud, after masking. Names, national ID numbers and phone numbers are replaced by tokens such as `[NAME_1]` and `[NRIC_1]`.
2. **leakCheck** scans that text once more. If any personal data is still found, sending is blocked. `leakCheck: PASS, 0 PII detected` means it is clean.
3. Press **I approve: send to cloud & generate sitrep**. Nothing is sent before you press this. A checklist shows masking, the final leakCheck, sending to Gemini (App Check verified) and receiving the report, with elapsed time. It takes a few seconds.
4. The situation report appears formatted (summary, most critical areas, needs by priority). **Copy text** copies it.

![Situation report](screenshots/06_sitrep.png)

The cloud sees only tokens, so the report also contains tokens. The token-to-name map lives only in this browser tab's memory and is never stored or sent. Needs a connection; offline, everything else keeps working.

## 6. Offline
Go to **Status** and press **Disconnect** (or use DevTools, Network, Offline). Reading, analysing, saving, importing and the Wire view all keep working; only the cloud situation report needs a connection. Press **Reconnect** when finished.

## 7. Troubleshooting
| Problem | What to do |
|---|---|
| The header button stays amber | Click it once. The first run downloads the model and can take several minutes |
| "On-device AI unavailable" or cards say "rules (limited mode)" | Use desktop Chrome 139 or newer, with about 22 GB free disk. Check `chrome://on-device-internals` |
| Import says no selectable text | The PDF is a scan (a picture). Paste the text instead |
| Sitrep fails | Check you are online and press approve again. If it persists, see [SETUP_FIREBASE.md](SETUP_FIREBASE.md) (App Check, web config) |
| Odd tags on a card | Dashed tags with "?" are unconfirmed AI hints. Solid tags are rule-confirmed |

Mobile Chrome does not support Gemini Nano; the layout still works on a phone but with limited mode only.
