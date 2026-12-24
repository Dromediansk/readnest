# Readnest Development Plan

What to build, in what order, and the rules to follow while building it. The reasoning,
mockups and business case are in [`product-direction.html`](./product-direction.html) (Revision 3).

**Status (24 December 2026):** [MVP step 1](./superpowers/specs/2026-12-22-readnest-mvp-design.md) is
built and merged as version 1.2.0, except page scan, which is postponed. It took the daily review
from M1, barcodes from M2, and navigation and covers from M3. What is left before it can be released
is under [MVP step 1: what is left](#mvp-step-1-what-is-left).

Where the step 1 design differs from this plan, the design wins.

**Marking:** items tagged _(default)_ are not in the product direction. They are engineering
choices made here to fill a gap, and can be changed freely.

## Product in brief

- **Pitch:** "Remember what you read."
- **User:** someone who reads 10–40 non-fiction books a year, often on paper.
- **Loop:** Capture → Connect → Resurface → Apply.
- **Must beat:** the free routine of ChatGPT plus a notes app.
- **North star metric:** ideas revisited per active reader per week.

When a feature doesn't serve the loop for a single reader, it waits until after Gate 1.

## Principles

1. **Capture never waits for the network.** Save locally first, then enrich or sync.
2. **The phone sees and hears; the cloud reasons.** Text recognition, barcode scanning and
   speech-to-text run on the device. Language-model work goes through one AI gateway.
3. **Every AI feature is optional.** Without a connection, capture, review and reading still work.
4. **AI suggests, the user confirms.** Themes, memos and cleanups are drafts until accepted.
5. **AI never invents book content.** Every generated claim cites the user's insights or the Idea Map.
6. **Guest mode is permanent.** The app works without an account, with the library on the phone only.
7. **The user's library is never limited or locked in.** No book cap, and full export stays free.
8. **No note content in analytics.** Event counts only, disclosed, with an off switch.

## Current state

Checked against the code on 24 December 2026.

| Area              | Today                                                                                                | Consequence                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Storage           | Zustand + AsyncStorage. Books and insights are at persist `version` 1, with a migration from 1.0.0   | The next change of shape needs version 2                     |
| Settings          | `settings-store-v1`: reminder and last typed kind                                                    | Belongs to the phone, not part of backups                    |
| Backup            | JSON, `CURRENT_FORMAT_VERSION = 2`. Version 1 files still import                                     | Older app versions reject files with a higher version        |
| Insight           | Has `kind`, `source`, `page`, `note`, `review`, `experiment`, `updatedAt`                            | `kind` is `quote` or `idea`. Nothing sets `source: scan` yet |
| Book              | Has `cover`, `isbn`, `pageCount`, and a description from Open Library. The genre list is still fixed | Backup import rejects any genre outside `BOOK_GENRES`        |
| Tabs              | Today, Shelf, ＋, Ideas, You                                                                         | Matches M3, except that "Mind" is called "Ideas"             |
| Outside services  | Open Library for books. Google ML Kit, which reads barcodes on Android, sends Google diagnostics     | Both are in the privacy policy                               |
| Theme             | Locked to light in `app.json`                                                                        | No dark mode                                                 |
| Backend, accounts | None                                                                                                 | Expected before M4                                           |
| Analytics         | None                                                                                                 | Gates can't be measured yet                                  |
| iOS               | Never tested with these features                                                                     | Step 1 is Android only                                       |

## MVP step 1: what is left

The design's own checklist is in [Done when](./superpowers/specs/2026-12-22-readnest-mvp-design.md#done-when).

**Check on a phone** (as far as the repository records, none of this has been done yet)

- [ ] Scan the barcode of a real book
- [ ] A reminder arrives on a day with something due, and none on a day without
- [ ] Update an installed 1.0.0 with a real library to 1.2.0, and compare the book and idea counts
- [ ] Capture and review with TalkBack

**Release**

- [ ] New store build. `expo-camera`, `expo-image` and `expo-notifications` can't arrive over the air
- [ ] Publish the privacy policy in English and Slovak in `bitloom_portfolio`, from [`privacy-update-1.2.0.md`](./privacy-update-1.2.0.md)
- [ ] Fill in the Play data safety form. The answer is no longer "no data collected", because of ML Kit

**Known gaps in the app**

- Screen readers announce an idea in a list as "Edit idea", without its text
- What the reader wrote for Apply and "Did it work?" can't be seen again after answering
- Notes stop at 3,000 characters without a warning
- One idea with a missing date or book blocks the import of a whole backup

**Decide:** what follows page scan. See [Open decisions](#open-decisions).

Step 2 (book summary, speech, dark mode) is only an [outline](./superpowers/specs/2026-12-22-readnest-mvp-design.md#step-2).
It gets its own design after step 1 has been used for a while.

## Build order

> **This differs from Chapter X of the product direction.** Chapter X builds accounts, sync, the
> AI gateway and SQLite first. This plan tests the riskiest assumption first: will readers come back
> to a daily review of their own ideas? The backend waits until there is evidence that they do.
> Milestones have no dates, because the dates in Chapter X assume the other order.

| Milestone                  | Contents                                                                  | Needs a backend            | Status (24 December 2026)                                          |
| -------------------------- | ------------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------ |
| **M1: Daily Nest**         | Review schedule, Today screen, morning notification, analytics            | No (hosted analytics only) | Built, except analytics                                            |
| **M2: Fast capture**       | ISBN barcode, page scan, insight kinds and page numbers                   | No                         | Built, except page scan (postponed)                                |
| **M3: Beta polish**        | Dark mode, covers, onboarding, imports, new navigation                    | No                         | Navigation and covers built. Dark mode, onboarding and imports not |
| **M4: Voice + AI gateway** | On-device transcription, AI cleanup, suggested themes                     | Yes, first one             | Not started                                                        |
| **M5: Accounts + sync**    | SQLite, optional sign-in, sync, widgets, share cards, open-source release | Yes                        | Not started. The licence is chosen                                 |
| **Gate 1**                 | Decide whether to continue                                                |                            |                                                                    |
| **M6: Stage 2**            | Ask your library, coach, Book Memos, companions, Idea Map signals         | Yes                        |                                                                    |
| **Gate 2**                 | Decide whether to continue                                                |                            |                                                                    |
| **M7: Stage 3**            | Idea Map v1, Plus, Reading Wrapped                                        | Yes                        |                                                                    |

Run M1 and M2 with a beta group of 30–50 readers. If hardly anyone in the beta returns to the
Daily Nest, fix that before starting M4. The beta needs analytics first, or its result can't be measured.

## M1: Daily Nest

**Goal:** a reader opens the app in the morning, reviews a few of their own ideas in about
90 seconds, and leaves.

### Built in step 1

The types are in `src/types/insight.ts`, the schedule and card selection in `src/utils/review.ts`, and
the reminder in `src/utils/reminderPlan.ts` and `src/utils/reminders.ts`. The rules are in the
[step 1 design](./superpowers/specs/2026-12-22-readnest-mvp-design.md#today). It changed this plan's original version in these ways:

- **Sharpen adds a note** under the original. A review never changes the content.
- **Due dates are calendar dates** (`YYYY-MM-DD`), not timestamps.
- **New ideas come before overdue old ones**, so "Comes back tomorrow" holds with a large library.
- **Old ideas return more slowly:** 5 on the day of the update, then 2 a day, instead of 5 a day.
- **"Review 5 more"** appears when more ideas are due. The size of the backlog is never shown.
- **An experiment can be answered "Not yet"**, which asks again in 7 days.
- **Reminders are planned 14 days ahead** and then stop, if the app isn't opened.

Unchanged: up to 5 cards a day, reviews on days 1, 3, 7 and 16 after capture, then the gap doubles up to 180 days.

### Analytics (not built)

| Event                 | Properties              |
| --------------------- | ----------------------- |
| `app_opened`          | none                    |
| `book_added`          | `method`                |
| `insight_captured`    | `source`, `duration_ms` |
| `nest_opened`         | `due_count`             |
| `nest_card_reviewed`  | `outcome`, `step`       |
| `nest_completed`      | `card_count`            |
| `notification_opened` | none                    |

Never send titles, authors, tags, notes or ISBNs. D30 retention needs a stable, random install ID.
The privacy policy, both in the app (`app/privacy-policy.tsx`) and in `docs/privacy.html`, and the
store data-safety forms must change **in the same release**.

### Done when

- [ ] Schedule logic is pure functions in `src/utils/`, tested for late reviews, midnight and time-zone changes.
      _Only a test for the phone changing time zone is missing_
- [ ] Upgrading from the current release keeps every book and insight.
      _Covered by tests, but not tried on an installed 1.0.0_
- [x] Version 1 and version 2 backups both import, in replace and merge modes
- [ ] The review works offline and with a screen reader. _Offline checked on an emulator, screen reader not_
- [ ] Analytics can be switched off, and no event contains note content. _Not built_
- [x] Maestro flows cover capture and review → all done. _Separate flows, because a new idea is only due the
      next day. They ran on an Android emulator, not in CI_

## M2: Fast capture

**Goal:** median time from tapping ＋ to a saved insight is under 5 seconds.

**Barcode add: built in step 1**

- Scans an ISBN with `expo-camera` and looks it up in Open Library. Title search uses the same source.
- Fills in title, author, cover, page count and description. Adding a title alone always works, also offline.
- Recognises a book that is already in the library.
- Google Books was left out, because it needs a key inside the app. Subjects aren't saved yet.
- Known weakness: Open Library finds few Slovak and Czech books.

**Page scan: postponed**

The [test on real pages](./superpowers/specs/2026-12-22-readnest-mvp-design.md#result-of-the-test-22-december-2026-not-passed)
on 22 December 2026 passed 7 of 10 pages at best, and 8 were needed. Recognition was fast and worked
offline, but it dropped hyphens at line ends and failed both Slovak pages (ť and ľ came out as t and l).
If it is picked up again:

- Take a photo, recognise the text on the device, select the passage, save.
- Default to the book currently being read. Read the page number from the photo when possible.
- Discard the photo after the text is extracted. _(default)_
- Update the privacy policy in the same release. The text is ready in `privacy-update-1.2.0.md`.

**Data:** `kind`, `source`, `page`, `isbn` and `pageCount` are built. Still open from the original plan: the
kinds `question` and `action`, the sources `voice`, `import` and `share`, `chapter`, and `subjects` on `Book`.
Add each one together with the feature that needs it. Insights from before 1.2.0 have no `kind`.

## M3: Beta polish

**Built in step 1**

- **Navigation:** Today · Shelf · ＋ · Ideas · You. Ideas becomes Mind once it can answer questions.
- **Shelf:** covers and idea counts.

**Not built**

- **Onboarding:** pick a book that changed your thinking → write one idea you remember → see when it
  comes back. Under 2 minutes, no account. Voice input joins in M4. Today only shows a one-line
  explanation and "Save your first idea" when the library is empty.
- **Dark mode:** `src/utils/colors.ts` has light values only and needs a second set. Planned for step 2.
- **Shelf:** page progress.
- **Genres:** replace the fixed picker with subjects. Keep reading `genre` from old backups. New books
  found online already get `Unknown`.
- **Imports:** Kindle `My Clippings.txt` first, then Goodreads and StoryGraph CSV. Spread review dates
  as in the update from 1.0.0 (`spreadReviews`).

## M4: Voice and the AI gateway

- Hold to talk, transcribe on the device, save the raw text at once, then offer the cleaned-up
  version as a suggestion.
- The app calls only our gateway. **No provider API key ever ships in the app.**
- The gateway routes by task, limits use per user, and enforces a **hard monthly budget cap**. When
  the cap is reached, AI features pause and everything else keeps working.
- Use providers under no-training terms. Don't log prompt or response content.
- Suggested themes replace typed tags. Existing tags carry over as themes.

## M5: Accounts, sync and public launch

- Move storage to `expo-sqlite` as an offline cache. Keep the AsyncStorage data until the migration
  is verified. Bring this forward if beta libraries get large: AsyncStorage on Android defaults to a 6 MB limit.
- Optional sign-in with Apple or Google. Suggest it at around 10 insights, never require it.
- Deletes must sync, so they need tombstones. `Insight.updatedAt` is needed to resolve conflicts.
- Account deletion must be available in the app and must delete server data.
- Home and lock-screen widgets, share cards, share extension.
- Open-source release: check the git history for secrets, then add a contribution guide and trademark
  note. The licence, GPL-3.0, and a readme are in place. The backend, prompts and Idea Map data stay in a separate private repository.

## After Gate 1

Specify these in detail only once Gate 1 is met.

- **M6:** Ask your library with citations, reading coach, Book Memos, weekly letter, author companions,
  and collection of opt-in Idea Map signals (not shown to users yet).
- **M7:** Idea Map v1, Readnest Plus through RevenueCat, Reading Wrapped.

Rules already fixed for the Idea Map: opt-in only, anonymised, never includes personal reflections,
and shown only for books with **at least 20 contributing readers**. It needs a legal review of quote use before launch.

## Gates

| Gate                  | Pass when                                                                                          | If not                                                                                                |
| --------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **1: Useful alone**   | ~500 early readers · D30 retention ≥ 25% · 40% of weekly actives use the Daily Nest 3+ days a week | Iterate until about month 12, then shut down the backend and keep a lean, local-first open-source app |
| **2: Concentrated**   | 30 books with ≥ 20 contributors · Idea Map opt-in ≥ 50% · installs arriving without paid promotion | Don't launch Plus or the Idea Map                                                                     |
| **3: Network effect** | Idea Map books grow without a push · 4–6% of engaged readers convert to Plus                       | Not defined yet                                                                                       |

Because of the fallback, the app must always be able to run without the backend.

## Don't build yet

- Paywall, subscription or usage limits on the library (after Gate 2)
- Any visible Idea Map feature (after Gate 2)
- Web app, iPad layout, reading circles, Obsidian live sync (2028 or later)
- On-device language models or bring-your-own-key AI (dropped)
- End-to-end encrypted sync (dropped)
- Badges or leaderboards. A review streak that forgives missed days is fine

## Engineering notes

- **Native modules can't ship over the air.** Text recognition, speech and SQLite would each need a new
  store build. `runtimeVersion` follows `appVersion`, so raise the app version
  whenever native code changes. Otherwise an `eas update` can reach builds that lack the module.
- **Every change to `Book` or `Insight`** needs four things together: the type, a store migration,
  a `CURRENT_FORMAT_VERSION` bump with `validateBackup`, and tests using an old backup file.
- **Add new fields as optional** and fill them in the migration.
- Code conventions, commands and test setup are in [`CLAUDE.md`](../CLAUDE.md).

## Open decisions

| Decision                                              | Recommendation                                                                                                                                                      | Needed before |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Gates, fallback, and weekly hours and money to invest | Agree and write down                                                                                                                                                | A beta        |
| Analytics tool                                        | Privacy-friendly; PostHog or TelemetryDeck. Check that it can report D30 retention                                                                                  | A beta        |
| What follows page scan                                | Use step 1 for a while, then choose between speech and another try at page scan in the step 2 design. Slovak pages need better recognition than `rn-mlkit-ocr` gave | Step 2        |
| Monthly AI cap and who pays                           | About $0.20 per active reader per month (estimate)                                                                                                                  | M4            |
| Backend stack and AI providers                        | Managed services                                                                                                                                                    | M4            |
| Outside contributions                                 | GPL-3.0 is chosen. Get legal advice on app stores. A contributor agreement is needed if we want to keep full rights                                                 | M5            |
| Stage 2 titles, communities and authors               | Start outreach during M1                                                                                                                                            | M6            |

## Documents that are out of date

- `docs/guidelines.md` and `docs/roadmap.md` describe the previous direction: no backend, and a paid tier as
  the next phase. This plan takes precedence for new work.
- `docs/google-play-submission-report.md` was written for 1.0.0. Its data safety answer ("everything: None")
  is wrong for 1.2.0. Use `docs/privacy-update-1.2.0.md`.

The privacy policy in the app and in `docs/privacy.html` matches 1.2.0. It must change again with analytics or page scan.
