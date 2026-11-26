# Security

Siaga is a contest prototype. It has no server of its own, no accounts and no stored secrets.

## What is protected and how
- **Personal data** is masked on the device and checked by `leakCheck` before anything is sent; the user approves the exact payload ([docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) section 5).
- **Cloud calls** go through Firebase AI Logic and are protected by Firebase App Check (reCAPTCHA Enterprise). The web API key is public by design and is restricted to the hosting domains and the Firebase APIs.
- **Secrets**: `.env.local` is git-ignored, `.env.example` is the template, and `scripts/prepublic-check.sh` scans the tree and the history for keys and App Check debug tokens. A debug token is for local development only and must never be committed.
- **Untrusted input**: report text and model output are validated against a strict schema; a verbatim evidence quote is required.

## Known risks
Prompt injection in report text could still make the model mis-extract; urgency cannot fall below the rules floor. Name detection has gaps (see Known limitations in the architecture document).

## Reporting a problem
Open an issue in the repository, or contact the author through the Devpost project page. Do not include real personal data or keys.
