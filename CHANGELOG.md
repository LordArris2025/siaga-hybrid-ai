# Changelog
## v10 (2026-11-23)
- run.sh (start/stop/status the local dev server and open Chrome) is now separate; update_siaga.sh only updates git (no server).

## v9 (2026-11-23)
- (superseded by v10) server start was inside update_siaga.sh.

## v8 (2026-11-23)
- Names in free text: rule-based title/patronymic detection (src/privacy/nameScanner.ts) plus an on-device Nano name pass (verbatim-validated); names stored locally with each report and masked in the cloud payload.
- 19 unit tests; e2e canary now includes unregistered names.

## v7 (2026-11-23)
- update_siaga.sh: same version is re-applied and pushed instead of refused (older still refused); if the GitHub repo was created with a .gitignore/README commit, it is merged in automatically (your files win).

## v6 (2026-11-23)
- Updater also looks in the parent folder for the zip; release zips are git-ignored so they are never committed.

## v5 (2026-11-23)
- update_siaga.sh now ships inside every release zip (and the repo root): auto-detects the newest siaga_vN.zip, supports --dry-run, updates itself safely.

## v4 (2026-11-23)
- GitHub Actions CI (unit tests, build, eval) and scripts/prepublic-check.sh (secrets, license, placeholders) for the private-to-public switch.

## v3 (2026-11-23)
- Everything in English: UI labels and messages, error text, PII token names (NRIC, PHONE, EMAIL, CARD, NAME), prompts (cloud sitrep now in English), sample metadata.
- e2e test: wait for all sample reports before counting (removed a race).
## v2 (2026-11-23)
- Full documentation pack in English: README, JUDGES, COMPLIANCE, ARCHITECTURE (known limitations), USER_GUIDE, TESTING, eval/RESULTS, DATA_SOURCES, THIRD_PARTY.
- Evaluation script and 20 labelled synthetic reports; rules vocabulary extended (flood/landslide/shelter terms).
## v1 (2026-11-23)
- Initial scaffold: Vite + TypeScript, Firebase AI Logic hybrid client (src/ai/client.ts).
- Privacy engine: NRIC/phone/card/e-mail validators, scanner, RAM-only token vault, leakCheck.
- Triage: schema validation (verbatim evidence quote), deterministic rules with urgency floor.
- UI: reports board, shelter registry, Wire view + sitrep, status (Nano init, offline simulation).
- Tests: 14 vitest unit tests, Playwright e2e (offline, canary, leakCheck).
- NOT yet verified: real Gemini Nano on-device run, App Check, Firebase Hosting, cloud sitrep, iOS.
