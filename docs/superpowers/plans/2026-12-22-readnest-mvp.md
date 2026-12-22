# Readnest MVP step 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make adding a book and saving a passage quick, and bring saved ideas back in a short daily review.

**Architecture:** All rules (schedule, card selection, scan text handling, reminder planning, book lookup) are pure functions in `src/utils/`, with today's date passed in. The two existing Zustand stores gain optional fields and a version 1 migration, and a new `settingsStore` holds preferences. Screens stay thin and use those functions.

**Tech Stack:** Expo SDK 57, React Native 0.86, Expo Router, NativeWind, Zustand, dayjs. New: `expo-camera`, `expo-image`, `expo-notifications`, `rn-mlkit-ocr` (or the module Task 1 settles on).

**Spec:** [`docs/superpowers/specs/2026-12-22-readnest-mvp-design.md`](../specs/2026-12-22-readnest-mvp-design.md)

## Global Constraints

- Build and check on the Android emulator, not on Miroslav's phone. Installing on the phone is a separate step, only when Miroslav asks for it.
- Android only. Keep code cross-platform where it costs nothing, but iOS is not tested.
- No analytics, accounts, backend or AI. Dark mode, speech and the book summary are step 2.
- Capture, review and adding a book by title work offline.
- Interface text says "idea", never "insight". Code keeps the `Insight` names.
- `dueAt` and `reflectAt` are local calendar dates, `YYYY-MM-DD`.
- New fields on `Book` and `Insight` are optional. `CURRENT_FORMAT_VERSION` is 2. App version is 1.1.0.
- A review never changes `content`.
- Photos never leave the phone and are deleted after capture.
- The Android build must not request `RECORD_AUDIO` or exact alarms.
- Follow `CLAUDE.md`: arrow functions, named exports, `type`, NativeWind classes, Ionicons, accessibility labels.
- **Never uninstall Readnest from Miroslav's phone, or install a build that requires it.** That deletes the library.
- Work on the branch `feature/mvp-step-1`. Before each commit, run the task's tests, `npx tsc --noEmit` and `npm run lint` side by side.

## Review Focus

1. **Old or odd stored data during the update** (missing tags, unreadable dates). Every entry survives the migration. → Task 3
2. **Today left open past midnight.** Cards and dates update when the app is next used, without a restart. → Task 9
3. **A long scanned passage.** Over 3000 characters, the reader sees the count and can shorten it. Text is never cut silently. → Task 8
4. **Double tap on Save or on a review action.** One idea is saved and one step is taken. → Tasks 7 and 9
5. **Punctuation in a title search**, such as `Sapiens: A Brief`, or a very long title from Open Library. The search works, and the saved book can still be edited. → Task 5

## Files

| File                                                                                                                    | Responsibility                                                    |
| ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `src/utils/localDate.ts`                                                                                                | Calendar dates                                                    |
| `src/utils/review.ts`                                                                                                   | Schedule, card selection, spreading old ideas                     |
| `src/utils/bookLookup.ts`                                                                                               | Open Library, and matching against the library                    |
| `src/utils/scan.ts`                                                                                                     | Words, joining, page number, photo geometry                       |
| `src/utils/textRecognition.ts`                                                                                          | The only file that imports the recognition module. Photo clean-up |
| `src/utils/reminderPlan.ts`, `src/utils/reminders.ts`                                                                   | Which days to remind (pure), and scheduling (native)              |
| `src/utils/useToday.ts`                                                                                                 | Current date that updates at midnight and on return to the app    |
| `src/store/settingsStore.ts`                                                                                            | Preferences                                                       |
| `src/components/books/`                                                                                                 | `BookCover`, `BookPicker`, `BarcodeScanner`                       |
| `src/components/capture/`                                                                                               | `TypeMode`, `ScanMode`, `PassageSelector`                         |
| `src/components/today/`                                                                                                 | `ReviewCard`, `ExperimentCard`, `TodayFinished`                   |
| `app/capture.tsx`, `app/add-book.tsx`, `app/add-book-manual.tsx`, `app/books/[id]/cover.tsx`, `app/recent-activity.tsx` | Routes                                                            |
| `app/(tabs)/`                                                                                                           | `index` (Today), `shelf`, `add` (＋), `ideas`, `you`              |

---

### Task 1: Page scan test on real pages

Throwaway code. Task 8 waits until it passes. The other tasks don't depend on it.

**Files:** none in this repository. A temporary copy with changes to `app.json`, `app/index.tsx` and one screen.

- [ ] **Step 1: Set up the branches.** Create `feature/mvp-step-1` from `master` and commit the uncommitted docs and `CLAUDE.md` there: `docs: add product direction, plan and MVP design`.
- [ ] **Step 2: Prepare a separate test app** in a temporary copy of the project, outside this repository. In `app.json`, set `name` to `Scan Test` and `android.package` to `com.dromediansk.readnest.scantest`, so it can't touch Readnest's data. Remove `updates.url`.
- [ ] **Step 3: Install and configure.** `npx expo install expo-camera && npm install rn-mlkit-ocr@0.4.0`. Plugins: `["expo-camera", { "recordAudioAndroid": false, "microphonePermission": false }]` and `["rn-mlkit-ocr", { "ocrModels": ["latin"], "ocrUseBundled": true }]`.
- [ ] **Step 4: Build the screen.** Camera, shutter, photo shown at `contain` size, words highlighted from first tap to last tap, resulting text below, and the recognition time in milliseconds.
- [ ] **Step 5: Run on the Android emulator** Miroslav started (Android 16, arm64), as they asked on 22 December. The emulator can't photograph a real book, so the screen can also open a photo file copied onto it. Recognition is the same on-device model as on a phone.
- [ ] **Step 6: Check the technical questions.** Word frames line up with the photo in portrait and in both landscape directions. It works in flight mode. Note the folder where `expo-camera` stores photos (expected: `Camera/` in the cache directory).
- [ ] **Step 7: Try 10 pages from Miroslav's own books**, photographed with their phone and copied to this Mac, including a curved page and a dim room. Record each as pass or fail. A page passes if the passage needs at most two small corrections.
- [ ] **Step 8: Decide.** With 8 or more passes, write the module, photo folder, any frame conversion and typical time into the spec under "Text recognition module", and commit that on the feature branch. If `rn-mlkit-ocr` fails technically, repeat with `@infinitered/react-native-mlkit-text-recognition`. With fewer than 8 passes, stop and talk to Miroslav.

---

### Task 2: Schedule and card selection

**Files:**

- Create: `src/utils/localDate.ts`, `src/utils/review.ts`
- Modify: `src/types/insight.ts`, `src/types/book.ts`, `src/components/__tests__/MoreTabScreen.test.tsx`
- Test: `src/utils/__tests__/localDate.test.ts`, `src/utils/__tests__/review.test.ts`

**Interfaces — produces:**

```ts
// src/types/insight.ts: the optional fields from the spec's Data section, plus
export type ReviewOutcome = "keep" | "sharpen" | "apply" | "letgo";
export type InsightKind = "quote" | "idea";
export type InsightSource = "typed" | "scan";
export type InsightReview = {
  step: number;
  dueAt: string | null;
  lastReviewedAt?: string;
  lastOutcome?: ReviewOutcome;
};
export type InsightExperiment = {
  note: string;
  startedAt: string;
  reflectAt: string;
  reflection?: string;
  result?: "worked" | "didnt";
};
// src/types/book.ts: isbn?: string; pageCount?: number

// src/utils/localDate.ts
export const toLocalDate: (date: Date) => string; // YYYY-MM-DD, local time
export const addDays: (date: string, days: number) => string;

// src/utils/review.ts
export const CARDS_PER_DAY = 5;
export const gapForStep: (step: number) => number;
export const newReview: (today: string) => InsightReview;
export const advanceReview: (
  review: InsightReview,
  outcome: ReviewOutcome,
  now: Date,
) => InsightReview;
export const spreadReviews: (insights: Insight[], today: string) => Insight[]; // only fills in missing `review`; keeps array order
export type TodayReview = {
  experiments: Insight[];
  cards: Insight[];
  reviewedToday: number;
  hasMore: boolean;
};
export const getTodayReview: (input: {
  insights: Insight[];
  books: Book[];
  today: string;
  extraCards?: number;
}) => TodayReview;
export const getNextDueDate: (
  insights: Insight[],
  today: string,
) => string | null; // earliest dueAt after today
```

- [ ] **Step 1: Switch to** `feature/mvp-step-1`, created in Task 1.
- [ ] **Step 2: Fix the test that already fails.** `MoreTabScreen › tapping Export row calls exportData` fails on `master` with `window.dispatchEvent is not a function`, which hides an uncaught render error. Find the cause with superpowers:systematic-debugging and fix it. Run `npx jest`. Expected: 155 passed. Commit.
- [ ] **Step 3: Write the failing tests**

```ts
// review.test.ts
it("spaces reviews 1, 2, 4, 9, then doubles up to 180", () => {
  expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 20].map(gapForStep)).toEqual([
    1, 2, 4, 9, 18, 36, 72, 144, 180, 180,
  ]);
});
it("counts the next gap from the day of a late review", () => {
  const next = advanceReview(
    { step: 0, dueAt: "2026-01-02" },
    "keep",
    new Date(2026, 0, 10, 9),
  );
  expect(next).toMatchObject({
    step: 1,
    dueAt: "2026-01-12",
    lastOutcome: "keep",
  });
});
it.each(["sharpen", "apply"] as const)("%s advances like keep", (outcome) => {
  expect(
    advanceReview(
      { step: 1, dueAt: "2026-01-10" },
      outcome,
      new Date(2026, 0, 10),
    ),
  ).toMatchObject({ step: 2, dueAt: "2026-01-14" });
});
it("let go stops the schedule and keeps the step", () => {
  expect(
    advanceReview(
      { step: 2, dueAt: "2026-01-10" },
      "letgo",
      new Date(2026, 0, 10),
    ),
  ).toMatchObject({ step: 2, dueAt: null });
});
it("spreads 5 today, then 2 a day, oldest first", () => {
  const insights = Array.from({ length: 9 }, (_, i) =>
    makeInsight({ id: `i${i}`, createdAt: `2025-01-0${i + 1}T00:00:00.000Z` }),
  ).reverse();
  const due = Object.fromEntries(
    spreadReviews(insights, "2026-01-10").map((i) => [i.id, i.review?.dueAt]),
  );
  expect(due).toMatchObject({
    i0: "2026-01-10",
    i4: "2026-01-10",
    i5: "2026-01-11",
    i6: "2026-01-11",
    i7: "2026-01-12",
    i8: "2026-01-12",
  });
});
```

Also in `review.test.ts`, one test each, with today as `2026-01-10`:

- `spreadReviews` leaves an existing `review` untouched and accepts an unreadable `createdAt`, sorting it first.
- `getTodayReview` returns at most 5 cards. With 2 ideas reviewed today, it returns 3.
- `extraCards: 5` returns 5 more. `hasMore` is true only when due cards are left out.
- An idea with `source: "typed"`, `step: 0`, due today comes before a sourceless idea due `2025-12-01`.
- Ties on `dueAt`: an idea from a `reading` book first, then the older `createdAt`.
- Open experiments with `reflectAt` today or earlier appear in `experiments` and don't reduce `cards`. Those with a `result` don't appear.
- `dueAt: null` never appears. An idea whose book is missing still does.

```ts
// localDate.test.ts
it("uses the local day on both sides of midnight", () => {
  expect(toLocalDate(new Date(2026, 0, 10, 23, 59))).toBe("2026-01-10");
  expect(toLocalDate(new Date(2026, 0, 11, 0, 1))).toBe("2026-01-11");
});
it("adds days across a clock change and a year end", () => {
  expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
});
```

- [ ] **Step 4: Run them.** `npx jest src/utils/__tests__/review.test.ts src/utils/__tests__/localDate.test.ts`. Expected: FAIL, modules not found.
- [ ] **Step 5: Implement both files.** Compare `YYYY-MM-DD` strings directly. A "new idea" is `source !== undefined && review.step === 0`, because `source` is only set on ideas captured from 1.1.0 on. "Reviewed today" is `toLocalDate(new Date(lastReviewedAt)) === today`.
- [ ] **Step 6: Run the tests again**, also with `TZ=America/New_York` and `TZ=Asia/Tokyo` in front, side by side. Expected: PASS in all three.
- [ ] **Step 7: Commit** `feat: add review schedule and card selection`.

---

### Task 3: Stores and migration

**Files:**

- Create: `src/store/settingsStore.ts`
- Modify: `src/store/insightsStore.ts`, `src/store/booksStore.ts`
- Test: `src/store/__tests__/insightsStore.test.ts`, `src/store/__tests__/migration.test.ts`

**Interfaces:**

- Consumes: Task 2.
- Produces:

```ts
// insightsStore
addInsight: (bookId: string, insight: { content: string; tags?: string[] | string; kind?: InsightKind; source?: InsightSource; page?: number }) => void;
updateInsight: (bookId: string, insightId: string, updates: { content?: string; tags?: string[] | string; kind?: InsightKind; page?: number | null; note?: string | null }) => void; // null removes
reviewInsight: (insightId: string, outcome: ReviewOutcome, input?: { note?: string; experiment?: string }) => void;
answerExperiment: (insightId: string, answer: "worked" | "didnt" | "notyet", reflection?: string) => void;
restartReview: (insightId: string) => void;     // step 0, due tomorrow
restoreInsight: (snapshot: Insight) => void;    // replaces by id, for Undo

// settingsStore ("settings-store-v1"), with hasHydrated like the other stores
type Settings = { captureMode: "scan" | "type"; typedKind: InsightKind; reminderEnabled: boolean; reminderTime: string; reminderAsked: boolean };
// defaults: "scan", "quote", false, "08:00", false
updateSettings: (updates: Partial<Settings>) => void;
```

- [ ] **Step 1: Write the failing tests.** Time is fixed at `2026-01-15T12:00:00` local.

```ts
it("schedules a new idea for tomorrow", () => {
  useInsightsStore.getState().addInsight("bk-1", {
    content: "A",
    kind: "quote",
    source: "scan",
    page: 27,
  });
  expect(useInsightsStore.getState().insights[0]).toMatchObject({
    kind: "quote",
    source: "scan",
    page: 27,
    review: { step: 0, dueAt: "2026-01-16" },
  });
});
it.each(["keep", "sharpen", "apply", "letgo"] as const)(
  "%s never changes the text",
  (outcome) => {
    seed({
      id: "i1",
      content: "Original",
      review: { step: 0, dueAt: "2026-01-15" },
    });
    useInsightsStore
      .getState()
      .reviewInsight("i1", outcome, { note: "Mine", experiment: "Try it" });
    expect(get("i1").content).toBe("Original");
  },
);
// sharpen → note "Mine". apply → experiment { note: "Try it", reflectAt: "2026-01-22" } with no result
// answerExperiment "notyet" → reflectAt "2026-01-22", no result. "worked" → result "worked"
// restartReview on dueAt null → { step: 0, dueAt: "2026-01-16" }
// restoreInsight(snapshot) after reviewInsight → deep-equals the snapshot
```

```ts
// migration.test.ts: stored value has no version, as 1.0.0 wrote it
it("keeps every entry from 1.0.0, including odd ones", async () => {
  const stored = [
    makeInsight({ id: "a" }),
    { id: "b", bookId: "gone", content: "No tags or date" },
    makeInsight({ id: "c", createdAt: "not a date" }),
  ];
  await AsyncStorage.setItem(
    "insights-store-v1",
    JSON.stringify({ state: { insights: stored }, version: 0 }),
  );
  await useInsightsStore.persist.rehydrate();
  const { insights, hasHydrated } = useInsightsStore.getState();
  expect(insights.map((i) => i.id)).toEqual(["a", "b", "c"]);
  expect(
    insights.every(
      (i) => i.review?.step === 0 && i.review.dueAt === "2026-01-15",
    ),
  ).toBe(true);
  expect(
    insights.every((i) => i.kind === undefined && i.source === undefined),
  ).toBe(true);
  expect(hasHydrated).toBe(true);
});
```

Add the same test for `books-store-v1` (ids and all fields unchanged), and one that rehydrating a version 1 state doesn't move any due date.

- [ ] **Step 2: Run** `npx jest src/store`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Both stores get `version: 1` and `migrate`. Insights use `spreadReviews`, and missing `tags` become `[]`. Books pass through unchanged. `source` defaults to `"typed"` in `addInsight`. Every change sets `updatedAt`, except `restoreInsight`. Update the existing `toEqual` expectation in `addInsight`.
- [ ] **Step 4: Run** `npx jest src/store`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: store review state and migrate existing ideas`.

---

### Task 4: Backup format 2

**Files:** Modify `src/utils/backup.ts`. Create `src/test-utils/fixtures/backup-v1.json`. Test: `src/utils/__tests__/backup.test.ts`.

**Interfaces:** `validateBackup(data: unknown, now?: Date)` keeps its return type. Every insight in a valid result has a `review`.

- [ ] **Step 1: Create the fixture**: a real 1.0.0 export shape, `formatVersion: 1`, 2 books and 7 insights, with no new fields.
- [ ] **Step 2: Write the failing tests**
  - Exports have `formatVersion: 2`. Version 3 files are rejected with the existing message.
  - The fixture validates. Its due dates are 5 on `now`'s date and 2 on the next day.
  - The fixture imports through `replaceData` and `mergeData`, giving 2 books and 7 ideas each time.
  - A version 2 round trip (`buildBackupData` → JSON → `validateBackup` → `replaceData`) deep-equals the original insights and books, including `review`, `experiment`, `note` and `isbn`.
  - `mergeData` keeps the phone's `review` for an idea that is in both.
  - Rejected with an error naming the entry: `review.step: -1`, `review.dueAt: "soon"`, `kind: "poem"`, `source: "fax"`, `page: "27"`, an `experiment` without `reflectAt`, `pageCount: "many"`.
- [ ] **Step 3: Run** `npx jest src/utils/__tests__/backup.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement.** Check new fields only when present, in a helper per type. Call `spreadReviews` on the validated insights.
- [ ] **Step 5: Run again.** Expected: PASS. **Commit** `feat: back up review state`.

---

### Task 5: Book lookup

**Files:** Create `src/utils/bookLookup.ts`. Test: `src/utils/__tests__/bookLookup.test.ts` (mock `global.fetch`).

**Interfaces — produces:**

```ts
export type BookResult = {
  title: string;
  author?: string;
  cover?: string;
  pageCount?: number;
  isbn?: string;
};
export const isBookBarcode: (code: string) => boolean;
export const buildSearchQuery: (text: string) => string | null; // null = don't search
export const searchBooks: (
  text: string,
  signal?: AbortSignal,
) => Promise<BookResult[]>;
export const lookupIsbn: (
  isbn: string,
  signal?: AbortSignal,
) => Promise<BookResult | null>; // null = not found, throws when offline
export const findInLibrary: (
  books: Book[],
  result: BookResult,
) => Book | undefined;
export const createBook: (result: BookResult, status: BookStatus) => Book;
```

- [ ] **Step 1: Write the failing tests**

```ts
it.each([
  ["atomic hab", "atomic hab*"],
  ["four thousand w", "four thousand"],
  ["deep work ", "deep work"], // trailing space: the word is finished
  ["Sapiens: A Brief", "Sapiens A Brief*"],
  ["what? (really)", "what really*"],
  ["ab", null],
  ["?:*", null],
])("turns %j into %j", (text, query) =>
  expect(buildSearchQuery(text)).toBe(query),
);

it.each([
  ["9780735211292", true],
  ["9791032305690", true],
  ["9790060115615", false],
  ["5901234123457", false],
  ["978073521129", false],
])("%s is a book barcode: %s", (code, expected) =>
  expect(isBookBarcode(code)).toBe(expected),
); // 9790 is sheet music
```

And one test each:

- `searchBooks` calls `https://openlibrary.org/search.json` with `limit=10` and the header `User-Agent: Readnest (info@bitloom.sk)`, and maps `cover_i: 5` to `https://covers.openlibrary.org/b/id/5-M.jpg`.
- Titles starting with `Summary of`, `Summary:`, `SUMMARY`, `Workbook` or containing `Companion Workbook` move below the others.
- It rejects after 6 seconds (fake timers), and when the caller aborts.
- `lookupIsbn` returns `null` for `{}`. With no author or cover in the record, it fills both from a title search, and still returns the title if that search fails. The result has the `isbn`.
- `findInLibrary` matches by ISBN, or by title and author ignoring case, accents and punctuation. A different author doesn't match.
- `createBook` cuts the title to 120 and the author to 80 characters, uses `"Unknown"` for a missing author and genre, and sets `finishedAt: null`.
- [ ] **Step 2: Run** `npx jest src/utils/__tests__/bookLookup.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** ISBN address: `https://openlibrary.org/api/books?bibkeys=ISBN:<isbn>&format=json&jscmd=data`. Search fields: `title,author_name,cover_i,number_of_pages_median`. Force `https` on covers.
- [ ] **Step 4: Run again.** Expected: PASS. Then one live check of `searchBooks("atomic hab")` and `lookupIsbn("9780374159122")`, not kept as a test. Expected first titles: _Atomic Habits_, _Four Thousand Weeks_.
- [ ] **Step 5: Commit** `feat: look up books in Open Library`.

---

### Task 6: Adding a book, and covers

**Files:**

- Create: `src/components/books/BookCover.tsx`, `BookPicker.tsx`, `BarcodeScanner.tsx`, `app/add-book-manual.tsx` (the current `add-book.tsx`), `app/books/[id]/cover.tsx`
- Modify: `app/add-book.tsx`, `src/components/BookCard.tsx`, `app/books/[id]/index.tsx`, `app/_layout.tsx`, `app.json`, `jest.setup.ts`
- Test: `src/components/books/__tests__/BookPicker.test.tsx`, `BarcodeScanner.test.tsx`, `src/components/__tests__/BookCard.test.tsx`

**Interfaces:**

- Consumes: Task 5.
- Produces:

```ts
export const BookCover: ({
  book,
  size,
}: {
  book: Pick<Book, "title" | "cover">;
  size: "small" | "medium";
}) => JSX.Element;
export const BookPicker: (props: {
  newBookStatus: BookStatus;
  onPick: (bookId: string) => void;
  onManual?: () => void;
}) => JSX.Element;
export const BarcodeScanner: (props: {
  onScan: (isbn: string) => void;
  onClose: () => void;
}) => JSX.Element;
```

- [ ] **Step 1: Install.** `npx expo install expo-camera expo-image`. Add the `expo-camera` plugin with `recordAudioAndroid: false`, `microphonePermission: false` and `cameraPermission: "Readnest uses the camera to scan book pages and barcodes. Photos stay on your phone."`. Mock both modules in `jest.setup.ts`.
- [ ] **Step 2: Write the failing tests**
  - Typing `atom` shows a library match at once, before `fetch` resolves.
  - With `fetch` rejecting, `Add "atom" as a new book` still works: one book is added with the given status, and `onPick` gets its id.
  - A slow response for `atom` arriving after the one for `deep work` is ignored.
  - Picking an online result that is already in the library calls `onPick` with the existing id and adds nothing.
  - A known barcode shows the title and an **Add** button. An unknown one, or no connection, shows a title field, and the saved book has the `isbn`.
  - `BarcodeScanner` calls `onScan` once for repeated reads of the same code, and ignores `5901234123457`.
  - Camera permission denied: a message, and a button that opens system settings.
  - `BookCover` shows the title on a coloured tile when `cover` is missing or fails to load.
- [ ] **Step 3: Run** `npx jest src/components/books src/components/__tests__/BookCard.test.tsx`. Expected: FAIL.
- [ ] **Step 4: Implement the components.** Search after a 400 ms pause, from 3 characters, aborting the previous request. The "Add" row is always visible while there is text. `BarcodeScanner` uses `CameraView` with `barcodeTypes: ["ean13"]`. Covers use `cachePolicy="disk"`. Pick the tile colour from the title, so it stays the same.
- [ ] **Step 5: Wire the routes.** `/add-book` shows `BookPicker` with `to-read`, then replaces itself with the book page. `onManual` opens `/add-book-manual`. The book menu gains "Find cover", which opens `/books/[id]/cover`: results for the title and author, and tapping one saves `cover`, and `pageCount` if missing.
- [ ] **Step 6: Run** the same tests. Expected: PASS. **Commit** `feat: add books by barcode or title, and show covers`.

---

### Task 7: Capture by typing

**Files:**

- Create: `app/capture.tsx`, `src/components/capture/TypeMode.tsx`
- Modify: `app/_layout.tsx`, `app/(tabs)/index.tsx`, `src/components/InsightsSection.tsx`, `app/books/[id]/index.tsx`, `src/components/Insight.tsx`, `src/components/InsightForm.tsx`, `app/books/[id]/insights/[insightId]/edit.tsx`, `jest.setup.ts`
- Delete: `app/insights/new.tsx`, `app/books/[id]/insights/new.tsx`
- Test: `src/components/capture/__tests__/CaptureScreen.test.tsx`, `src/components/__tests__/Insight.test.tsx`

**Interfaces:**

- Consumes: Tasks 3 and 6.
- Produces: route `/capture?bookId=<id>`, and

```ts
export type CaptureDraft = { content: string; kind: InsightKind; page: string }; // owned by app/capture.tsx
export const TypeMode: (props: {
  draft: CaptureDraft;
  onChange: (draft: CaptureDraft) => void;
  onScanInstead: () => void;
}) => JSX.Element;
```

- [ ] **Step 1: Write the failing tests**
  - Defaults to the most recently updated `reading` book. `bookId` overrides it. With no books, `BookPicker` shows first.
  - Changing the book keeps the draft. A book added there gets `reading` and is selected.
  - Saving stores content, `kind`, `page: 27` and `source: "typed"`, shows `Saved. Comes back tomorrow.`, and closes.
  - Two quick taps on Save store one idea.
  - Save is disabled when the text is blank or over 3000 characters.
  - Closing with text, including the Android back button, asks "Discard this idea?". Closing without text doesn't.
  - Quote / My idea starts at `settings.typedKind`, and the choice is remembered.
  - `Insight` shows a quote in quotation style, plus the page and note. One without `kind` looks as it does today.
- [ ] **Step 2: Run** `npx jest src/components/capture src/components/__tests__/Insight.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** The page field accepts 1–4 digits. The keyboard opens straight away. Until Task 8, the screen always opens in type mode and hides "Scan instead". Point every link to the two old routes at `/capture`.
- [ ] **Step 4: Extend the edit screen** with kind, page and note, and "Bring back for review" when `review.dueAt` is `null`. Tags stay here. Add a test that an idea without `kind` keeps none after an edit that doesn't touch it.
- [ ] **Step 5: Run** the tests and `grep -rn "insights/new" app src`. Expected: PASS, and no matches. **Commit** `feat: add quick capture`.

---

### Task 8: Capture by page scan

Needs Task 1 to have passed.

**Files:**

- Create: `src/utils/scan.ts`, `src/utils/textRecognition.ts`, `src/components/capture/ScanMode.tsx`, `src/components/capture/PassageSelector.tsx`
- Modify: `app/capture.tsx`, `app/_layout.tsx`, `app.json`, `jest.setup.ts`
- Test: `src/utils/__tests__/scan.test.ts`, `src/components/capture/__tests__/ScanMode.test.tsx`

**Interfaces — produces:**

```ts
// src/utils/scan.ts
export type Frame = { x: number; y: number; width: number; height: number };
export type ScanWord = { text: string; frame: Frame; line: number };
export type ScanLine = {
  text: string;
  frame: Frame;
  firstWord: number;
  lastWord: number;
};
export type ScannedPage = {
  words: ScanWord[];
  lines: ScanLine[];
  width: number;
  height: number;
};
export const joinWords: (page: ScannedPage, from: number, to: number) => string; // either order
export const detectPageNumber: (page: ScannedPage) => number | undefined;
export const findWordAt: (
  page: ScannedPage,
  point: { x: number; y: number },
  slop: number,
) => number | null;
export const fitPhoto: (
  photo: { width: number; height: number },
  box: { width: number; height: number },
) => { scale: number; offsetX: number; offsetY: number };
// src/utils/textRecognition.ts
export const recognizePage: (photo: {
  uri: string;
  width: number;
  height: number;
}) => Promise<ScannedPage>;
export const deletePhoto: (uri: string) => void; // never throws
export const clearLeftoverPhotos: () => void; // never throws
// ScanMode
(props: {
  onUse: (text: string, page?: number) => void;
  onTypeInstead: () => void;
}) => JSX.Element;
```

- [ ] **Step 1: Write the failing `scan.test.ts`**, with a small helper that builds a page from lines of text
  - `["You do not rise to the", "level of your goals."]`, from "not" to "your" → `not rise to the level of your`. Reversed ends give the same.
  - `["the habit of pro-", "crastination is"]` → `the habit of procrastination is`. A hyphen inside a line, as in `well-known`, stays.
  - Page number: `27` alone in the top or bottom 12% → 27. Two candidates, `0`, a 5-digit number, or `27` mid-page → `undefined`.
  - `findWordAt` returns the nearest word within `slop`, or `null`.
  - `fitPhoto({ width: 1000, height: 2000 }, { width: 500, height: 500 })` → `{ scale: 0.25, offsetX: 125, offsetY: 0 }`.
- [ ] **Step 2: Write the failing `ScanMode.test.tsx`**, with `recognizePage` mocked
  - Take a photo, tap the first and last word, press Use → the editable text and page 27. Save stores `kind: "quote"`, `source: "scan"`.
  - Tapping a third word moves the nearer end.
  - No words, or `recognizePage` rejecting: `No text found` with "Try again" and "Type instead".
  - `deletePhoto` is called once after each of save, retake, "Type instead" and close, including closing during recognition.
  - A 3500-character passage arrives whole, with the count shown and Save disabled until it is shortened.
  - Permission denied: type mode opens with a link to settings, and `settings.captureMode` stays `scan`.
  - With a screen reader on, each line is a button labelled with its text.
- [ ] **Step 3: Run** `npx jest src/utils/__tests__/scan.test.ts src/components/capture`. Expected: FAIL.
- [ ] **Step 4: Install the module chosen in Task 1**, with its plugin settings, and implement. Apply any frame conversion from Task 1 inside `recognizePage`. Selection supports tapping and dragging. Don't use `skipProcessing`.
- [ ] **Step 5: Connect it to capture.** Open in `settings.captureMode` and remember each switch the reader makes. Call `clearLeftoverPhotos` once when the app starts.
- [ ] **Step 6: Run** the tests. Expected: PASS. **Commit** `feat: scan passages from a page`.

---

### Task 9: Today

**Files:**

- Create: `src/utils/useToday.ts`, `src/components/today/ReviewCard.tsx`, `ExperimentCard.tsx`, `TodayFinished.tsx`
- Modify: rename `app/(tabs)/index.tsx` to `shelf.tsx`, create a new `app/(tabs)/index.tsx`, and add Today as the first tab in `app/(tabs)/_layout.tsx`
- Test: `src/components/today/__tests__/TodayScreen.test.tsx`, `src/utils/__tests__/useToday.test.ts`

**Interfaces:**

- Consumes: Tasks 2, 3, 6 and 7.
- Produces: `export const useToday: () => string;` and `TodayFinished` with a `children` slot, used by Task 11.

- [ ] **Step 1: Write the failing tests**, with the date fixed at `2026-01-15`
  - Shows content, book title, `p. 27`, the age, and `1 of 4`.
  - Keep moves to the next card. Two quick taps on Keep review only one card.
  - Sharpen opens a field, filled with an existing `note`. Saving stores the note and leaves `content` unchanged. Saving is disabled when blank, and cancelling changes nothing.
  - Apply requires a note and stores the experiment.
  - Let go moves on, and the idea is still in the store.
  - Undo restores the previous card and its exact stored state. It is gone after the next action and after leaving the screen.
  - An experiment card comes first. "Not yet" sets `reflectAt` to `2026-01-22`. "It worked" closes it with the reflection.
  - The four states from the spec. "Nothing due yet" and "All done" name the next date, or leave it out when nothing is scheduled.
  - "Review 5 more" appears only when more are due, and no text shows how many are left.
  - Hydrating shows a loading state, never "Save your first idea".
  - `useToday` changes after midnight, both through its timer and when the app returns to the foreground.
- [ ] **Step 2: Run** `npx jest src/components/today src/utils/__tests__/useToday.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Undo uses a snapshot and `restoreInsight`. Follow the Today mockup in `docs/product-direction.html`, Chapter VI, without the "Connection found" card. The current book is the most recently updated `reading` one.
- [ ] **Step 4: Run** the tests. Expected: PASS. **Commit** `feat: add the daily review`.

---

### Task 10: Navigation and wording

**Files:**

- Create: `app/(tabs)/add.tsx` (placeholder, never shown), `app/recent-activity.tsx` (from `timeline.tsx`)
- Rename: `insights.tsx` → `ideas.tsx`, `more.tsx` → `you.tsx`, `MoreTabScreen.test.tsx` → `YouTabScreen.test.tsx`
- Modify: `app/(tabs)/_layout.tsx`, `app/(tabs)/shelf.tsx`, `app/books/[id]/index.tsx`, `src/components/InsightsSection.tsx`, and every file with visible "insight" text

- [ ] **Step 1: Write the failing tests.** `YouTabScreen` shows the three-month summary and a "Recent activity" row that opens `/recent-activity`, and keeps every row from More. Tapping a tag opens `/ideas`. Deleting a book goes to `/shelf`.
- [ ] **Step 2: Run** `npx jest src/components`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Order: Today, Shelf, ＋, Ideas, You. ＋ cancels the tab press and opens `/capture`, with the label "Add an idea". Remove the "New insight" button from Shelf. On a book page, the add button opens `/capture` with that book.
- [ ] **Step 4: Change the wording.** Run `grep -rniE "insight" app src --include='*.tsx' --include='*.ts'` and check every visible string, accessibility label and backup error message. Leave code names, `testID`s and storage keys alone.
- [ ] **Step 5: Run** the whole suite. Expected: PASS. **Commit** `feat: new navigation`.

---

### Task 11: Reminder

**Files:**

- Create: `src/utils/reminderPlan.ts`, `src/utils/reminders.ts`, `src/components/ReminderSettings.tsx`
- Modify: `app/_layout.tsx`, `app/(tabs)/you.tsx`, `src/components/today/TodayFinished.tsx`, `app.json`, `jest.setup.ts`
- Test: `src/utils/__tests__/reminderPlan.test.ts`, `src/utils/__tests__/reminders.test.ts`, `src/components/__tests__/ReminderSettings.test.tsx`

**Interfaces — produces:**

```ts
export const planReminders: (input: {
  insights: Insight[];
  now: Date;
  time: string;
}) => { date: Date; count: number }[];
export const syncReminders: () => Promise<void>; // cancels all, then schedules the plan. Calls run one at a time
export const enableReminders: () => Promise<boolean>; // asks for permission, false if refused
```

- [ ] **Step 1: Write the failing tests**
  - At 07:00 with one idea due today, the first reminder is today at 08:00. At 09:00, it is tomorrow.
  - Nothing due for 3 days gives a first reminder on day 3, and none before.
  - At most 14 days ahead. `count` never exceeds 5. For today, it leaves out what the daily limit no longer allows.
  - Nothing scheduled at all when every idea was let go.
  - 08:00 stays 08:00 local across a clock change (run with `TZ=Europe/Bratislava`, 28–30 March 2026).
  - `syncReminders` does nothing until both stores have loaded. When reminders are off, it only cancels. Two calls at once leave one set.
  - Text is `1 idea is ready` or `3 ideas are ready`, with no idea content.
  - The question appears on the finished screen after the first review, and never again once answered.
  - With permission off in system settings, the row says so and opens settings.
- [ ] **Step 2: Run** `npx jest reminder Reminder`. Expected: FAIL.
- [ ] **Step 3: Implement.** `npx expo install expo-notifications` and add its plugin. Use a `DATE` trigger on one Android channel, `daily-review`. Sync when the app opens, and shortly after ideas or reminder settings change. Tapping a reminder goes to `/`.
- [ ] **Step 4: Run** the tests. Expected: PASS. **Commit** `feat: add the morning reminder`.

---

### Task 12: Privacy, end-to-end flows and release

**Files:** `app/privacy-policy.tsx`, `docs/privacy.html`, `docs/privacy-update-1.1.0.md` (new), `e2e/`, `app.json`, `package.json`, `CLAUDE.md`, `docs/development-plan.md`

- [ ] **Step 1: Update the privacy policy** with the `check-privacy-policy` skill, covering the three points in the spec. Put the same text in English and Slovak in `docs/privacy-update-1.1.0.md`, for Miroslav to publish in `bitloom_portfolio`. List the store data-safety answers that change.
- [ ] **Step 2: Update the Maestro flows** for the new tabs, `/add-book`, `/capture` and wording. Add `13_capture_typed.yaml`: ＋ → type → Save → `Saved. Comes back tomorrow.` → the idea is listed under Ideas. Maestro isn't installed on this Mac, so ask Miroslav before installing it. If the flows aren't run, say so.
- [ ] **Step 3: Set the version** to 1.1.0 in `app.json` and `package.json`. In `CLAUDE.md`, update the overview, milestone line, tabs, structure and new modules. Link the design from the plan.
- [ ] **Step 4: Check the build.** `npx expo prebuild --clean -p android`, then look in the merged manifest. Expected: `CAMERA` and `POST_NOTIFICATIONS`, but no `RECORD_AUDIO`, `SCHEDULE_EXACT_ALARM` or `USE_EXACT_ALARM`.
- [ ] **Step 5: Install over the current app safely.** On the emulator, install 1.0.0 with a sample library, then install 1.1.0 over it. The steps below are for the phone, when Miroslav asks:
  1. Miroslav exports a backup and saves it off the phone.
  2. Ask how the installed app was built (EAS preview, production or local), and use the same signing.
  3. Installing with `adb install -r` or the EAS link must succeed as an update. If Android reports a signature mismatch, **stop. Do not uninstall.**
- [ ] **Step 6: Check on the emulator**: book and idea counts are unchanged, 5 old ideas are waiting, capture and review work in flight mode, one pass with TalkBack, a reminder arrives, the camera photo folder is empty after capture, and scanning a passage takes about 10 seconds.
- [ ] **Step 7: Go through the spec's "Done when" list**, run the whole test suite, types and lint, and commit `chore: prepare 1.1.0`.
