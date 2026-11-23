# Privacy (written from the code)
| Data | Where it lives | Leaves the device? |
|---|---|---|
| Field reports, shelter registry | IndexedDB on this device | Only as sanitised text, after the user approves in the Wire view |
| PII token map (vault) | RAM only, lost when the tab closes | Never |
| Cloud sitrep payload | Built in the browser | Yes, to Gemini via Firebase AI Logic, only after leakCheck passes |
Anything that may contain PII uses ONLY_ON_DEVICE inference; if Nano is unavailable the app falls back to local rules, never to the cloud.
No accounts, no analytics. Demo data is synthetic.
