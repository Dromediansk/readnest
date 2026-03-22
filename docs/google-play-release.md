# Google Play Release Guide

This guide covers all manual steps required to publish Readnest on Google Play.

## 1. Prerequisites

- **Google Play Developer account** — One-time $25 fee at https://play.google.com/console
- **Google Cloud project** — Linked to your Play Console account
- **EAS CLI** — Install and authenticate:
  ```bash
  npm install -g eas-cli
  eas login
  ```

## 2. Service Account Key (for automated submissions)

1. Go to **Google Cloud Console** > IAM & Admin > Service Accounts
2. Create a service account (e.g., `readnest-play-publish@<project>.iam.gserviceaccount.com`)
3. Do not grant any project-level roles (permissions come from Play Console)
4. Create a **JSON key** and download it
5. In **Google Play Console** > Settings > API access:
   - Link the Google Cloud project
   - Grant the service account **"Release manager"** permission for Readnest
6. Place the downloaded JSON file at `./google-play-service-account.json` (project root)
7. Verify it is listed in `.gitignore` (it should already be)

## 3. App Signing

EAS Build manages signing automatically:

- On the first production build, EAS generates an upload keystore
- **Google Play App Signing** is enabled by default — Google holds the app signing key, EAS uploads with the upload key
- To inspect or export credentials: `eas credentials --platform android`
- If the upload key is ever lost, it can be reset through Play Console support

## 4. Build and Submit

```bash
# Build production AAB (Android App Bundle)
eas build --platform android --profile production

# Submit the latest build to Google Play
eas submit --platform android --profile production

# Or build + submit in one step
eas build --platform android --profile production --auto-submit
```

The production build profile defaults to AAB format (required by Google Play). The submission is configured to target the **internal testing** track as a **draft** release.

## 5. Store Listing

Prepare the following in Google Play Console:

| Item | Requirement | Notes |
|------|-------------|-------|
| App title | Max 30 characters | "Readnest" |
| Short description | Max 80 characters | One-line pitch for the app |
| Full description | Max 4000 characters | Feature-rich description |
| App icon | 512x512 PNG, 32-bit, no alpha | Verify `assets/icon.png` meets this spec |
| Feature graphic | 1024x500 PNG or JPEG | Required — must be created separately |
| Screenshots | Min 2, max 8 per device type | Phone screenshots required; tablet optional |
| App category | "Books & Reference" | |
| Content rating | Complete IARC questionnaire | No violent/sexual/gambling content |
| Target audience | General (not "children") | Avoid "Designed for Families" unless intended |
| Contact email | Required | info@bitloom.sk |

## 6. Privacy Policy

Google Play requires a **publicly accessible** privacy policy URL. The in-app privacy policy screen is not sufficient.

Options:
1. Host at `https://bitloom.sk/readnest/privacy-policy` (recommended)
2. Use GitHub Pages
3. Use a public Google Doc (least professional)

Enter the URL in Play Console under **Store Settings > App Content > Privacy Policy**.

## 7. Data Safety Section

Fill out the Data Safety form in Play Console:

| Question | Answer |
|----------|--------|
| Does the app collect data? | No |
| Does the app share data with third parties? | No |
| Is data encrypted in transit? | Yes (all network traffic uses HTTPS; no user data is transmitted) |
| Can users request data deletion? | Data is deleted when app is uninstalled |

Note: The app contains a link to Buy Me a Coffee (external website). This does not constitute data collection by the app itself.

## 8. Release Flow

Recommended promotion path:

1. **Internal testing** — Submit initial build, test with a small group (up to 100 testers)
2. **Closed testing** — Invite a broader test group via email
3. **Open testing** — Anyone can join via a Play Store link
4. **Production** — Full public release

To promote a release, go to Play Console > Release > Testing > select track > Promote release.

### Post-release verification

- [ ] App installs and launches correctly from Play Store
- [ ] OTA updates work via `expo-updates` after Play Store installation
- [ ] Monitor Android Vitals in Play Console (crashes, ANRs)
- [ ] Verify all external links work (email, website, donation)

## 9. Ongoing Releases

| Change Type | Action |
|-------------|--------|
| JS-only changes | `eas update --branch production` (OTA, no review needed) |
| Native dependency changes | Full `eas build` + `eas submit` cycle |
| Feature release | Bump `version` in `app.json` (triggers new `runtimeVersion`) |
| Version code | Auto-incremented by EAS via `appVersionSource: "remote"` |

The existing CI workflow (`.github/workflows/eas-update-preview.yml`) handles preview OTA updates on push to master. A similar workflow can be added for production submissions.
