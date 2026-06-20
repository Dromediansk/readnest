# Readnest — Google Play Submission Readiness Report

Date analyzed: 2026-05-16 · Re-verified: 2026-06-17 (Expo SDK 56) · Branch: `master` (clean) · App version: `1.0.0`

> **Project workflow note.** `/android` and `/ios` are gitignored — Readnest uses **Expo Continuous Native Generation (CNG)**. `expo prebuild` regenerates the native projects on every build, and `eas build` runs it automatically. All fixes happen in `app.json`, Expo config plugins, or EAS configuration — not by editing files under `android/`.

## 1. Executive Summary

The app is functionally complete for an MVP submission (Library, Insights, Timeline, More tabs, privacy policy screen, export/import). What's missing is everything around the build configuration, the Play Console paperwork, and the store listing assets — none of which currently lives in the repo.

**Verdict: not ready to submit.** Realistic effort: ~1–3 days of work before the first Internal Testing upload.

---

## 2. CRITICAL blockers

### 2.1 `SYSTEM_ALERT_WINDOW` permission inherited from prebuild defaults — RESOLVED

The Expo prebuild template adds `SYSTEM_ALERT_WINDOW` (and a few storage permissions) to the generated `AndroidManifest.xml` by default. Readnest has no overlay/floating-window functionality, so this permission is unjustified — and it is heavily scrutinized by Google Play review.

**Resolution:** `app.json` now declares `android.permissions: ["INTERNET"]` and `android.blockedPermissions: ["SYSTEM_ALERT_WINDOW", "READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE"]`. Verify with `npx expo prebuild --clean` followed by `grep uses-permission android/app/src/main/AndroidManifest.xml` — only `INTERNET` should remain.

### 2.2 No publicly hosted Privacy Policy URL — RESOLVED

Google Play requires a privacy policy URL accessible from a normal browser. The in-app screen at `app/privacy-policy.tsx` does not satisfy this — both the store listing and the Data Safety form require a URL.

**Resolution:** The policy is published as a localized page on the company portfolio site (`bitloom_portfolio` Next.js repo) and served at **`https://bitloom.sk/en/readnest/privacy`** (English) and `https://bitloom.sk/readnest/privacy` (Slovak, default locale). (GitHub Pages was the original plan, but the `readnest` repo is private and free-tier Pages does not serve private repos.)

**Source of truth:** the page component lives at `bitloom_portfolio/src/app/[locale]/readnest/privacy/page.tsx`, with translations under `readnestPrivacy` in `messages/{en,sk}.json`. `docs/privacy.html` in this repo remains as a content reference — if you edit it, mirror the changes into the `readnestPrivacy` message keys in `bitloom_portfolio` and redeploy that site.

Wire `https://bitloom.sk/en/readnest/privacy` into Play Console → Main store listing → Privacy policy AND App content → Data Safety.

### 2.3 EAS Android credentials not set up — RESOLVED

EAS needs an upload keystore before it can produce a Play-uploadable AAB.

**Resolution:** Upload keystore generated via `eas credentials` and bound to the `production` profile (verified). `eas build -p android --profile production` will now produce a properly signed AAB automatically.

**Still to do at upload time:** Enable **Play App Signing** in the Play Console on the first AAB upload — otherwise the upload key becomes the app signing key and you lose Google's key-rotation safety net.

---

## 3. HIGH-priority items

### 3.1 Store listing assets — none exist in the repo

Required minimum:

- **App icon for store**: 512×512 PNG (downsize from your existing 1024×1024 `assets/icon.png`)
- **Feature graphic**: 1024×500 PNG/JPG (not present)
- **Phone screenshots**: 2 minimum, 4–8 recommended, min edge 320px
- **Short description**: ≤80 chars
- **Full description**: ≤4000 chars
- **Promo video** (optional): YouTube URL

Generate from a release build on a Pixel 7 AVD: `adb exec-out screencap -p > shot.png`.

### 3.2 Play Console paperwork

All required before publishing:

- **Data Safety form** — Readnest's local-only design makes this trivial:
  - Data collected / shared: **None**
  - Data encrypted in transit: N/A (no network data sent)
  - User can request data deletion: **Yes** (uninstall removes all data)
  - Note: `expo-updates` calls `u.expo.dev` to fetch the update manifest — no user data is sent; not typically classified as data collection.
- **Content Rating** — should land at **Everyone** (no UGC, no purchases, no violence)
- **Target Audience** — 13+ recommended
- **App category** — `android.category` is set to `"BOOKS_AND_REFERENCE"` in `app.json`; match it in the Play Console listing

### 3.3 ProGuard / R8 minification disabled — RESOLVED

Generated `gradle.properties` didn't enable R8 by default. Smaller AAB and obfuscated class names are good hygiene for a public release.

**Resolution:** `expo-build-properties` is installed (`package.json`) and configured in `app.json` under the `plugins` array:

```json
[
  "expo-build-properties",
  {
    "android": {
      "enableMinifyInReleaseBuilds": true,
      "enableShrinkResourcesInReleaseBuilds": true
    }
  }
]
```

Note: as of Expo SDK 55+ (the project is now on SDK 56) the option is `enableMinifyInReleaseBuilds` (renamed from the older `enableProguardInReleaseBuilds` — same setting; R8, not ProGuard, does the minification).

Reanimated / Hermes / Expo modules already ship ProGuard rules — **smoke-test a release build before the first Play upload** (`npm run android:release`, then walk through Library / Insights / Timeline / More and add a book + insight).

### 3.4 No third-party crash reporting — DEFERRED (use Android Vitals for v1.0)

With OTA updates enabled, a single bad release can silently strand users, so crash visibility matters. We evaluated `@sentry/react-native` (Sentry's free Developer plan — $0/mo, 5,000 errors/month, 1 user — would comfortably cover launch).

**Decision:** Skip third-party crash reporting for v1.0 and rely on **Google Play's built-in Android Vitals** (crashes + ANRs). Rationale:

- Vitals is free, requires no SDK, sends no extra data to a third party, and is already disclosed by Google Play — so the **Data Safety form stays trivially clean** ("no data collected/shared"), which is a core part of Readnest's privacy positioning (*"your library never leaves your phone"*).
- Adding Sentry would send device model / OS / app version / stack traces / IP to a US third party, forcing a Data Safety disclosure (Crash logs / Diagnostics) and a privacy-policy mention — losing the spotless form the report calls a competitive advantage.

**Revisit after launch:** if Android Vitals proves insufficient (e.g. need JS stack traces mapped through OTA bundles, or faster/richer triage), add Sentry with a privacy-hardened config (`sendDefaultPii: false`, no session replay, IP scrubbing) and update the Data Safety form accordingly.

---

## 4. MEDIUM-priority gaps

### 4.1 No `update:production` script — RESOLVED

`package.json` now has `update:production: "eas update --branch production"` alongside `update:preview`.

### 4.2 Splash screen image is the app icon — RESOLVED

Previously `assets/splash-icon.png` was byte-identical to `assets/icon.png`, so the splash rendered as an oversized icon.

**Resolution:** A dedicated 1024×1024 RGBA splash mark (with transparent padding) now lives at `assets/splash-icon.png`. Splash config was also consolidated from the legacy top-level `splash` key onto the `expo-splash-screen` plugin (SDK 56 Android 12+ splash API):

```json
[
  "expo-splash-screen",
  {
    "image": "./assets/splash-icon.png",
    "imageWidth": 200,
    "resizeMode": "contain",
    "backgroundColor": "#ecfdf5"
  }
]
```

Verified via `npx expo prebuild --clean` — `splashscreen_logo.png` is generated at all densities and `windowSplashScreenBackground` is `#ecfdf5`.

### 4.3 Target SDK level — RESOLVED

The project is now on **Expo SDK 56**, which defaults to `targetSdk 36` (Android 16). This already satisfies Google Play's **targetSdk 36 by August 31, 2026** requirement — no further action needed for this deadline. (Previously the project was on SDK 55 / targetSdk 35, where this was a pending runway item.)

### 4.4 No in-app review prompt

Optional but worth adding once you have engaged users: `expo-store-review`.

### 4.5 Country availability

Play Console defaults to all countries. Confirm intentional or restrict.

---

## 5. LOW-priority polish

- **`extra.router: {}`** in `app.json` is empty — typically you'd set `origin: false` for expo-router.
- **`favicon.png`** (96×96) is web-only; irrelevant for Play.
- **`predictiveBackGestureEnabled: false`** — fine, keeps RN navigation stable.
- **No `package.json` description / homepage / repository fields** — cosmetic.
- **No CHANGELOG.md** — useful for "What's new" copy per Play release.

---

## 6. What is already good

- CNG workflow correctly set up — `/android` and `/ios` gitignored, `expo prebuild --clean` script wired
- AAB output (EAS production profile defaults to `app-bundle`)
- EAS `appVersionSource: remote` + `autoIncrement: true` for production — versionCode managed server-side
- New Architecture enabled (`newArchEnabled=true`), Hermes enabled, edge-to-edge enabled
- Bundle identifier set: `com.dromediansk.readnest` (unique, reverse-DNS)
- Privacy policy text is honest and minimal — matches the no-data-collection reality
- Accessibility roles and labels are present throughout
- Adaptive icon + 1024×1024 source icon exist
- Version + build version surfaced in More tab via `expo-application`
- Local-only storage means the Data Safety form is trivially clean — a competitive advantage

---

## 7. Recommended path to first upload (sequence)

1. **`app.json`** — add `android.permissions: ["INTERNET"]`, `android.blockedPermissions`, and `android.category`.
2. **`npx expo install expo-build-properties`** and configure ProGuard + resource shrinking.
3. **Crash reporting** — rely on Google Play's built-in Android Vitals for v1.0 (no SDK needed); defer Sentry (see §3.4).
4. **`eas credentials`** for Android → generate the upload keystore.
5. **Host the privacy policy** publicly (mirror the text from `app/privacy-policy.tsx`).
6. **Create Play Console listing**: app name, short/full descriptions, category, contact (`info@bitloom.sk`).
7. **Generate screenshots** + 512×512 store icon + 1024×500 feature graphic.
8. **Complete Content Rating + Data Safety + Target Audience** questionnaires.
9. **`eas build -p android --profile production`** → upload AAB to **Internal Testing** track.
10. After ~24h of internal testing, promote Closed → Open → Production.

---

## 8. Quick checklist

### Repo / config changes

- [x] Add `android.permissions: ["INTERNET"]` (and `blockedPermissions`) to `app.json`
- [x] Add `android.category` to `app.json` (`BOOKS_AND_REFERENCE`)
- [x] Install + configure `expo-build-properties` (R8 + resource shrinking)
- [x] Add `update:production` script to `package.json`
- [x] Crash reporting decision — use Google Play Android Vitals for v1.0; Sentry deferred (see §3.4)
- [x] Replace `assets/splash-icon.png` with a dedicated splash design

### Outside-repo prep

- [x] Run `eas credentials` → generate upload keystore
- [x] Host privacy policy at a public URL
- [ ] Generate 512×512 store icon + 1024×500 feature graphic
- [ ] Capture 4–8 phone screenshots from a release build
- [ ] Write short (≤80 char) + full (≤4000 char) descriptions

### Play Console

- [ ] Create app listing, set category, fill contact details
- [ ] Complete Data Safety form (everything: None)
- [ ] Complete Content Rating questionnaire
- [ ] Complete Target Audience (13+) questionnaire
- [ ] Enable Play App Signing on first AAB upload
- [ ] Upload to Internal Testing → Closed → Open → Production

### Roadmap

- [x] Bump to Expo SDK 56 / targetSdk 36 before August 31, 2026 — done (now on SDK 56, targetSdk 36)
