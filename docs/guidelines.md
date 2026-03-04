# Readnest — Product Guidelines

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

The library is the home screen, displaying all books grouped by reading status. Users can add new books and quickly capture insights from here.

### Book Management

Users can create, edit, and delete books. Each book has a title (required), author, genre, description, reading status, and relevant dates. Books support three statuses: To Read, Reading, and Finished. Deleting a book removes all of its insights. A book detail screen shows the book's information alongside its insights.

### Insight Management

Users capture insights (reflections, ideas, quotes) and attach them to a specific book. Each insight has written content (required) and optional tags for cross-book discovery. Insights can be created from a book's detail screen or from the library. The app surfaces related insights when tags overlap across books.

### Insights Browser

A cross-book view of all insights, grouped by book. Users can search and filter by content or tag to discover connections across their reading.

### Timeline

An activity feed showing recent reading milestones — insights written and books finished — with a summary of stats over a longer period.

### Empty States

Every screen provides encouraging empty states that guide the user toward their next action.

### Notification Reminders

An opt-in inactivity nudge that encourages users to capture insights regularly. When a user hasn't added an insight for 7 days, a one-time notification is scheduled at 8:00 PM. Adding a new insight resets the timer. The notification taps through to the new-insight screen. Permissions are requested on first launch.

### More

A settings-style screen with app information, developer contact, a donation link, and a privacy policy.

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

## Guiding Principle

This product exists to help users transform reading into structured thinking and long-term growth. Every feature must support clarity, reflection, and intentional learning.
