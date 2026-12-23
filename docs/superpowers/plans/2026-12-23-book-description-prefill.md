# Book Description Prefill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Save Open Library's description with a book when the reader picks it, scans it, or uses "Find online" on a book without one.

**Architecture:** `description` becomes an optional field of `BookResult`, cleaned where search results are parsed, so every caller gets text that fits a saved book. Barcode lookups run a search by ISBN in parallel for the description only. `BookForm` decides when it may fill the field.

**Tech Stack:** TypeScript, React Native, Jest with `@testing-library/react-native`

**Spec:** `docs/superpowers/specs/2026-12-23-book-description-prefill-design.md`

## Global Constraints

- Search `fields` must be `key,title,author_name,cover_i,number_of_pages_median,description`. Without `key`, Open Library answers 500.
- Descriptions are at most `MAX_BOOK_DESCRIPTION_CHARS` (2000).
- The reader's own description is never replaced.
- A description that is missing, slow or fails never stops a book from being added.
- No new dependency, store migration or backup format change.
- Work on branch `feat/book-description-prefill`.

## Review Focus

1. "Find online" used twice because the first pick was wrong: the first book's description must not stay on the second (Task 2).
2. The ISBN search hangs while the record is ready: the scanned book appears after at most 2.5 s, not 6 s (Task 1).
3. A description that isn't text, or only whitespace: treated as none (Task 1).
4. A description longer than 2000 characters: trimmed, so the edit form can still save (Task 1).
5. The reader edits a prefilled description, then picks another result: their edit stays (Task 2).

---

### Task 1: Descriptions in book lookup

**Files:**
- Modify: `src/utils/bookLookup.ts`
- Test: `src/utils/__tests__/bookLookup.test.ts`

**Interfaces:**
- Produces: `BookResult.description?: string`, already cleaned. `createBook` copies it to the book. `searchBooks` and `lookupIsbn` keep their signatures.

- [ ] **Step 1: Write the failing tests**

In the first `searchBooks` test, also assert:

```ts
expect(searchParams.get("fields")).toBe(
  "key,title,author_name,cover_i,number_of_pages_median,description",
);
```

New `searchBooks` test:

```ts
it.each([
  ["One.\r\n\r\nTwo. ", "One.\n\nTwo."],
  ["Story.\r\n\r\n----------\r\nAlso contained in:\r\n[X](https://x)", "Story."],
  ["a".repeat(2100), "a".repeat(2000)],
  ["  ", undefined],
  [{ value: "Text" }, undefined],
  [undefined, undefined],
])("reads the description %j", async (found, saved) => {
  fetchMock.mockReturnValue(
    respond({ docs: [{ title: "Range", description: found }] }),
  );
  const [result] = await searchBooks("range");
  expect(result.description).toBe(saved);
});
```

In `lookupIsbn`, requests now run in parallel, so replace the `mockReturnValueOnce` chains with a helper that answers by URL. Keep every existing expected result:

```ts
type Answers = { record?: unknown; byIsbn?: unknown; byTitle?: unknown };

/** An Error rejects, a function runs as is, anything else is the body. */
const answer = ({ record = {}, byIsbn, byTitle }: Answers) =>
  fetchMock.mockImplementation((url: string, init?: RequestInit) => {
    const { pathname, searchParams } = new URL(url);
    const body =
      pathname === "/api/books"
        ? record
        : searchParams.get("q") === `isbn:${ISBN}`
          ? (byIsbn ?? { docs: [] })
          : (byTitle ?? { docs: [] });
    if (body instanceof Error) return Promise.reject(body);
    return typeof body === "function" ? body(url, init) : respond(body);
  });
```

The full-record test now expects 2 calls. Add, using a complete record (`FULL`, the one from that test):

```ts
it("adds the description found by ISBN", async () => {
  answer({
    record: FULL,
    byIsbn: { docs: [{ title: "Atomic Habits", description: "Tiny." }] },
  });
  expect((await lookupIsbn(ISBN))?.description).toBe("Tiny.");
});

it("finds the book when the description search fails", async () => {
  answer({ record: FULL, byIsbn: new Error("500") });
  const result = await lookupIsbn(ISBN);
  expect(result?.title).toBe("Atomic Habits");
  expect(result?.description).toBeUndefined();
});

it("waits at most 2.5 seconds for a description", async () => {
  jest.useFakeTimers();
  answer({ record: FULL, byIsbn: hang });
  const lookup = lookupIsbn(ISBN);
  await jest.advanceTimersByTimeAsync(2500);
  expect((await lookup)?.title).toBe("Atomic Habits");
  jest.useRealTimers();
});
```

New `createBook` test: `createBook({ title: "Range", description: "Text" }, "to-read").description` is `"Text"`.

- [ ] **Step 2: Run them and see them fail**

Run: `npx jest src/utils/__tests__/bookLookup.test.ts`
Expected: the new description tests FAIL.

- [ ] **Step 3: Implement in `src/utils/bookLookup.ts`**

- `const DESCRIPTION_TIMEOUT_MS = 2500;` and an optional third `timeoutMs = TIMEOUT_MS` parameter on `fetchJson`.
- `const toDescription = (text: unknown): { description?: string }`, used in `toResult`, in the style of `toPageCount`. Order: `\r\n` to `\n`, cut from the first line starting with `---` to the end (`/\n\s*-{3,}[\s\S]*$/`), trim, slice, trim.
- Move the request and sorting from `searchBooks` into `const runSearch = (query: string, signal?: AbortSignal, timeoutMs?: number): Promise<BookResult[]>`. The ISBN search calls it directly, because `buildSearchQuery` removes the colon.
- `lookupIsbn` starts `runSearch(`isbn:${isbn}`, …, DESCRIPTION_TIMEOUT_MS)` before awaiting the record, with its failure caught immediately. Take only the first result's `description`. It wins over one from the title search. A missing record still returns `null`, and a failed record request still throws.
- `createBook` copies `description` when there is one.

- [ ] **Step 4: Run them and see them pass**

Run: `npx jest src/utils/__tests__/bookLookup.test.ts src/components/books`
Expected: PASS

- [ ] **Step 5: Commit**

`feat: save the description of books found online`

### Task 2: "Find online" fills an empty description

**Files:**
- Modify: `src/components/BookForm.tsx` (`fillIn`)
- Test: `src/components/__tests__/EditBook.test.tsx`

**Interfaces:**
- Consumes: `BookResult.description?: string` from Task 1.

- [ ] **Step 1: Write the failing tests**

Add `description: "Generalists win."` to `RANGE`. The existing test with `description: "Mine"` must still pass and covers the reader's own text. Add:

```tsx
it("fills in an empty description", async () => {
  await open({ description: " " });
  await press("Find online");
  await press("Range by David Epstein");
  await pressHeaderRight();
  expect(book().description).toBe("Generalists win.");
});

it.each([
  ["Another story.", "Another story."],
  [undefined, undefined],
])("replaces a wrong pick's description with %p", async (next, saved) => {
  await open();
  await press("Find online");
  await press("Range by David Epstein");
  jest
    .mocked(searchBooks)
    .mockResolvedValue([{ title: "Other", description: next }]);
  await press("Find online");
  await press("Other");
  await pressHeaderRight();
  expect(book().description).toBe(saved);
});

it("keeps a filled-in description the reader has edited", async () => {
  await open();
  await press("Find online");
  await press("Range by David Epstein");
  await fireEvent.changeText(
    screen.getByTestId("book-description-input"),
    "My words",
  );
  await press("Find online");
  await press("Range by David Epstein");
  await pressHeaderRight();
  expect(book().description).toBe("My words");
});
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx jest src/components/__tests__/EditBook.test.tsx`
Expected: the "fills in" and "Another story." cases FAIL.

- [ ] **Step 3: Implement in `fillIn`**

Remember the last filled-in description in a `useRef<string>("")`. If the current description is blank or equals it, set the field and the ref to `result.description ?? ""`. Otherwise leave both alone.

- [ ] **Step 4: Run them and see them pass**

Run: `npx jest src/components/__tests__/EditBook.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

`feat: fill in an empty description from Find online`

### Task 3: Privacy policy and final checks

**Files:**
- Modify: `app/privacy-policy.tsx`, `docs/privacy.html`, `docs/privacy-update-1.2.0.md`

- [ ] **Step 1: Update the wording**

Replace "to find the author and cover" with "to find the author, cover and description" in all three. In `docs/privacy-update-1.2.0.md`, make the same change in the Slovak section. Set "Last updated" to the day of the change in the first two.

- [ ] **Step 2: Check the policy**

Run the `check-privacy-policy` skill. Expected: no mismatch about Open Library.

- [ ] **Step 3: Run the full checks**

Run in parallel: `npm test`, `npm run lint`, `npx tsc --noEmit`
Expected: all pass.

- [ ] **Step 4: Check against the live service**

Request `https://openlibrary.org/search.json` with the final `fields` value, once with `q=atomic hab*` and once with `q=isbn:9780735211292`.
Expected: both answer 200 and the first book has a description.

- [ ] **Step 5: Commit**

`docs: mention descriptions in the privacy policy`

The public policy lives in the `bitloom_portfolio` repository. Remind the user to publish the new wording there.
