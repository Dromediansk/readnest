# Readnest E2E Testing Strategy

## Overview

This document defines the end-to-end testing strategy for Readnest using [Maestro](https://maestro.mobile.dev/). The goal is to cover the most critical user flows with automated tests that run against a real device or emulator, complementing the existing Jest unit and component tests.

### Why Maestro

- Simple YAML-based syntax — no additional SDKs or test code
- Works with React Native and Expo out of the box
- Supports both iOS and Android with the same test files
- Built-in tolerance for animations and async rendering
- Can target elements by text, accessibility labels, and `testID`

### Scope

E2E tests focus on **happy-path user flows** that exercise navigation, data persistence, and cross-store coordination. Edge cases and validation logic are covered by existing unit/component tests.

---

## Setup & Prerequisites

### 1. Install Maestro

```bash
# macOS / Linux
curl -Ls "https://get.maestro.mobile.dev" | bash

# Verify installation
maestro --version
```

### 2. Install a release build

Use a release build. A development build opens the Expo launcher after `clearState`, so the flows can't reach the app, and it needs Metro.

```bash
npm run android:release
```

> **The flows clear the app's data.** Use an emulator whose library you don't need.

### 3. Add `testID` Props to Components

Maestro can locate elements via text content, accessibility labels, or `testID`. The app already has good `accessibilityLabel` coverage. For reliable selectors in E2E tests, add `testID` props to the key interactive elements listed in the [Test IDs section](#test-ids-to-add) below.

### 4. Running Tests

```bash
npm run e2e                                    # all flows
npm run e2e:one e2e/flows/20_daily_review.yaml # one flow
npm run e2e -- --exclude-tags=online           # without a connection
npm run e2e -- --exclude-tags=android          # on iOS

# Two emulators, each running half of the flows
DEVICE=emulator-5554,emulator-5556 npm run e2e -- --shard-split=2
```

Both scripts go through `e2e/run.sh`, which first copies `e2e/fixtures/` to the Downloads folder of the Android devices. Running `maestro test` directly skips that, and the flows that import a backup fail.

---

## Test Organization

```
e2e/
  TESTING_STRATEGY.md        # This document
  config.yaml                # Maestro project config
  run.sh                     # Copies the fixtures to the device, runs Maestro
  flows/                     # One file per user flow, see Critical User Flows
  helpers/                   # Reusable sub-flows
    add_book.yaml            # Add the first book by hand
    add_extra_book.yaml      # Add another book
    add_insight.yaml         # Add the first idea to a book
    import_backup.yaml       # Start with the library from a fixture
    pick_backup.yaml         # Choose a fixture in the system file picker
  fixtures/                  # Backups with ideas that are already due
```

### Naming Conventions

- Flows are numbered in the order they were added
- Filenames use snake_case matching the user flow
- Reusable sub-flows live in `helpers/` and are invoked via `runFlow`

---

## Maestro Configuration

### `e2e/config.yaml`

```yaml
appId: com.dromediansk.readnest
```

---

## Critical User Flows

The flow files are short, so read them for the exact steps. "Insight" is the name in code, "idea" is the name in the app.

| Flow                               | Covers                                                               |
| ---------------------------------- | -------------------------------------------------------------------- |
| 01 Add a book                      | Shelf → Add your first book → Enter details by hand                  |
| 02 Book details                    | Title, author and status on the book page                            |
| 03 Add an idea                     | From a book page, through to the saved message                       |
| 04 Delete a book                   | Its ideas are deleted too, and the app returns to Shelf              |
| 05 Edit a book                     | Changed title on the book page                                       |
| 06 Edit an idea                    | Changed text on the book page                                        |
| 07 Status                          | To Read → Reading → Finished, on the book page and on Shelf          |
| 08 Search                          | Finding one of two ideas, then clearing the search                   |
| 09 First idea                      | Empty Today → new book → first idea → what Today shows next          |
| 10 Recent activity                 | From You                                                             |
| 11 Empty states                    | Today, Shelf, Ideas and Recent activity                              |
| 12 You                             | Reminder setting, privacy policy, contact and about                  |
| 13 Typed capture                   | ＋ from Shelf, through to the idea on Ideas                           |
| 14 Book by title                   | One tap adds the typed title                                         |
| 15 Capture details                 | Another book, "My idea" and a page number                            |
| 16 Delete an idea                  | From the book page                                                   |
| 17 Note and tags                   | Added while editing, then a tag filters Ideas                        |
| 18 Book form                       | Description, genre and status                                        |
| 19 Restart                         | Books and ideas are still there after closing the app                |
| 20 Daily review (`android`)        | Import by merging, Keep, Sharpen, Apply, Let go, Undo, Review 5 more |
| 21 Experiment (`android`)          | "Did it work?" a week after Apply                                    |
| 22 Bring back (`android`)          | An idea that was let go                                              |
| 23 Reminder (`android`)            | Turned on from Today after the first reviews, turned off in You      |
| 24 Import (`android`)              | Replacing the library                                                |
| 25 Export (`android`)              | Up to the system share sheet                                         |
| 26 Find a book (`online`)          | Open Library search while adding a book                              |
| 27 Fill in (`online`)              | Find online in the form, then Find cover                             |
| 28 Add while reviewing (`android`) | The saved message doesn't cover the review buttons                   |

Flows tagged `online` use the real Open Library. Flows tagged `android` use the Android file picker, share sheet or notification setup.

**The daily review** needs ideas that are due, and a new one is only due the next day. So flows 20–24 and 28 import a backup from `e2e/fixtures/` through the app's own Import. `src/utils/__tests__/e2eFixtures.test.ts` checks that the app still accepts these files.

**Checked by hand:** scanning a barcode, a reminder arriving, and choosing its time.

---

## Test IDs to Add

The following `testID` props should be added to enable reliable Maestro selectors. These supplement the existing `accessibilityLabel` props.

| testID | Component | File |
|---|---|---|
| `book-title-input` | Title TextInput | `src/components/BookForm.tsx` |
| `book-author-input` | Author TextInput | `src/components/BookForm.tsx` |
| `book-description-input` | Description TextInput | `src/components/BookForm.tsx` |
| `book-save-button` | Save header button | `app/add-book-manual.tsx` |
| `book-search-input` | Book search TextInput | `src/components/books/BookPicker.tsx` |
| `status-badge` | StatusBadge Pressable | `src/components/StatusBadge.tsx` |
| `book-menu-button` | Three-dot menu button | `app/books/[id]/index.tsx` |
| `insight-content-input` | Content TextInput | `src/components/capture/TypeMode.tsx`, `src/components/InsightForm.tsx` |
| `page-input` | Page TextInput | `src/components/shared/PageField.tsx` |
| `change-book-button` | Book in the capture header | `app/capture.tsx` |
| `insight-note-input` | Note TextInput | `src/components/InsightForm.tsx` |
| `insight-tags-input` | Tags TextInput | `src/components/InsightForm.tsx` |
| `insight-save-button` | Save header button | `app/books/[id]/insights/[insightId]/edit.tsx` |
| `insights-search-input` | Search TextInput | `app/(tabs)/ideas.tsx` |
| `book-card-{id}` | BookCard Pressable | `src/components/BookCard.tsx` |
| `add-insight-fab` | Add idea FAB | `app/books/[id]/index.tsx` |

---

## CI Integration

### GitHub Actions Example

```yaml
name: E2E Tests
on:
  pull_request:
    branches: [main]

jobs:
  e2e-android:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Set up JDK
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17

      - name: Install dependencies
        run: npm ci

      - name: Install Maestro
        run: |
          curl -Ls "https://get.maestro.mobile.dev" | bash
          echo "$HOME/.maestro/bin" >> $GITHUB_PATH

      - name: Build Android
        run: npm run android:release

      - name: Run E2E tests
        run: npm run e2e
```

> **Note:** CI setup for iOS requires macOS runners. For Android, consider using [Maestro Cloud](https://cloud.maestro.mobile.dev/) for managed device infrastructure.

---

## Guidelines

1. **Keep tests independent** — each flow should start with `clearState: true` or set up its own data via helper sub-flows
2. **Prefer accessibility labels and testIDs** over fragile text selectors when elements might change wording
3. **Use `helpers/` sub-flows** to avoid duplicating setup steps (adding a book, adding an insight)
4. **Run before merging** — E2E tests should pass on PRs that touch screens, navigation, or store logic
5. **Don't over-test** — unit tests cover validation, edge cases, and store logic; E2E tests cover user flows end-to-end
