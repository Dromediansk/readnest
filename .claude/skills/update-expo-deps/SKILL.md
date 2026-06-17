---
name: update-expo-deps
description: >-
  Step-by-step dependency updates for an Expo / React Native app. Use whenever the
  user wants to update, upgrade, or bump dependencies in an Expo project — phrasings
  like "update dependencies", "update the deps", "bump packages", "are my packages
  out of date", "check-deps", "expo install --fix", "upgrade nativewind", or "upgrade
  Expo SDK / to Expo 57 / to the next SDK". Trigger even when the user doesn't say
  "Expo" explicitly but the project is an Expo app (an `expo` entry in package.json,
  an `app.json`/`app.config`, or `expo-*` packages). Handles BOTH routine within-SDK
  updates (align native deps + bump third-party libs) AND major SDK version upgrades
  (changelog, breaking changes, native regeneration). Always verifies (types, lint,
  tests, build) and ends with a reviewable summary before the user commits.
---

# Update Expo Dependencies

Updating dependencies in an Expo app is not the same as `npm update`. Expo **owns** the
versions of a large set of packages — `react`, `react-dom`, `react-native`, every
`expo-*` package, and many community native libraries (`react-native-screens`,
`react-native-reanimated`, `react-native-safe-area-context`, `react-native-worklets`,
the picker, datetimepicker, async-storage, etc.). Each Expo SDK is tested against
**specific** versions of these. Hand-picking versions for them — or running a blanket
`npm update` — is the most common way to produce a project that installs fine but
crashes at runtime or fails to build.

The golden rule: **let `expo install --fix` choose versions for Expo-managed packages;
you only bump genuinely third-party packages yourself.** This skill encodes that
discipline plus the verification that proves the update is safe.

## Two paths

Decide which one applies before doing anything:

| Path | When | Where |
|------|------|-------|
| **Routine update** | Stay on the current SDK. Align native deps to the SDK and bump third-party libs (nativewind, prettier, zustand, eslint plugins, `@types/*`, etc.). This is the everyday case. | Inline below. |
| **Major SDK upgrade** | Move to a new Expo SDK major (e.g. 56 → 57). Involves a changelog, breaking changes, and regenerating native projects. | **Read `references/sdk-upgrade.md` and follow it** — then return here for verification + summary. |

If the user just says "update dependencies" with no version mentioned, that's the
**routine** path. If they name a target SDK ("upgrade to Expo 57", "get on the latest
SDK") or `expo-doctor`/your check reveals a newer SDK they want, that's the **SDK
upgrade** path.

---

## Step 1 — Pre-flight: clean, reviewable starting point

A dependency update produces a large `package.json` + lockfile diff. It must land on a
**clean working tree** so the user can review it in isolation.

1. Run `git status`. If there are uncommitted changes, stop and tell the user — offer
   to let them commit/stash first, or to proceed if the changes are unrelated and they
   accept the mixed diff. Don't silently bundle dependency churn with other work.
2. Note the package manager: this project uses **npm** (there's a `package-lock.json`).
   Use `npm` / `npx` throughout — don't introduce yarn/pnpm.
3. Capture a "before" snapshot so the summary can show what changed:
   ```sh
   git show HEAD:package.json > /tmp/pkg-before.json   # or: cp package.json /tmp/pkg-before.json
   ```

For a **major SDK upgrade**, switch to `references/sdk-upgrade.md` now. Otherwise continue.

## Step 2 — Align Expo-managed packages

```sh
npx expo install --fix
```

This is the project's `npm run check-deps` script. It rewrites every Expo-managed
package in `package.json` to the version your installed SDK expects, and updates the
lockfile. This is the *only* correct way to bump `react`, `react-native`, and the
`expo-*` / community-native packages — **never edit those versions by hand.**

If it reports nothing to fix, the Expo-managed packages are already aligned. Good.

## Step 3 — Bump third-party packages

These are packages Expo does **not** manage — pure-JS libraries and dev tooling. In this
project that's things like `zustand`, `dayjs`, `nativewind`, `tailwindcss`, `prettier`,
`eslint` + its plugins/configs, `@testing-library/react-native`, `@types/*`,
`babel-plugin-module-resolver`. (When unsure whether a package is Expo-managed, check
whether `expo install --fix` touched it in Step 2 — if it did, leave it alone here.)

1. See what's behind:
   ```sh
   npm outdated
   ```
2. Bump the safe ones. Patch and minor bumps of dev tooling and pure-JS libs are
   low-risk — apply them:
   ```sh
   npx expo install nativewind@latest prettier@latest   # for Expo-aware libs
   npm install <pkg>@latest                              # for plain libs/devDeps
   ```
   Prefer `npx expo install <pkg>` over `npm install <pkg>` even for third-party
   packages — it warns you if a package turns out to have an Expo-managed version.
3. **Major version jumps need judgment, not reflex.** If `npm outdated` shows a package
   crossing a major (e.g. `nativewind` 4 → 5, `eslint` 9 → 10, `tailwindcss` 3 → 4),
   don't just take `@latest`. Briefly check that package's changelog/release notes for
   breaking changes, and surface it to the user rather than silently adopting it. A
   tailwind/nativewind major in particular can require config and class changes.
4. Leave version-range **operators** as the project already uses them (`~` for
   Expo-pinned, `^` for third-party) unless `expo install` changed them — match the
   surrounding style in `package.json`.

## Step 4 — Sanity-check the dependency tree

```sh
npx expo-doctor
```

`expo-doctor` validates that installed versions are mutually compatible and flags known
problem packages. Address what it reports before moving on. A clean run here is a strong
signal the install is healthy; warnings are not always fatal but must be understood, not
ignored — explain any you choose to leave to the user.

## Step 5 — Verify

Run all four. They escalate from fast/cheap to slow/expensive — run them in order and
stop to investigate the first failure rather than plowing ahead.

1. **Types** — catches breaking changes from updated `@types/*` and library typings:
   ```sh
   npx tsc --noEmit
   ```
2. **Lint** — `npm run lint` (ESLint + Prettier). New plugin/config versions can change
   rules; fix what's autofixable and report the rest.
3. **Tests** — `npm test` (Jest via `jest-expo`). A `jest-expo` or RN bump occasionally
   needs `transformIgnorePatterns` in `package.json` extended for a newly-added native
   package — if tests fail to parse a node_module, that's the usual cause.
4. **Build / run** — proves native deps actually link. This needs a simulator/device and
   is slow, so treat it as the final gate:
   ```sh
   npx expo prebuild --clean   # = npm run prebuild; regenerates android/ + ios/
   ```
   `prebuild` alone confirms config plugins resolve. For a fuller check, build & launch
   (`npm run ios` or `npm run android`). Because this depends on the user's local
   toolchain and can take several minutes, **ask the user before kicking off a full
   build** — or let them run it — rather than assuming their environment is set up.

If a step fails, fix it before continuing. When a single updated package is the culprit
and there's no quick fix, it's legitimate to pin it back to its previous version, note
that in the summary, and move on — don't block the whole update on one library.

## Step 6 — Summarize for review

Do **not** commit (the user reviews and commits). Produce a concise summary:

```
## Dependency update summary

### Expo-managed (via expo install --fix)
| Package | Before | After |
|---------|--------|-------|
| expo | ~56.0.8 | ~56.0.12 |
| expo-router | ~56.2.8 | ~56.2.11 |
| ... | | |

### Third-party
| Package | Before | After | Notes |
|---------|--------|-------|-------|
| nativewind | ^4.2.1 | ^4.2.5 | |
| prettier | ^3.7.4 | ^3.8.4 | |
| ... | | | |

### Skipped / held back
- <pkg> <ver>: <why> (e.g. major version with breaking changes — needs follow-up)

### expo-doctor
✅ clean   (or: ⚠️ <warnings + how handled>)

### Verification
- tsc --noEmit: ✅
- npm run lint: ✅
- npm test: ✅ (N suites, M tests)
- prebuild / build: ✅  (or "not run — needs your simulator")

### Suggested commit
git add package.json package-lock.json && git commit -m "updating dependencies"
```

Derive the before/after columns by diffing `package.json` against the snapshot from
Step 1 (`git diff package.json`). Group Expo-managed vs third-party so the user can see
at a glance that the risky native packages were handled by Expo, not by hand.

## Principles to carry through

- **Never hand-edit versions of Expo-managed packages** — `expo install --fix` owns them.
- **Verify before declaring success** — run the commands, report real output, never
  claim green without having seen it.
- **A large, clean, reviewable diff is the deliverable** — keep it on a clean tree, leave
  the commit to the user, and make the summary honest about anything skipped or risky.
