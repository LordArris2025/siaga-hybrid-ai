# Firebase and Gemini setup (about 20 minutes)

Siaga uses two kinds of Gemini. Both are free for this project.

| Part | Where it runs | Cost |
|---|---|---|
| Gemini Nano (extraction, triage, name detection) | In the user's Chrome, on-device | Free |
| Gemini cloud (`gemini-3.5-flash-lite`, situation report only) | Firebase AI Logic, Gemini Developer API | Free tier (Spark plan, no billing) |

## 1. Chrome on-device model (Gemini Nano)
1. Use desktop Chrome 139 or newer (`chrome://settings/help`). About 22 GB free disk is needed.
2. Try step 3 first. Recent Chrome (we tested 158 on Apple Silicon) did not need any flag. Only if Siaga says Nano is unavailable: open `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`, set **Enabled** and restart Chrome.
3. In Siaga: click **Start on-device AI** in the header (or **Status → Start Nano**). The first click may download the model (minutes). The header badge turns green ("On-device AI ready") when it is ready. If `.env.local` is missing, Siaga says so; Firebase AI Logic needs the web config even for on-device use.
4. Optional check in DevTools console: `await LanguageModel.availability()` should return `available` or `downloadable`.

## 2. Firebase project
1. https://console.firebase.google.com → **Create a project**. Google Analytics is not needed. Stay on the free **Spark** plan.
2. Left menu **AI Services → AI Logic → Get started**. Choose **Gemini Developer API** (not the Vertex / Agent Platform API, which needs billing). The wizard enables the required APIs.
3. **Project settings → Your apps → Add app → Web (`</>`)**. Register it and copy the config values.

## 3. Local configuration
```bash
cp .env.example .env.local
```
Fill in `.env.local` (this file is git-ignored):
```
VITE_FIREBASE_API_KEY=...        # apiKey
VITE_FIREBASE_AUTH_DOMAIN=...    # authDomain
VITE_FIREBASE_PROJECT_ID=...     # projectId
VITE_FIREBASE_APP_ID=...         # appId
VITE_APPCHECK_SITE_KEY=...       # reCAPTCHA Enterprise site key (step 4)
```
Run `./run.sh`. The Status tab should say "Firebase: configured".

## 4. App Check (required)
Firebase enforces App Check for AI Logic. Without it, cloud calls fail.
1. Google Cloud console → reCAPTCHA Enterprise → create a **website** key for your hosting domain (`<project>.web.app`). Do **not** add `localhost` to its allowed domains.
2. Firebase console → **Security → App Check → Apps** → register the web app with **reCAPTCHA Enterprise** and paste the key. Put the same key in `VITE_APPCHECK_SITE_KEY`.
3. In Firebase the provider is listed as **Fraud Defense (formerly reCAPTCHA Enterprise)**; use that one, not plain reCAPTCHA. For local testing, run `./run.sh`, open DevTools and click Status → Start Nano. Siaga enables a debug token in dev mode and prints it in the console as `Firebase App Check debug token: ...`. Register it under **App Check → Apps → ⋮ → Manage debug tokens**. Never commit this token.

## 5. Test the cloud sitrep
1. Reports → **Flood sample** → Sitrep & Wire. Check the Wire view shows tokens only and `leakCheck: PASS`.
2. Press **I approve**. A situation report should appear within a few seconds. (On-device extraction itself is slower: about 7 to 25 s per report, see `eval/RESULTS.md`.)
3. Switch off the network (Status → Disconnect): reports still work, the sitrep button waits for a connection.

## 6. Hosting (for the judges' live link)
`firebase.json` and `.firebaserc` are already in the repo, so no `firebase init` is needed.
```bash
npm install -g firebase-tools
firebase login
npm run deploy            # = npm run build && firebase deploy --only hosting
```
The live URL is `https://<project>.web.app`. Make sure that domain is allowed on the reCAPTCHA key. The link must stay live until 17 Dec 2026. Vite bakes the `VITE_*` values from `.env.local` into the build; they are public web config, not secrets.

## Troubleshooting
| Symptom | Cause / fix |
|---|---|
| "Nano: unavailable" | Chrome too old, flag off, not desktop, or disk space. Siaga keeps working in limited (rules) mode |
| Cloud call fails with 403 / App Check | App Check key missing, debug token not registered, or domain not allowed |
| "Firebase is not configured" | `.env.local` missing or `./run.sh` started before it was saved; restart |
