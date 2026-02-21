# Readnest — Product Requirements

## Product Overview

Readnest is a mobile book tracking app that helps users organize their reading and capture insights from the books they read. The app serves as a personal reading companion where users can track what they're reading, record ideas and reflections, and revisit them later for inspiration and growth.

All data is stored locally on the device. There are no user accounts, no cloud sync, and no data collection. The app works entirely offline.

### Vision

Help users intentionally capture, organize, and reflect on insights from books so they can turn reading into long-term personal growth.

### Target Users

- Personal growth oriented readers
- Readers of non-fiction (self-development, business, psychology, etc.)
- Users who want to retain and revisit knowledge from books
- People who prefer clean, distraction-free interfaces

### Non-Goals (MVP)

- Social network features or public profiles
- Complex gamification
- Desktop or web app
- Marketplace features

## Core Concepts

- **Book** — A reading item the user wants to track. Each book has a status (To Read, Reading, or Finished), a genre, and optional details like author and description.
- **Insight** — A user-written reflection, idea, or quote captured from a book. Insights are always attached to a specific book.
- **Tag** — A user-defined label applied to insights. Tags enable discovery of related insights across different books.

## Product Requirements

### Library

1. The library is the home screen of the app, displaying all books grouped by reading status: Reading, To Read, and Finished.
2. Each book card shows its title, author, genre, and the number of insights attached to it.
3. Users can add a new book from the library screen.
4. Users can quickly create a new insight from the library via a floating action button. The insight form allows selecting which book to attach it to.
5. Tapping a book card navigates to that book's detail screen.
6. Empty sections (statuses with no books) are hidden from the view.

### Book Management

7. Users can add a new book by providing a title (required), author, genre, description, reading status, and creation date.
8. The app supports 32 genre categories (e.g., Fiction, Non-Fiction, Sci-Fi, Biography, Self-Help, etc.).
9. Books have three possible statuses: To Read, Reading, and Finished.
10. Users can edit any book's details after creation.
11. Users can delete a book. Deleting a book also removes all insights attached to it.
12. The book detail screen shows the book's information, its reading status, and a list of all insights for that book.
13. Users can quickly cycle a book's status by tapping the status badge on the detail screen (To Read → Reading → Finished → To Read).
14. When a book is marked as Finished, a finish date is recorded. Users can also set the finish date manually.
15. Users can view a book's full description in an "About the book" overlay on the detail screen.

### Insight Management

16. Users can create a new insight from a book's detail screen. The insight is automatically attached to that book.
17. Users can also create a new insight from the library screen, choosing which book to attach it to via a book picker.
18. Each insight consists of written content (required) and optional tags.
19. Tags are entered as a comma-separated list and are normalized (lowercased, trimmed, deduplicated) on save.
20. Users can edit an existing insight's content and tags.
21. Users can delete an insight from the book detail screen.
22. After saving a new insight, if its tags match tags on other existing insights, the app shows a contextual notification suggesting the user explore related insights.

### Insights Browser

23. The Insights tab provides a cross-book view of all insights, grouped by book.
24. Users can search and filter insights by content or tag using a text search bar.
25. Tapping a tag on any insight filters the view to show all insights matching that tag.
26. The screen displays a total count of insights (or matching results when filtered).
27. Section headers show the book title, author, and count of insights in that section.

### Timeline

28. The Timeline tab shows a feed of recent activity from the last 7 days.
29. Activity events include: writing a new insight and finishing a book.
30. Each event shows a description and relative timestamp, and tapping it navigates to the related book.
31. A summary panel at the top shows stats for the last 90 days: insights written, books finished, and a preview of the most recent insight.

### Empty States

32. Each screen provides a meaningful empty state when there is no data to display.
33. Empty states encourage the user to take the next action (e.g., add a first book, write a first insight).
34. The tone is motivational, short, and encouraging of reflection.

### More

35. The More tab provides a settings-style menu with grouped items: About, Contact, Support, and Privacy Policy.
36. The About item opens a modal displaying the app name, version, and app icon.
37. The Contact item opens a modal with developer and company information, email, and website link.
38. The Support item opens a "Buy Me a Coffee" page for the developer. It is visually highlighted to draw user attention.
39. The Privacy Policy item navigates to a dedicated screen confirming that no data is collected or transmitted and all data remains on the device.

## UX Principles

- Minimal friction — fast capture with as few steps as possible
- Clean typography and no clutter
- Encouraging, non-intrusive tone
- No blocking UI during save operations

## Monetization

- No ads
- Optional donation via Buy Me a Coffee, accessible from the More screen
- No paywalls

## Roadmap

### Phase 1 (Current MVP)

- Book CRUD with genres and statuses
- Insight CRUD with tags
- Insights browser with search and filtering
- Timeline with activity feed and stats
- More screen with about, contact, donation link, and privacy policy
- Local-only data storage

### Phase 2

- Authentication (Google OAuth)
- Cloud sync and data persistence backend
- Cross-device access

### Phase 3

- AI-assisted features (insight summarization, tag suggestions, reflection prompts)
- Notification reminders (opt-in)

## Guiding Principle

This product exists to help users transform reading into structured thinking and long-term growth. Every feature must support clarity, reflection, and intentional learning.
