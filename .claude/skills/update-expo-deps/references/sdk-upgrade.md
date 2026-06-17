# Major Expo SDK upgrade

Use this when moving the project to a **new Expo SDK major** (e.g. 56 → 57), not for
routine within-SDK updates. A major upgrade changes `react-native`, often `react`, and
every `expo-*` package together, and usually ships breaking changes that need source
edits. Treat it as a focused, verifiable migration — not a blind version bump.

You arrived here from `SKILL.md` after the pre-flight (clean working tree confirmed,
package manager = npm, before-snapshot captured). When you finish here, return to
**Step 5 (Verify)** and **Step 6 (Summarize)** in `SKILL.md`.

## Principle: one major at a time

Expo explicitly recommends upgrading **incrementally, one SDK major at a time**
(56 → 57 → 58), not jumping multiple versions at once. Each hop is testable in
isolation, so a regression points at one SDK rather than three. If the user asks to jump
several versions, do them one at a time and verify between each — and tell them that's
the plan.

## Step A — Read the target SDK's changelog FIRST

Before changing anything, fetch the changelog / upgrade notes for the **target** version
so you know what breaks. Don't rely on training data — SDK changelogs are
version-specific and recent.

- Expo changelog / "Upgrading your app" section:
  `https://expo.dev/changelog/sdk-<target>`  (e.g. `sdk-57`)
- The upgrade walkthrough: `https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/`

Use WebFetch on these. Extract: the new React Native / React versions, removed or
renamed APIs, config-plugin changes, and anything in an "Upgrading your app" / "breaking
changes" section. Keep a short list of breaking changes to apply in Step D, and note
which of the project's dependencies the changelog calls out.

## Step B — Install the new SDK and align everything

```sh
npm install expo@^<target>     # e.g. npm install expo@^57
npx expo install --fix         # rewrite all Expo-managed packages to SDK-compatible versions
npx expo-doctor                # validate the new tree
```

`expo install --fix` is what pulls `react`, `react-native`, and every `expo-*` /
community-native package onto the versions the new SDK was tested against. Resolve
`expo-doctor` findings before continuing.

Then bump genuinely third-party packages as in **Step 3** of `SKILL.md` — but be more
conservative during a major upgrade: change one big thing (the SDK) at a time. Holding
third-party majors for a *separate* follow-up update keeps this diff diagnosable.

## Step C — Regenerate native projects

This project commits `android/` and `ios/` and uses prebuild (there's a
`npm run prebuild` = `expo prebuild --clean` script and `expo-build-properties` /
`expo-dev-client` config). With Continuous Native Generation, the native dirs are
**generated output**, so the clean way to pick up a new SDK's native changes is to
regenerate them:

```sh
npx expo prebuild --clean
```

Before doing this, check `git status` / `git log` for **manual** edits inside `android/`
or `ios/` (hand-added native code, signing config, tweaks not expressed via config
plugins or `app.json`). `--clean` wipes those. If you find any, flag them to the user
and reconcile (move them into config plugins / `app.json`, or re-apply after) rather than
silently discarding. If the dirs are purely generated, regenerating is safe.

## Step D — Apply breaking changes in source

Work through the breaking-change list from Step A and fix the code:

- Renamed/removed APIs from `expo-*` packages or React Native.
- Config-plugin or `app.json` schema changes.
- `babel.config.js` / `metro.config.js` / `tailwind.config.js` adjustments a major may
  require (e.g. a nativewind or reanimated plugin change).
- For React majors, watch for changed type signatures and lifecycle/runtime behavior.

Let the verification step (types → lint → tests → build) surface the rest; many breaking
changes show up as `tsc` errors or test failures, which is exactly why all four gates
run after this.

## Step E — Return to SKILL.md

Go back to **Step 5 (Verify)** in `SKILL.md` and run all four gates. The build/run gate
matters more after a major upgrade than after a routine one — native linking is where
SDK majors most often break — so push to actually build (or have the user build) rather
than stopping at `prebuild`.

In the **Step 6 summary**, additionally include:

- **SDK**: `56 → 57` (and the React Native / React versions that moved with it).
- **Breaking changes addressed**: short bullet list of source edits made.
- **Native regenerated**: note that `android/` + `ios/` were re-created via
  `prebuild --clean` (and any manual native edits that had to be reconciled).
- **Follow-ups**: anything deliberately deferred (e.g. third-party majors held back).
