# Prefill the book description from Open Library

Status: approved 2026-12-23. Size: small change.

## Intent

When a reader picks a book found on Open Library, save its description with the
book if there is one.

## Goals

- **Search result picked:** the new book is saved with the description.
- **Barcode scanned:** the same. The ISBN record had no description in testing,
  so a search by ISBN runs alongside the lookup. If it fails, the book is still
  found, without a description.
- **"Find online" while editing:** fills the description only when the field is
  empty or blank. The reader's own text is never replaced.
- **Cleanup:** normalise line breaks, drop the link list some entries end with
  (after a `----` line, such as "Also contained in"), trim to
  `MAX_BOOK_DESCRIPTION_CHARS`. Markdown links keep only their words, and
  source credits are removed (added after review).
- **No description:** the field stays empty, as today.
- **Privacy policy:** both copies say the search finds the author, cover and
  description.

## Non-goals

- Filling in books already in the library, other than through "Find online".
- Choosing or translating the description's language.
- Any new screen, or showing descriptions in search results.

## Constraints

- No new kind of data leaves the device: the same title, author or ISBN goes to
  the same service.
- `Book.description` already exists, so there is no store migration or backup
  format change.
- Open Library answers 500 when `description` is requested without `key`
  (tested 2026-12-23). Always request both.
- Adding a book must never fail or wait for a second step because of its
  description.

## Approaches

1. **Ask for `description` in the search (picked).** No extra request for
   searches, and the text is there when the book is picked. Responses are
   somewhat larger.
2. **Fetch the work record after picking.** Smaller searches, but one more
   request (about 0.8 s) that can fail or finish after the book is saved.

In a check of 8 popular titles, 7 had a description, the longest 1,776
characters.
