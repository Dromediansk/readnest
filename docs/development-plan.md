# Readnest Development Plan

What to build, in what order, and the rules to follow while building it. The reasoning,
mockups and business case are in [`product-direction.html`](./product-direction.html) (Revision 3).

**Status:** proposal. Nothing here is built yet unless it is listed under [Current state](#current-state).

**In progress (December 2026):** [MVP step 1](./superpowers/specs/2026-12-22-readnest-mvp-design.md)
takes the daily review from M1, page scan and barcodes from M2, and navigation and covers from M3.
Where that design differs from this plan, it wins. M1's analytics isn't part of it and is still
needed before a beta.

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

| Area                         | Today                                                           | Consequence                                           |
| ---------------------------- | --------------------------------------------------------------- | ----------------------------------------------------- |
| Storage                      | Zustand + AsyncStorage (`books-store-v1`, `insights-store-v1`)  | Neither store sets a persist `version` or `migrate`   |
| Backup                       | JSON, `CURRENT_FORMAT_VERSION = 1` in `src/utils/backup.ts`     | Older app versions reject files with a higher version |
| Insight                      | `id`, `bookId`, `tags`, `content`, `createdAt`                  | No review, kind, source or page data                  |
| Book                         | Fixed genre list; `cover` exists in the type but is never shown | Backup import rejects any genre outside `BOOK_GENRES` |
| Tabs                         | Library, Insights, Timeline, More                               | No daily review                                       |
| Theme                        | Locked to light in `app.json`                                   | No dark mode                                          |
| Backend, accounts, analytics | None                                                            | Gates can't be measured yet                           |

## Build order

> **This differs from Chapter X of the product direction.** Chapter X builds accounts, sync, the
> AI gateway and SQLite first. This plan tests the riskiest assumption first: will readers come back
> to a daily review of their own ideas? The backend waits until there is evidence that they do.
> Milestones have no dates, because the dates in Chapter X assume the other order.

| Milestone                  | Contents                                                                  | Needs a backend            |
| -------------------------- | ------------------------------------------------------------------------- | -------------------------- |
| **M1: Daily Nest**         | Review schedule, Today screen, morning notification, analytics            | No (hosted analytics only) |
| **M2: Fast capture**       | ISBN barcode, page scan, insight kinds and page numbers                   | No                         |
| **M3: Beta polish**        | Dark mode, covers, onboarding, imports, new navigation                    | No                         |
| **M4: Voice + AI gateway** | On-device transcription, AI cleanup, suggested themes                     | Yes, first one             |
| **M5: Accounts + sync**    | SQLite, optional sign-in, sync, widgets, share cards, open-source release | Yes                        |
| **Gate 1**                 | Decide whether to continue                                                |                            |
| **M6: Stage 2**            | Ask your library, coach, Book Memos, companions, Idea Map signals         | Yes                        |
| **Gate 2**                 | Decide whether to continue                                                |                            |
| **M7: Stage 3**            | Idea Map v1, Plus, Reading Wrapped                                        | Yes                        |

Run M1 and M2 with a beta group of 30–50 readers. If hardly anyone in the beta returns to the
Daily Nest, fix that before starting M4. Spike page scan during M1: it is the largest technical unknown.

## M1: Daily Nest

**Goal:** a reader opens the app in the morning, reviews a few of their own ideas in about
90 seconds, and leaves.

### Data

```ts
// src/types/insight.ts
export type ReviewOutcome = "keep" | "sharpen" | "apply" | "letgo";

export type InsightReview = {
  step: number; // index of the next review in the schedule
  dueAt: string | null; // null = no longer scheduled
  lastReviewedAt?: string;
  lastOutcome?: ReviewOutcome;
};

export type InsightExperiment = {
  note: string;
  startedAt: string;
  reflectAt: string;
  reflection?: string;
};

export type Insight = {
  // ...existing fields
  updatedAt?: string;
  review?: InsightReview;
  experiment?: InsightExperiment;
};
```

This is simpler than the model in Chapter VII. `interval` and `ease` are left out until there is
outcome data to tune them with. `experiment` replaces `appliedAs`.

### Schedule

- Reviews fall on days **1, 3, 7 and 16** after capture, so the gaps are 1, 2, 4 and 9 days.
- After day 16, double the previous gap each time (18, 36, …), up to 180 days. _(default)_
- Count each gap from the day the review happened, so a late review doesn't cause a pile-up. _(default)_
- "Day" means the user's local calendar day, not 24 hours. _(default)_

| Outcome | Effect                                                                            |
| ------- | --------------------------------------------------------------------------------- |
| Keep    | Move to the next step                                                             |
| Sharpen | Save the rewritten content, then treat as Keep                                    |
| Apply   | Ask for a short experiment note, set `reflectAt` 7 days ahead, then treat as Keep |
| Let go  | Set `dueAt` to `null`. **The insight is not deleted** and stays in the library    |

### Today screen

- Show up to **5** due cards, most overdue first, with insights from books being read first on ties. _(default)_
- Each card shows the content, the book title and when it was captured.
- Due experiments appear as a "Did it work?" card.
- States to design: cards due, all done, nothing due yet, no insights at all.
- Today becomes the first tab. The rest of the navigation changes in M3.

### Notification

- One local notification a day through `expo-notifications`, opt-in, 8:00 by default.
- Ask for permission after the first completed review, not at launch. _(default)_
- Don't send one when nothing is due. Reschedule whenever due dates change.

### Migration

- Set `version` and `migrate` on the insights store.
- Give existing insights a `review`, and **spread their first due dates** at up to 5 per day.
  Otherwise the whole library is due on the first morning. _(default)_
- Raise `CURRENT_FORMAT_VERSION` to 2. Version 1 files must still import, with a schedule added.
- `validateBackup` must check the new fields when present, and not require them.
- Replace and merge imports must both keep review state.

### Analytics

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

- [ ] Schedule logic is pure functions in `src/utils/`, tested for late reviews, midnight and time-zone changes
- [ ] Upgrading from the current release keeps every book and insight
- [ ] Version 1 and version 2 backups both import, in replace and merge modes
- [ ] The review works offline and with a screen reader
- [ ] Analytics can be switched off, and no event contains note content
- [ ] A Maestro flow covers capture → review → all done

## M2: Fast capture

**Goal:** median time from tapping ＋ to a saved insight is under 5 seconds.

**Barcode add**

- Scan an ISBN with `expo-camera`, then look it up in Open Library, with Google Books as the fallback.
- Pre-fill title, author, cover, page count and subjects. The current form stays as the fallback
  for books that aren't found, or when offline.
- Detect a book that is already in the library by ISBN.
- The lookup sends the ISBN to a third party, so the privacy policy must say so in this release.

**Page scan**

- Take a photo, recognise the text on the device (Apple Vision / ML Kit), swipe over the passage, save.
- Default to the book currently being read. Read the page number from the photo when possible.
- Discard the photo after the text is extracted. _(default)_
- The spike should answer: which module works with Expo SDK 57, accuracy on curved pages and in dim
  light, language support, and how the swipe selection feels.

**Data:** add to `Insight` `kind` (`quote | idea | question | action`), `source`
(`typed | scan | voice | import | share`) and `location` (`page`, `chapter`). Add to `Book` `isbn`,
`pageCount` and `subjects`, and use the existing `cover` field for the cover image. Existing insights
default to `idea` and `typed`.

## M3: Beta polish

- **Navigation:** Today · Shelf · ＋ · Mind · You. Library becomes Shelf, Insights becomes Mind,
  Timeline and More merge into You.
- **Onboarding:** pick a book that changed your thinking → write one idea you remember → see when it
  comes back. Under 2 minutes, no account. Voice input joins in M4.
- **Dark mode:** `src/utils/colors.ts` has light values only and needs a second set.
- **Shelf:** covers, page progress and idea counts.
- **Genres:** replace the fixed picker with subjects. Keep reading `genre` from old backups.
- **Imports:** Kindle `My Clippings.txt` first, then Goodreads and StoryGraph CSV. Spread review dates
  as in the M1 migration.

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
- Open-source release: check the git history for secrets, then add a licence, contribution guide and
  trademark note. The backend, prompts and Idea Map data stay in a separate private repository.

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

- **Native modules can't ship over the air.** `expo-notifications`, `expo-camera`, text recognition and
  SQLite each need a new store build. `runtimeVersion` follows `appVersion`, so raise the app version
  whenever native code changes. Otherwise an `eas update` can reach builds that lack the module.
- **Every change to `Book` or `Insight`** needs four things together: the type, a store migration,
  a `CURRENT_FORMAT_VERSION` bump with `validateBackup`, and tests using an old backup file.
- **Add new fields as optional** and fill them in the migration.
- Code conventions, commands and test setup are in [`CLAUDE.md`](../CLAUDE.md).

## Open decisions

| Decision                                              | Recommendation                                                                                                                           | Needed before |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Gates, fallback, and weekly hours and money to invest | Agree and write down                                                                                                                     | M1            |
| Analytics tool                                        | Privacy-friendly; PostHog or TelemetryDeck. Check that it can report D30 retention                                                       | M1            |
| Text recognition module                               | Decide from the spike                                                                                                                    | M2            |
| Monthly AI cap and who pays                           | About $0.20 per active reader per month (estimate)                                                                                       | M4            |
| Backend stack and AI providers                        | Managed services                                                                                                                         | M4            |
| Licence                                               | GPL-3.0 or AGPL-3.0, after legal advice on app stores. Outside contributions need a contributor agreement if we want to keep full rights | M5            |
| Stage 2 titles, communities and authors               | Start outreach during M1                                                                                                                 | M6            |

## Documents that still describe the old direction

`docs/guidelines.md` and `docs/roadmap.md` describe a local-first app with no backend. Until they
are updated, this plan takes precedence for new work. The privacy policy is accurate today and must
change with the M1 release.
