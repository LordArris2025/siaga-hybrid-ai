# Try the live app (for judges)

**Live app:** https://siaga-hybrid-ai.web.app (no login, free, stays up through the judging period)

## Before you start (20 seconds)
| You need | Why |
|---|---|
| **Desktop Chrome** (version 139 or newer; we tested 158) | Gemini Nano, the on-device model, exists only in desktop Chrome. Mobile Chrome, Safari and Firefox open the app but run it in limited (rules) mode |
| About 22 GB free disk, first run only | Chrome downloads the model once (can take several minutes) |
| A click on **Start on-device AI** | Chrome requires a user gesture before it starts or downloads the model. If the model is already on your computer, Siaga tries to start it by itself when the page opens |

If Nano is not available, Siaga says so and keeps working in a clearly labelled limited mode (keyword rules). That is the designed fail-closed behaviour: personal data never falls back to the cloud.

## A good first two minutes
1. Open the live link in desktop Chrome. Press **Start on-device AI** (top left, next to the Siaga name). Wait for the green "On-device AI ready".
2. **Reports → Flood sample.** Watch each report go through reading, Nano extraction, rule check, name detection and saving. Each card shows urgency, needs, a verbatim evidence sentence and the route used ("on-device (Nano)").
3. **Status → Disconnect** (or DevTools → Network → Offline), then add or import another report. It still works: the cloud is not needed to triage.
4. **Shelter register → Load sample register**, then **Sitrep & Wire**. The Wire view shows the exact text that would leave the device: names, ID numbers and phone numbers are tokens such as `[NRIC_1]`, and `leakCheck` shows PASS.
5. **Reconnect**, press **I approve**, and read the cloud situation report (a few seconds).

## Use your own reports
- Paste text into **Reports** (separate several reports with a blank line), or press **Import file** and choose a **PDF, Word (.docx), .txt, .md or .csv**. The file is read on your device and is never uploaded; you can edit the text before pressing **Analyse & save**.
- A scanned PDF (an image of text) has no text to read. Paste the text instead.
- English works best (Chrome's Prompt API officially lists English, Spanish and Japanese). Malay keywords are also understood by the rules.
- Please use fictional data. Ready-made test files are in [`samples/pack/`](../samples/pack/) (reports as .txt and PDF with photos, a shelter register CSV, a PII stress test).

## What is real and what is simulated
| Part | Status |
|---|---|
| Gemini Nano extraction, triage and name detection | Real, on your device |
| Masking, Wire view, leakCheck, App Check | Real |
| Cloud situation report | Real (Gemini through Firebase AI Logic) |
| Reports, names, ID and phone numbers, shelter register | Fictional, written for this project |
| Field photos in the sample PDFs | Real public-domain USGS photos, credited in [DATA_SOURCES.md](../DATA_SOURCES.md) |
| "Disconnect" button | Simulates a network outage for demos |

## Troubleshooting
| Symptom | Fix |
|---|---|
| Badge says "limited mode" | Use desktop Chrome 139+. Check `chrome://on-device-internals` for the model status. If needed enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and restart Chrome |
| Download seems stuck | The first download is large; keep the tab open. Free disk space if Chrome reports an error |
| Slow (7 to 25 s per report) | Normal: the model runs on your computer. The first report is the slowest |
| Situation report fails | Check the connection. A readable error is shown under the report; reports and the board are unaffected |
| Start button stays yellow after reload | Chrome did not allow a silent start; one click is enough |

## Open it on another device
![QR code for the live app](images/live-app-qr.png)

Scan to open https://siaga-hybrid-ai.web.app (use desktop Chrome for the on-device AI).

## More documentation
[How it works (flood walkthrough)](HOW_IT_WORKS.md) · [Architecture](ARCHITECTURE.md) · [Data and interfaces](INTERFACES.md) · [User guide](USER_GUIDE.md) · [Testing](TESTING.md) · [Setup from source](SETUP_FIREBASE.md) · [JUDGES.md](../JUDGES.md) · [COMPLIANCE.md](../COMPLIANCE.md)
