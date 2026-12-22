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

### 2. Create an Expo Dev Build

Maestro requires a native build (not Expo Go). Create a development build:

```bash
# Install expo-dev-client if not already present
npx expo install expo-dev-client

# Build for your target platform
npx expo run:android   # or
npx expo run:ios
```

### 3. Add `testID` Props to Components

Maestro can locate elements via text content, accessibility labels, or `testID`. The app already has good `accessibilityLabel` coverage. For reliable selectors in E2E tests, add `testID` props to the key interactive elements listed in the [Test IDs section](#test-ids-to-add) below.

### 4. Running Tests

```bash
# Run a single flow
maestro test e2e/flows/<flow-file>.yaml

# Run all flows
maestro test e2e/flows/

# Run with a specific device
maestro test --device emulator-5554 e2e/flows/
```

---

## Test Organization

```
e2e/
  TESTING_STRATEGY.md        # This document
  config.yaml                # Maestro project config
  flows/
    01_add_book.yaml         # P0: Add a new book
    02_view_book_details.yaml # P0: Navigate to book details
    03_add_insight.yaml      # P0: Add an idea from book details
    04_delete_book.yaml      # P0: Delete book (cascade)
    05_edit_book.yaml        # P1: Edit a book
    06_edit_insight.yaml     # P1: Edit an idea
    07_cycle_status.yaml     # P1: Cycle book status
    08_search_insights.yaml  # P1: Search ideas
    10_recent_activity.yaml  # P2: Recent activity
    11_empty_states.yaml     # P2: Empty states
    12_you_tab.yaml          # P2: You tab navigation
    13_capture_typed.yaml    # P0: Save a typed idea with the ＋ button
  helpers/
    add_book.yaml            # Reusable sub-flow: add a book
    add_insight.yaml         # Reusable sub-flow: add the first idea to a book
```

### Naming Conventions

- Flows are numbered by priority for easy ordering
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

| Flow                 | Covers                                                                            |
| -------------------- | --------------------------------------------------------------------------------- |
| 01 Add a book        | Shelf → Add your first book → Enter details by hand. Doesn't use the online search |
| 02 Book details      | Title, author and status on the book page                                         |
| 03 Add an idea       | From a book page, through to the saved message                                    |
| 04 Delete a book     | Its ideas are deleted too, and the app returns to Shelf                           |
| 05 Edit a book       | Changed title on the book page                                                    |
| 06 Edit an idea      | Changed text on the book page                                                     |
| 07 Status            | To Read → Reading → Finished, on the book page and on Shelf                       |
| 08 Search            | Finding one of two ideas, then clearing the search                                |
| 10 Recent activity   | From You                                                                          |
| 11 Empty states      | Today, Shelf, Ideas and Recent activity                                           |
| 12 You               | Reminder setting and privacy policy                                               |
| 13 Typed capture     | ＋ from Shelf, through to the idea on Ideas                                       |

**Not covered:** the daily review, because a new idea is only due the next day. `src/components/today/__tests__/TodayScreen.test.tsx` covers it with a fixed date. Barcodes, page scan and reminders are checked by hand.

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
        run: npx expo run:android

      - name: Start Metro bundler
        run: npx expo start &

      - name: Run E2E tests
        run: maestro test e2e/flows/
```

> **Note:** CI setup for iOS requires macOS runners. For Android, consider using [Maestro Cloud](https://cloud.maestro.mobile.dev/) for managed device infrastructure.

---

## Guidelines

1. **Keep tests independent** — each flow should start with `clearState: true` or set up its own data via helper sub-flows
2. **Prefer accessibility labels and testIDs** over fragile text selectors when elements might change wording
3. **Use `helpers/` sub-flows** to avoid duplicating setup steps (adding a book, adding an insight)
4. **Run before merging** — E2E tests should pass on PRs that touch screens, navigation, or store logic
5. **Don't over-test** — unit tests cover validation, edge cases, and store logic; E2E tests cover user flows end-to-end
