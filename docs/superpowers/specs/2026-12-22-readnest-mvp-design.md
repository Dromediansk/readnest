# Readnest MVP, step 1: fast capture and daily review

**Status:** approved by Miroslav on 22 December 2026
**Builds on:** [`docs/development-plan.md`](../../development-plan.md). Where this document differs, it wins for this release (see [Differences from the plan](#differences-from-the-plan)).

Items marked _(call)_ are choices made while writing this, not something Miroslav asked for. They can be changed.

## Why

Miroslav uses Readnest and named two problems:

1. Adding an idea takes too much time.
2. There is no visible benefit to having added it.

They mostly save **the author's exact words**, not their own thoughts. They want a first version that is more usable and has a better UX than the current app, and said the plan is not set in stone.

They later added a third: adding a book is too slow, and should be solved in this step.

So this release makes adding a book quick, and does two more things: it lets a reader save a passage from a paper book without typing it, and it brings saved ideas back a few at a time each day.

## Goals

- Save a passage from a paper page in about 10 seconds, from tapping ＋ to saved. _(call: the plan's 5 seconds is not realistic with a photo and a selection step)_
- Save a typed idea with two taps besides typing: ＋ and Save. This applies once typing is the last-used mode.
- Add a book in about 5 seconds by barcode, or about 10 seconds by title. One tap adds a typed title with no connection.
- Every saved idea comes back for review, starting the next day.
- A daily review of up to 5 cards takes about 90 seconds.
- Every existing book and insight survives the update.
- Everything except online book search and first-time cover loading works offline.

## Non-goals for this release

- Speech, the book summary and dark mode. These are [step 2](#step-2).
- Analytics, accounts, sync, a backend or any AI.
- Imports from Kindle, Goodreads or StoryGraph.
- Page progress, reading sessions, streaks, widgets.
- Passages that continue onto a second page. The reader can edit the text by hand.
- Non-Latin scripts in page scan.

## This has failed if

- Scanned text needs so much correcting that typing would have been quicker.
- The review feels like homework: a growing pile, guilt, or nagging reminders.
- Capture asks for anything the reader doesn't care about at that moment, such as tags or genre.
- Anyone loses a book or an insight.

## Approaches considered

| Approach                                      | Trade-off                                                                                                 |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **A. Core loop first, in two steps (chosen)** | Usable sooner, and shows early whether the daily review works. Speech, summary and dark mode arrive later |
| B. Everything in one release                  | Feels more complete, but one hard part holds up the rest                                                  |
| C. A fresh app                                | Most design freedom, but backup and book editing would be rebuilt, and the library moved                  |

Miroslav picked A. Page scan was first planned for step 2. It moved to step 1, and speech to step 2, because they mostly save the author's words.

## Constraints

- Expo SDK 58, React Native 0.88 (built on SDK 57, then moved to 58). All conventions in `CLAUDE.md` apply.
- No account, no backend. Photos are processed on the phone and never leave it.
- New native modules need a new build and a higher `version` in `app.json`: 1.0.0 → 1.2.0.
- The privacy policy changes in the same release.

## Platforms

**Android only for now**, as an internal build for Miroslav. The iOS code path should stay possible, but nothing on iOS is tested or holds up this release. The checks on iOS behaviour below apply only when iOS is picked up.

## First: test page scan on real pages

Do this before anything else, because the rest of the capture design depends on it.

Build a throwaway screen: take a photo, recognise the text, select a passage by its first and last word, show the resulting text. Miroslav tries it on about 10 pages from their own books, including a curved page and a dim room.

**Pass:** on at least 8 of 10 pages, a chosen passage needs no more than one or two small corrections. Choosing where it starts and ends doesn't count as a correction.

**If it fails:** stop and talk to Miroslav. The likely fallback is typing plus speech in step 1, with page scan reconsidered.

### Text recognition module

| Module                                                   | Finding from reading the package                                                                                                                           |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rn-mlkit-ocr` 0.4.0                                     | **First choice.** Text and position for each block, line and word. Offline when the model is bundled. Its README says it doesn't work in the iOS simulator |
| `@infinitered/react-native-mlkit-text-recognition` 5.0.1 | Same kind of result. Second choice                                                                                                                         |
| `expo-text-extractor` 2.0.0                              | Not suitable: returns text without positions, and only whole blocks on Android                                                                             |

Configure `rn-mlkit-ocr` with the Latin model only, bundled (`ocrUseBundled: true`). The test must also confirm that:

- it builds and runs with SDK 57 and the new architecture
- the iOS simulator build still compiles, even though scanning doesn't work there
- photos taken in any orientation are recognised

If neither ML Kit module works on iOS, a small local Expo module around Apple Vision is the next option.

#### Result of the test, 22 December 2026: not passed

`rn-mlkit-ocr` works technically: it builds with SDK 57, runs in flight mode, takes 0.1–0.5 s a page, and its word positions line up with the photo. `expo-camera` stores photos in `cache/Camera/`. The iOS build wasn't tested.

On 10 of the reader's own pages, **7 pass at best, and 8 were needed**:

| Pages                  | Result                                                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 7 English, on a Kindle | At most one wrong word in each passage, but hyphens at line ends are lost ("cogni tive"). 7 pass if the app can rejoin those words, 6 if it can't |
| 2 Slovak, on paper     | Both fail. ť and ľ mostly come out as t and l ("robiť" → "robit"), so a passage needs 3 to 5 corrections or more                                  |
| 1 Kindle cover         | No passage to test. Counted as not passed                                                                                                         |

**Decision:** page scan is postponed, and 1.2.0 ships without it (pull request #13). The parts of this document about scanning pages describe what was planned, not what the app does. Capture opens in typing.

If page scan is built:

- the plan's rule for joining words needs a hyphen that is no longer in the text. A word list could rejoin most of them; word positions don't help
- lines must be sorted by position, because the module returns them in the wrong order on tilted pages
- a Kindle prints "Page 60", next to a clock and a percentage, so looking for a lone number isn't enough

## Navigation

Five tabs, replacing Library, Insights, Timeline and More:

```
Today    Shelf    ( ＋ )    Ideas    You
```

- **Today** is the first tab and opens on launch.
- **＋** is a button, not a screen in the tab bar. It opens capture as a modal over whatever is showing.
- **Ideas** is the current Insights screen. The plan calls this tab "Mind", but until it can answer questions it is a list of ideas. _(call)_
- **You** merges More and Timeline: the three-month summary card, a "Recent activity" row that opens the current timeline list, reminder settings, and everything in More today.
- The interface says "idea" instead of "insight" throughout. Code keeps the `Insight` names. _(call)_

The mockups in `docs/product-direction.html`, Chapter VI, show the intended feel of Today, Shelf and capture. Follow their layout, not every element: anything listed under non-goals stays out.

## Capture

One modal route, `/capture`, with an optional `bookId`. It replaces `/insights/new` and `/books/[id]/insights/new`.

```
┌ Into: Atomic Habits ▾ ───────── ✕ ┐
│                                   │
│         [camera preview]          │
│                                   │
│   Type instead        ◉           │
└───────────────────────────────────┘
```

- It opens in the mode used last, scan or type. The first time, it opens in scan. _(call)_
- The default book is the most recently updated one being read. If none is being read, it is the first book in `sortBooksForList` order. Opened from a book page, it is that book.
- With no books at all, it opens the book picker first.
- There is no tags field. Existing tags are kept, searchable, and editable on the edit screen.
- Closing with unsaved text asks before discarding it.
- After saving, the modal closes and a toast says "Saved. Comes back tomorrow."

### Scan

1. Take a photo with `expo-camera`, inside the app.
2. The photo stays on screen. Tap the **first word** and the **last word** of the passage, or drag across it. Everything between is highlighted, and either end can be moved. Passages usually start mid-line, so whole-line selection would mean trimming every time. _(call)_
3. **Use** shows the selected text in an editable field, with the page number if one was found. **Save** stores it.

- Joining lines: use single spaces, and remove a hyphen that splits a word at a line end.
- Page number: look for a line holding only 1–4 digits near the top or bottom of the photo. If there is more than one candidate, leave it blank. The field is optional and editable.
- No text found: say so, and offer "Try again" and "Type instead".
- Camera permission denied: switch to type mode and offer a link to system settings.
- Delete the photo when the reader saves, retakes or closes. Clear leftovers when the app starts.
- With a screen reader on, whole lines are the buttons, each labelled with its text. The ends can be trimmed in the text field.

### Type

A text field with the keyboard open, an optional page number, and a "Quote / My idea" switch.

### Quote or idea

`kind` is `quote` for scans. Typed entries use the last choice made in type mode, starting with `quote`. It can be changed on the edit screen. Quotes are shown in quotation style wherever ideas appear. `kind` only affects how an idea looks, never what a review does to it. _(call)_

## Adding a book

The book picker in capture and the add button on Shelf open the same screen:

```
[ atomic hab…            ]  [ ▥ Scan barcode ]
Your books
  (matches in the library)
Found online
  ▯ Atomic Habits · James Clear
＋ Add "atomic hab" as a new book
```

A book added from capture gets the status `reading`, and capture continues. A book added from Shelf gets `to-read` and opens its page. "Enter details by hand" on Shelf opens the current form. `genre` stays in the data and on the edit form, and new books get `Unknown`.

### Barcode

- `expo-camera` reads barcodes (EAN-13) and is already in this release for page scan, so this needs no extra module.
- A barcode starting with 978 or 979 is looked up straight away. The book is shown with one **Add** button. Other barcodes are ignored.
- If the record lacks an author or cover, fill it from a title search. In testing, _Atomic Habits_ had neither.
- Not found, or offline: keep the ISBN, ask for the title, and save.

### Search

- Library matches appear immediately. Online search starts after a short pause in typing, from 3 characters.
- The last row always works, including offline, and saves just the title. Nothing waits for the online search.
- Open Library matches whole words only. Add `*` to the last word when it has 3 or more letters, and leave the last word out when it is shorter. See the test results below.
- Drop outdated responses and give up after 6 seconds.
- Move titles starting with "Summary of", "Workbook" and similar below real books.

### Saving

- Picking a result saves title, author, cover address and page count. The ISBN is saved only from a barcode, because a title search returns every edition's.
- If the ISBN, or the title and author, match a book in the library, select that book instead.

### Source: Open Library

Tested on 22 December 2026 from Miroslav's computer, with 12 title searches per source and 7 English ISBNs.

| Source             | Result                                                                                                                                                                | Verdict                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Open Library**   | Free, no key. Typical search 1.4 s, slowest 3.4 s (an earlier one took 4.5 s). Right book first for all 5 full English titles. All 7 English ISBNs found in about 1 s | **Chosen**                                                                                            |
| Apple Books search | Fastest, 0.4 s. Also found Slovak and Czech titles. Only 1 of 7 ISBNs                                                                                                 | Rejected: its terms allow covers only to promote Apple's store, next to a store badge, and not stored |
| Google Books       | Refused without a key (429)                                                                                                                                           | Not tested. Needs a key from Miroslav's Google account, shipped in the app                            |
| Inventaire         | Typical 1.9 s, weaker matches                                                                                                                                         | Rejected                                                                                              |
| Hardcover          | Needs a secret token, which can't ship in an app                                                                                                                      | Rejected until there is a backend                                                                     |
| ISBNdb             | Paid                                                                                                                                                                  | Rejected                                                                                              |

- **Half-typed titles:** "atomic hab" found nothing, and "atomic hab*" found _Atomic Habits_ first. The wildcard worked for 5 of 7 half-typed titles. The other two ended in a single letter and timed out, hence the 3-letter rule.
- **Known weakness:** Slovak and Czech books. Of 5 such titles, one was found, without author or cover. The one Czech ISBN tried was not found. Those books are added by title alone.
- **Limits:** 1 request a second, or 3 with a User-Agent naming the app and a contact email. Use `Readnest (info@bitloom.sk)`, the contact address already in the app. Send nothing about the reader. _(call)_
- Open Library allows lookups for people but not heavy commercial use. Register the app with them before a public release.
- Keep the source behind one small module, so it can be replaced or joined by another.

## Shelf

- The current Library screen with covers, keeping the Reading, To read and Finished groups and each book's idea count.
- Books without a cover get a coloured tile with the title.
- Covers use `expo-image`, so they stay available offline after the first load.
- Existing books get "Find cover" in the book menu, and "Find online" on the edit form, which fills in the title, author, cover and page count. Nothing is looked up automatically, because that would send the reader's titles out without them asking. _(call)_

## Today

```
Tuesday                                2 of 4
┌───────────────────────────────────────────┐
│ "You do not rise to the level of your     │
│  goals. You fall to the level of your     │
│  systems."                                │
│                                           │
│  Atomic Habits · p. 27 · 4 months ago     │
└───────────────────────────────────────────┘
   Keep     Sharpen     Apply     Let go
```

### Which cards

- Up to **5** a day, counting those already reviewed today.
- **New ideas first.** An idea captured in this version that is due for its first review comes before everything else, so "Comes back tomorrow" holds even with a large old library. _(call)_
- Then most overdue first. On ties, ideas from books being read come first, then the oldest.
- "Did it work?" cards come before the others and don't count towards the 5.
- If more are due after the last card, the finished screen offers "Review 5 more". It never shows the size of the backlog.

### What each action does

| Action      | Effect                                                                               |
| ----------- | ------------------------------------------------------------------------------------ |
| **Keep**    | Next step in the schedule                                                            |
| **Sharpen** | Write it in your own words. This is saved as a note under the original. Then as Keep |
| **Apply**   | Write a short experiment, asked about in 7 days. Then as Keep                        |
| **Let go**  | Stops coming back. Stays in the library                                              |

**A review never changes the original text.** In the plan, Sharpen replaces it, which would destroy the author's words. That is what Miroslav saves most, and older entries don't record whether they are quotes. The text can still be changed on the edit screen. Sharpening again edits the existing note. _(call)_

After any action, an Undo is available until the next action or until the reader leaves the screen.

The edit screen has "Bring back for review" on an idea that was let go. It restarts at step 0.

### "Did it work?"

Shows the experiment and the original idea, with an optional line of reflection:

- **It worked** or **It didn't**: closes the experiment.
- **Not yet**: asks again in 7 days.

A new Apply on the same idea replaces the earlier experiment.

### States

| State           | Shows                                                                          |
| --------------- | ------------------------------------------------------------------------------ |
| Cards due       | The review                                                                     |
| All done        | A short closing message, when the next ideas come back, and the current book   |
| Nothing due yet | When the first idea comes back, the current book, and ＋                       |
| No ideas        | One line on what the app does, and "Save your first idea", which opens capture |

## Schedule

Pure functions in `src/utils/`, with no store or clock access. The current date is passed in.

| Step           | 0   | 1   | 2   | 3   | 4 and later                    |
| -------------- | --- | --- | --- | --- | ------------------------------ |
| Days until due | 1   | 2   | 4   | 9   | Double the previous, up to 180 |

- A new idea is at step 0, due 1 day after capture.
- Reviewing moves to the next step. The gap is counted from the day of the review.
- `dueAt` and `reflectAt` are **local calendar dates** (`YYYY-MM-DD`), not timestamps, so time zones can't move them. _(call)_

## Reminder

- One local notification a day through `expo-notifications`, off until the reader agrees, at 8:00 by default.
- Ask once, on the finished screen after the first completed review. After that, the switch and time are in You.
- The text gives a count only ("3 ideas are ready"), never content, because it shows on the lock screen. The count is at most 5.
- Schedule the next 14 days ahead, only for days when something will be due. Reschedule when due dates or settings change and when the app opens. After 14 days away, the reminders stop. _(call)_
- Tapping it opens Today.
- Don't request the exact-alarm permission on Android.
- If permission is off in system settings, the switch says so and links there.

## Data

```ts
// Insight: new optional fields
updatedAt?: string;
kind?: "quote" | "idea";          // missing = unknown (saved before 1.2.0)
source?: "typed" | "scan";        // missing = typed
page?: number;
note?: string;                    // own words, under the original
review?: {
  step: number;
  dueAt: string | null;           // YYYY-MM-DD, null = let go
  lastReviewedAt?: string;        // ISO timestamp
  lastOutcome?: "keep" | "sharpen" | "apply" | "letgo";
};
experiment?: {
  note: string;
  startedAt: string;
  reflectAt: string;              // YYYY-MM-DD
  reflection?: string;
  result?: "worked" | "didnt";    // set = closed
};

// Book: new optional fields. `cover` already exists and holds the image address
isbn?: string;
pageCount?: number;
```

Reminder settings and the last capture mode go in a new persisted `settingsStore`. They are not part of backups.

### Moving existing data

- Both stores set a persist `version` of 1 and a `migrate`.
- Existing insights keep `kind` empty and are shown without quotation style. They start at step 0. First due dates are spread oldest first: **5 on the day of the update, then 2 a day**. The plan's 5 a day would fill every review until the old library ran out. _(call)_
- `CURRENT_FORMAT_VERSION` becomes 2. Version 1 files still import, in both modes, with due dates spread the same way.
- `validateBackup` checks new fields when present and never requires them.
- Replace takes review state from the file. Merge keeps the phone's version of an idea that exists in both, as it does today.

## Privacy

Update `app/privacy-policy.tsx` and `docs/privacy.html` with the `check-privacy-policy` skill:

- Book search sends the typed title or scanned ISBN to Open Library. Covers load from its servers.
- The camera is used only for page scan and barcodes. Photos are processed on the phone and then deleted.
- Reminders are created on the phone.

The public policy, linked from the store listing, lives in the separate `bitloom_portfolio` repository in English and Slovak. It has to be updated and deployed before this version reaches anyone outside testing. Prepare the text in both languages here. Miroslav publishes it.

Set the iOS camera text, keep `RECORD_AUDIO` out of the Android build (`expo-camera` can add it), and review the store data-safety forms.

## Testing

- **Unit:** schedule (late reviews, midnight, time-zone change, the 180-day cap), card selection, line joining, page-number detection, reminder planning, migration, version 1 and 2 backups in both modes.
- **Component:** each review action (the original text must stay unchanged), Undo, all four Today states, capture with the camera denied, and adding a book offline.
- **Maestro:** update existing flows for the new navigation and wording. Add typed capture through to the saved message. Review can't be covered end to end, because a new idea is only due the next day, so component tests with a fixed date cover it. _(call)_
- **By hand, on a phone:** page scan, reminders, and updating from the current version with a real library.

## Done when

Checked against the code on 24 December 2026. What is left is listed in the [plan](../../development-plan.md#mvp-step-1-what-is-left).

- [ ] A book can be added by barcode, by title search, and with no connection. _Built and tested, but no real barcode has been scanned_
- [ ] The page scan test passed on Miroslav's books. _Not passed, postponed_
- [ ] Updating from 1.0.0 keeps every book and insight. _Covered by tests, not tried on an installed 1.0.0_
- [ ] Capture and review work in flight mode and with a screen reader. _Offline use checked on an emulator, screen reader not_
- [ ] Reminders arrive only on days with something due. _Planning is tested, arrival on a phone is not_
- [x] No photo remains on the phone after capture. _The app takes no photos: the camera only reads barcodes_
- [x] The privacy policy matches what the app does. _In the app and `docs/privacy.html`. The public page is a separate step_
- [x] Lint and tests pass

## Differences from the plan

- Takes the review from M1, page scan and barcodes from M2, and navigation and covers from M3.
- Leaves out M1's analytics. Without it, the plan's gates can't be measured, so it has to be added before a beta that depends on them.
- `Sharpen` adds a note and never replaces the text. Old ideas return more slowly, and new ones take priority. Google Books is left out. Due dates are calendar dates. `kind` and `source` have two values each for now.

When this is approved, update the milestone line in `CLAUDE.md` and add a pointer to this document in the plan.

## Step 2

Outline only. It gets its own design after step 1 has been used for a while.

- **Book summary:** when a book is finished, one page of what the reader took from it, assembled from their quotes, notes and experiments, without AI. Shareable.
- **Speech:** `expo-speech-recognition` (57.x for this SDK), only when the phone can do it without sending audio out. Otherwise typing.
- **Dark mode.**

## Left to the builder

- Visual details within the existing colours, spacing and Montserrat, including Shelf as a grid or a list.
- How cards move, how Undo looks, and all wording not given here.
- File and component structure.
