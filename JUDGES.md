# Siaga: one page for judges

| | |
|---|---|
| Demo video (YouTube, under 3 minutes) | **PENDING: link added before submission** |
| Live app (no login) | https://siaga-hybrid-ai.web.app (Chrome desktop recommended for on-device Gemini Nano) |
| Source code | This public repository (Apache-2.0) |
| Platform | Web (Chrome desktop). iOS is not built; nothing in this repo claims it. |

Start with [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md): the whole pipeline explained with a flood example.

**The name:** *siaga* is Malay for "on alert, ready to act". As an acronym: **S**tructure (free-text report to a validated record, on-device) · **I**dentify urgency (rules floor + Nano) · **A**nonymise (PII to tokens on-device) · **G**enerate (cloud situation report from sanitised text) · **A**ct (priority board and step checklists).

## Measured on a real machine
Gemini Nano ran on desktop Chrome 158 (Apple Silicon) through Firebase AI Logic: all 6 sample flood reports were processed on-device, 7 to 24 s each. Details, including over-flagging we observed and how Siaga bounds it, are in [eval/RESULTS.md](eval/RESULTS.md).

## 2-minute way to try it
1. Open the live link in **desktop Chrome**. Without Gemini Nano the app still works in a clearly labelled local-rules mode.
2. **Start on-device AI** (button in the header; needs a click; the first run may download the model).
3. **Reports → Load flood sample.** Each card shows urgency, needs and the route used ("on-device (Nano)" or "rules (limited mode)").
4. **Status → Disconnect** (or DevTools Network → Offline). Add another report: it still works.
5. **Shelter register → Load sample register**, then **Sitrep & Wire**: the payload contains tokens such as `[NRIC_1]`, no names or ID numbers, and `leakCheck` shows PASS.
6. Reconnect, approve, and generate the cloud situation report (needs the live Firebase project).
7. **Use your own data:** paste text into **Reports**, or press **Import file** and choose a PDF, Word (.docx) or text file. The file is read on your device (never uploaded) and you can edit the text before pressing **Analyse & save**. A scanned, image-only PDF has no text; paste it instead. Separate reports with a blank line (paragraphs in a PDF or Word file become separate reports).

## Stage 1 requirements and evidence
See [COMPLIANCE.md](COMPLIANCE.md) for the full table with status (Done / Pending). Highlights: Firebase AI Logic is imported and called in `src/ai/client.ts`; the repository is public with a visible Apache-2.0 license; no secrets are committed (`.env.example` only); all data is synthetic; pre-existing work is disclosed in [PRIOR_WORK.md](PRIOR_WORK.md).

## The four criteria: where to look
- **Technological implementation:** three inference modes chosen by data risk (`src/ai/client.ts`), fail-closed design, shared validators, tests including an offline end-to-end canary ([docs/TESTING.md](docs/TESTING.md)).
- **Design:** four screens only; a priority board; route badge on every card; Wire view ([docs/USER_GUIDE.md](docs/USER_GUIDE.md)).
- **Potential impact:** disaster response where connectivity fails and victim data is sensitive ([README.md](README.md)).
- **Quality of the idea:** hybrid inference driven by real constraints (offline + privacy + long context). Honest limits are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#known-limitations).

## Honest limits (read before judging)
Gemini Nano on the web runs only in desktop Chrome and officially lists English, Spanish and Japanese, so Siaga's samples and UI are English. Malay field reports are only handled by the keyword rules (secondary test set in [eval/RESULTS.md](eval/RESULTS.md)). Bare personal names with no title or patronymic rely on the on-device model pass, which is not yet measured. Details in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#known-limitations).
