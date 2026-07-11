# AGENTS.md

## Cursor Cloud specific instructions

### What this is
Single static web app: **Visevar Cup 2026**, an Italian football live-score site. Plain HTML/CSS/vanilla JS (no build step, no bundler, no framework). Backend is a hosted **Firebase** project (`visevar-cup`): Firestore for data (`partite` = matches, `classifica` = standings) and Firebase Auth (Email/Password) to gate admin writes. Tailwind, Google Fonts, and the Firebase SDK are loaded from CDNs, so the frontend needs **internet access** to render/function.

The active app is `index.html`, which loads only `firebase-config.js` + `main-fixed.js`. The files `app.js`, `admin.js`, `main.js`, `config.js` are a legacy/unused Google Apps Script variant and are NOT wired into `index.html`.

### Run it (dev)
There is no dev-server framework — serve the static files with any static server:
- `python3 -m http.server 8000` then open `http://localhost:8000`.
- Firebase/CDN calls go straight to the cloud; no local emulator is configured.

### No lint / test / build
There is no linter, test suite, or build tooling in this repo (`package.json` declares only `firebase-admin` and has no scripts). Don't look for `npm run build/test/lint`.

### Admin scripts (optional, need a secret)
`set-admin-claim.js` and `populate_firestore.js` use the `firebase-admin` SDK and require a `serviceAccountKey.json` (Firebase console → Project Settings → Service Accounts) placed in the repo root. This file is intentionally NOT committed. Without it, these Node scripts cannot authenticate. Firestore rules allow public reads, so viewing data works without it; writes (creating matches, incrementing goals) require an admin user whose token has the `admin` custom claim.

### Known gotcha: frontend JS currently has pre-existing syntax errors
As of this setup, `main-fixed.js` has stray Python leftover at EOF (`"""` + `path.write_text(...)`) and `firebase-config.js` declares `const firebaseConfig` twice. Both throw `SyntaxError`, so the page renders statically but Firebase listeners never start (no live data, admin login inert). These are application-code bugs, not environment problems — the static server, CDNs, and the live Firebase backend are all reachable. Fixing them is out of scope for environment setup; flag/fix separately if app runtime is required.
