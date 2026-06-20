---
name: check-privacy-policy
description: >-
  Audit the in-app privacy policy against what the codebase actually does, and keep
  it accurate. Use whenever the user wants to verify, review, update, or fact-check the
  privacy policy — phrasings like "is the privacy policy up to date", "check the privacy
  policy", "does our policy match the code", "audit privacy", "review privacy-policy.tsx",
  or "I added a new SDK, does the policy need updating". Also trigger proactively when
  the user has just added or removed something privacy-relevant (a new dependency,
  analytics/tracking, a network call, an external link, a new permission, cloud sync, or
  an account system) and asks whether anything else needs to change. Cross-checks each
  claim in app/privacy-policy.tsx against actual dependencies, permissions, network
  endpoints, data storage, and external links, reports every discrepancy, then offers to
  rewrite the policy and bump its "Last updated" date after you confirm.
---

# Check Privacy Policy

Readnest's privacy policy is a single source-of-truth string in `app/privacy-policy.tsx`
(the `PRIVACY_POLICY` constant). It makes concrete, falsifiable promises to users — "no
data leaves the device," "no analytics," "no account system." The risk this skill guards
against is **drift**: someone adds an SDK, a network call, or a permission, and the policy
silently becomes a lie. A wrong privacy policy is worse than no policy — it's a compliance
and trust problem, and app stores reject apps whose policy contradicts their behavior.

Your job is to treat the policy as a set of claims and verify each one against the code,
report what's true / stale / missing, then offer to fix the file.

## Workflow

1. **Read the current policy.** Read `app/privacy-policy.tsx` and extract each distinct
   claim from the `PRIVACY_POLICY` string. Note the `Last updated` date at the bottom
   (format is `DD.MM.YYYY`).

2. **Inventory the actual privacy surface** (the audit). Run the checks below. The point is
   not to tick boxes — it's to find anything privacy-relevant the policy doesn't account
   for. Stay alert for patterns the checklist doesn't anticipate; new libraries invent new
   ways to move data.

3. **Cross-check claims vs. reality.** For each policy claim, decide: still true,
   now false, or incomplete (true but missing a disclosure). For each finding state the
   claim, the evidence (file:line or dependency), and the verdict.

4. **Report.** Present the audit using the report format below. Lead with discrepancies —
   if everything matches, say so plainly and stop.

5. **Offer to fix.** If there are discrepancies, propose concrete edits to the
   `PRIVACY_POLICY` string that make it accurate, show them, and apply only after the user
   confirms. When you change the text, bump `Last updated` to today's date in `DD.MM.YYYY`
   (today's date is in your environment context). Never bump the date without a real text
   change — a stale-but-accurate policy doesn't need a new date.

## The audit

Run these from the repo root. Each targets a class of claim. Read results with judgment —
a hit isn't automatically a violation, and a miss isn't automatically safe.

### Third-party data services (analytics / ads / tracking / crash reporting)

The policy promises none of these. Scan dependencies and code:

```bash
# Dependencies whose whole job is to move user data off-device
grep -iE 'analytics|segment|amplitude|mixpanel|firebase|sentry|bugsnag|crashlytics|datadog|posthog|appsflyer|facebook|gtag|admob|google-mobile-ads|tracking|telemetry' package.json
```

Any match here is a strong signal the "no analytics / advertising / tracking" claim needs
revisiting — investigate how the library is used before concluding.

### Network calls (data transmission)

The policy says nothing is transmitted to external servers. Find every outbound path:

```bash
grep -rnE 'fetch\(|axios|XMLHttpRequest|WebSocket|navigator\.sendBeacon|EventSource' src app --include="*.ts" --include="*.tsx"
```

Note: **OTA updates via `expo-updates` are a real transmission to Expo's servers** even
though they don't appear as `fetch`. Check whether updates are enabled:

```bash
grep -iE 'expo-updates' package.json
# and the updates config (endpoint + when it checks)
python3 -c "import json; e=json.load(open('app.json'))['expo']; print('updates:', e.get('updates'))"
```

If `updates.enabled` is true, the app contacts `u.expo.dev` to check for updates, sending
basic device/runtime metadata. The policy's "does not transmit any personal data to
external servers" is defensible (no *personal* data, just an update check), but the blanket
phrasing is worth a disclosure — flag it and let the user decide how to word it.

### Data storage (local vs. remote)

The policy says all data stays on-device. Confirm storage is local-only:

```bash
grep -rnE 'AsyncStorage|expo-file-system|SecureStore|MMKV|supabase|firebase|amplify|realm' src app --include="*.ts" --include="*.tsx"
```

`AsyncStorage` and `expo-file-system` (used by backup/restore) are local — consistent with
the policy. A cloud SDK (supabase, firebase, amplify) would contradict "stored locally" and
"no cloud synchronization."

### External links the user can be sent to

The policy discloses specific outbound links (donation = Buy Me a Coffee). Find all of them
and make sure each user-facing destination is disclosed:

```bash
grep -rnE 'openURL|openBrowserAsync|Linking\.|WebBrowser|mailto:|https?://' src app --include="*.ts" --include="*.tsx" | grep -v 'w3.org\|schemas'
```

Known destinations to expect: Buy Me a Coffee (donations), and the developer contact
(`info@bitloom.sk` / `https://bitloom.sk` in `ContactModal`). A new link to a third-party
site is a new disclosure.

### Permissions

Permissions hint at data access the policy should explain:

```bash
python3 -c "import json; e=json.load(open('app.json'))['expo']; print('android:', e.get('android',{}).get('permissions')); print('ios infoPlist:', e.get('ios',{}).get('infoPlist'))"
```

`INTERNET` alone is expected (needed for OTA + opening links). Camera, location, contacts,
photo-library, or tracking permissions would each need a policy line.

### Accounts / auth / cloud sync

The policy states there is no account system or cloud sync:

```bash
grep -rniE 'login|signin|sign-in|signup|oauth|auth|account|cloud sync|cloudkit|icloud|google drive' src app --include="*.ts" --include="*.tsx" | grep -viE 'author|authentic.*biometr' | head -30
```

Anything resembling sign-in or remote sync contradicts the "Your Control" section.

## Report format

Use this structure so the result is skimmable and the user can act on it:

```
# Privacy Policy Audit — <date>

**Verdict:** <Up to date | N discrepancies found>

## Discrepancies
For each: what the policy claims, what the code does (with file:line or dependency),
and how serious it is (contradiction vs. missing disclosure).

## Verified claims
Brief list of claims that checked out, so the user sees coverage.

## Proposed policy changes
The exact before/after edits to the PRIVACY_POLICY string (only if discrepancies exist).
```

## Notes

- Only `app/privacy-policy.tsx` is in scope. There is no separately hosted or app-store
  copy in this repo. If the app ever ships one, remind the user it must be updated by hand —
  this skill can't reach it.
- When in doubt about whether something is a "violation," describe it accurately and let the
  user judge — your value is surfacing the fact, not enforcing a verdict. Privacy wording
  often involves a deliberate choice (e.g. how to describe OTA update checks).
- After editing the policy, run `npm run lint` if the change touched anything beyond the
  string literal, and tell the user the `Last updated` date you set.
