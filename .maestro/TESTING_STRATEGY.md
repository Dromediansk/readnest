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
maestro test .maestro/flows/<flow-file>.yaml

# Run all flows
maestro test .maestro/flows/

# Run with a specific device
maestro test --device emulator-5554 .maestro/flows/
```

---

## Test Organization

```
.maestro/
  TESTING_STRATEGY.md        # This document
  config.yaml                # Maestro project config
  flows/
    01_add_book.yaml         # P0: Add a new book
    02_view_book_details.yaml # P0: Navigate to book details
    03_add_insight.yaml      # P0: Add insight from book details
    04_delete_book.yaml      # P0: Delete book (cascade)
    05_edit_book.yaml        # P1: Edit a book
    06_edit_insight.yaml     # P1: Edit an insight
    07_cycle_status.yaml     # P1: Cycle book status
    08_search_insights.yaml  # P1: Search and filter insights
    09_global_insight.yaml   # P1: Add insight via global flow
    10_timeline.yaml         # P2: Timeline activity
    11_empty_states.yaml     # P2: Empty states
    12_more_tab.yaml         # P2: More tab navigation
  helpers/
    add_book.yaml            # Reusable sub-flow: add a book
    add_insight.yaml         # Reusable sub-flow: add an insight
```

### Naming Conventions

- Flows are numbered by priority for easy ordering
- Filenames use snake_case matching the user flow
- Reusable sub-flows live in `helpers/` and are invoked via `runFlow`

---

## Maestro Configuration

### `.maestro/config.yaml`

```yaml
appId: com.dromediansk.readnest
```

---

## Critical User Flows

### P0 — Core Flows

These flows cover the essential book and insight lifecycle. If any of these break, core app functionality is compromised.

#### 1. Add a New Book

**File:** `01_add_book.yaml`

**Steps:**
1. Launch app — verify Library tab is visible
2. Tap "Add a new book" header button
3. Fill in title ("Test Book")
4. Select a genre
5. Tap save button
6. Verify book appears in Library under "To Read" section

**Example:**

```yaml
appId: com.dromediansk.readnest
---
- launchApp:
    clearState: true
- assertVisible: "Your reading journey starts here"
- tapOn:
    text: "Add a new book"
- tapOn:
    id: "book-title-input"
- inputText: "Test Book"
- tapOn:
    id: "book-author-input"
- inputText: "Test Author"
- tapOn:
    text: "Save book"
- assertVisible: "Test Book"
- assertVisible: "To Read"
```

#### 2. View Book Details

**File:** `02_view_book_details.yaml`

**Steps:**
1. Ensure a book exists (run `helpers/add_book.yaml`)
2. Tap on book card in Library
3. Verify book details screen shows title, author, status badge
4. Verify "About the book" and insights sections are visible

```yaml
appId: com.dromediansk.readnest
---
- runFlow: helpers/add_book.yaml
- tapOn: "View details for Test Book"
- assertVisible: "Test Book"
- assertVisible: "Test Author"
- assertVisible:
    id: "status-badge"
```

#### 3. Add an Insight from Book Details

**File:** `03_add_insight.yaml`

**Steps:**
1. Navigate to a book's details (via sub-flow)
2. Tap "Add insight" FAB or "Add first insight" button
3. Enter insight content
4. Add tags
5. Tap save
6. Verify insight appears in book details

```yaml
appId: com.dromediansk.readnest
---
- runFlow: helpers/add_book.yaml
- tapOn: "View details for Test Book"
- tapOn: "Add first insight"
- tapOn:
    id: "insight-content-input"
- inputText: "This is a test insight about the book."
- tapOn:
    id: "insight-tags-input"
- inputText: "test, e2e"
- tapOn: "Save insight"
- assertVisible: "This is a test insight about the book."
```

#### 4. Delete a Book (Cascade Verification)

**File:** `04_delete_book.yaml`

**Steps:**
1. Add a book and an insight (via sub-flows)
2. Navigate to book details
3. Tap the three-dot menu
4. Select "Delete"
5. Confirm deletion in alert
6. Verify redirected to Library
7. Verify book is gone from Library
8. Navigate to Insights tab — verify insight is also removed

```yaml
appId: com.dromediansk.readnest
---
- runFlow: helpers/add_book.yaml
- tapOn: "View details for Test Book"
- runFlow: helpers/add_insight.yaml
- tapOn: "Open book menu"
- tapOn: "Delete"
- tapOn: "Delete"  # Confirm alert
- assertVisible: "Your reading journey starts here"
- tapOn: "Insights"
- assertVisible: "No insights yet"
```

---

### P1 — Important Flows

These flows cover editing, status management, and search — key for daily usage but not blocking core data creation.

#### 5. Edit a Book

**File:** `05_edit_book.yaml`

**Steps:**
1. Add a book, navigate to details
2. Open menu, tap "Edit"
3. Change the title
4. Save
5. Verify updated title on details screen

#### 6. Edit an Insight

**File:** `06_edit_insight.yaml`

**Steps:**
1. Add a book with an insight
2. Navigate to Insights tab
3. Tap on the insight to edit
4. Change content
5. Save
6. Verify updated content

#### 7. Cycle Book Status

**File:** `07_cycle_status.yaml`

**Steps:**
1. Add a book (default status: "To Read")
2. Navigate to details
3. Tap status badge — verify it changes to "Reading"
4. Tap status badge again — verify it changes to "Finished"
5. Go back to Library — verify book appears under "Finished" section

#### 8. Search & Filter Insights

**File:** `08_search_insights.yaml`

**Steps:**
1. Add two books with different insights and tags
2. Navigate to Insights tab
3. Type a search query matching one insight
4. Verify only matching insight is shown
5. Clear search
6. Verify all insights reappear

#### 9. Add Insight via Global Flow

**File:** `09_global_insight.yaml`

**Steps:**
1. Add a book
2. From Library tab, tap "Add a new insight" FAB
3. Verify book picker is shown with the book pre-selected
4. Enter content and tags
5. Save
6. Verify insight appears in Insights tab

---

### P2 — Secondary Flows

Lower-priority flows that verify supporting features.

#### 10. Timeline Activity

**File:** `10_timeline.yaml`

**Steps:**
1. Add a book, add an insight
2. Navigate to Timeline tab
3. Verify insight event appears with correct book title

#### 11. Empty States

**File:** `11_empty_states.yaml`

**Steps:**
1. Launch with fresh state
2. Verify Library shows "Your reading journey starts here"
3. Navigate to Insights tab — verify "No insights yet"
4. Navigate to Timeline tab — verify empty state message

#### 12. More Tab

**File:** `12_more_tab.yaml`

**Steps:**
1. Navigate to More tab
2. Verify app name and version are visible
3. Tap "Privacy Policy" — verify modal opens
4. Close modal

---

## Test IDs to Add

The following `testID` props should be added to enable reliable Maestro selectors. These supplement the existing `accessibilityLabel` props.

| testID | Component | File |
|---|---|---|
| `book-title-input` | Title TextInput | `src/components/BookForm.tsx` |
| `book-author-input` | Author TextInput | `src/components/BookForm.tsx` |
| `book-description-input` | Description TextInput | `src/components/BookForm.tsx` |
| `book-save-button` | Save header button | `app/add-book.tsx` |
| `status-badge` | StatusBadge Pressable | `src/components/StatusBadge.tsx` |
| `book-menu-button` | Three-dot menu button | `app/books/[id]/index.tsx` |
| `insight-content-input` | Content TextInput | `src/components/InsightForm.tsx` |
| `insight-tags-input` | Tags TextInput | `src/components/InsightForm.tsx` |
| `insight-save-button` | Save header button | `app/books/[id]/insights/new.tsx` |
| `insights-search-input` | Search TextInput | `app/(tabs)/insights.tsx` |
| `library-fab` | New insight FAB | `app/(tabs)/index.tsx` |
| `book-card-{id}` | BookCard Pressable | `src/components/BookCard.tsx` |
| `add-insight-fab` | Add insight FAB | `app/books/[id]/index.tsx` |
| `book-picker` | Book picker dropdown | `app/insights/new.tsx` |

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
        run: maestro test .maestro/flows/
```

> **Note:** CI setup for iOS requires macOS runners. For Android, consider using [Maestro Cloud](https://cloud.maestro.mobile.dev/) for managed device infrastructure.

---

## Guidelines

1. **Keep tests independent** — each flow should start with `clearState: true` or set up its own data via helper sub-flows
2. **Prefer accessibility labels and testIDs** over fragile text selectors when elements might change wording
3. **Use `helpers/` sub-flows** to avoid duplicating setup steps (adding a book, adding an insight)
4. **Run before merging** — E2E tests should pass on PRs that touch screens, navigation, or store logic
5. **Don't over-test** — unit tests cover validation, edge cases, and store logic; E2E tests cover user flows end-to-end
