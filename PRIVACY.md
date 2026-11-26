# Privacy (written from the code)

## What is handled and where it lives
| Data | Where it lives | Leaves the device? |
|---|---|---|
| Field reports (typed, pasted, or read from PDF, Word or text files) | IndexedDB on this device | Only as sanitised text, after the user approves in the Wire view |
| Shelter register (fictional people in the demo) | IndexedDB on this device | Never as names; masked wherever it appears |
| Files the user imports | Read in the browser, not uploaded, not stored (only the extracted text the user saves) | No |
| PII token map (vault) | RAM only, lost when the tab closes | Never |
| Cloud situation report payload | Built in the browser | Yes, to Gemini via Firebase AI Logic, only after leakCheck passes and the user approves |
| App Check / reCAPTCHA handshake | Google endpoints | Contains no report data |

## Rules the code enforces
1. Anything that may contain personal data uses `ONLY_ON_DEVICE` inference. If Nano is unavailable the app uses local rules, never the cloud (`extractReport` also refuses a cloud-routed answer).
2. Personal data is replaced by tokens before anything is built for the cloud: validated NRIC, card, phone, e-mail, house number plus street, names from the shelter register, titled or patronymic names, and names found by an on-device Nano pass (checked verbatim).
3. `leakCheck` blocks the send if any original value known to the vault, or anything the scanner flags, is still in the payload. It runs in the Wire view and again inside `sitrep()`.
4. The user sees the exact payload and must approve it.
5. No accounts, no analytics, no cookies set by the app itself (Firebase and reCAPTCHA may use their own browser storage), no server of ours, no logging of report content.

## Retention and deletion
Reports and the register stay in the browser's IndexedDB until the user presses **Clear all** or clears site data. The token map is never stored. Closing the tab destroys it.

## Residual risks (stated honestly)
- A bare personal name with no title or patronymic can be missed if Nano does not catch it.
- Street addresses without a house number, and free-text medical details, are not detected.
- Place names are kept on purpose (responders need them).
- The sanitised text is sent to Google's Gemini service through Firebase AI Logic; its handling is governed by Google's terms for the Gemini Developer API.
- This is a prototype: **use fictional data only.** Do not enter real victim information.
