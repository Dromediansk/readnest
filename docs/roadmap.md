## Roadmap

### Guiding principle

Readnest stays **local-first**: the device is the source of truth, the app works fully
offline, and we hold no user accounts and no personal data. Monetization and AI must
preserve this. We distinguish:

- **Local-first** — data lives on-device; the app works offline.
- **Zero-network** — nothing ever leaves the device.

We keep local-first, and only relax zero-network for explicit, opt-in actions the user
initiates. Nothing is persisted server-side, and there is no account.

### Phase 1 (Current MVP)

- Book CRUD with genres and statuses
- Insight CRUD with tags
- Insights browser with search and filtering
- Timeline with activity feed and stats
- More screen with about, contact, donation link, and privacy policy
- Local-only data storage

### Phase 2 — Paid "Plus" tier (no privacy cost)

Lowest-friction, privacy-safe revenue. No account required — entitlements are tied to the
user's App Store / Google Play account, checked via RevenueCat (`react-native-purchases`).
"Restore Purchases" replaces login; the same store account restores Plus on a new device.

- Account-less subscription / one-time purchase via RevenueCat (StoreKit 2 + Play Billing)
- Free tier caps at a book limit (e.g. 30–50); Plus unlocks unlimited books
- Premium themes, custom accents, and app icons
- Advanced insights computed **entirely on-device** (reading pace, genre breakdowns, yearly wrapped)
- Extra export formats and home-screen widgets

### Phase 3 — End-to-end encrypted sync (optional, still account-less)

- Cross-device sync where Readnest holds no readable data and no keys
- Device pairing via QR-code / shared-key scheme instead of an account
- Note: account-less means no automatic cross-platform carry-over (iOS purchase ≠ Android purchase)

### Phase 4 — Privacy-respecting AI (premium hook)

Marketed as: *"Your library never leaves your phone. When you tap an AI action, only that
request's text is sent, processed instantly, and stored nowhere — no training, no logs,
no account."* Each AI action shows an in-app one-line "what gets sent" note.

- **On-device first** where viable: Apple Foundation Models (iOS 18+) / Core ML for
  auto-tagging, classification, and quote extraction — nothing leaves the device
- **Stateless cloud proxy** for richer generation: a serverless function with no database
  that forwards only the chosen text to a **zero-retention** LLM API and persists nothing
- Entitlement enforced without accounts: app sends its anonymous RevenueCat App User ID or
  a signed StoreKit JWS receipt; the proxy validates it before calling the LLM
- Rate limiting keyed to the validated transaction ID / anonymous ID
- Candidate features: summarize my notes for a book, "what to read next" from my shelf,
  auto-tagging, quote extraction, reading-mood insights
- Features that can run locally (shelf-based recommendations, stats) stay on-device; only
  LLM generation uses the proxy

### Later / opt-in

- Notification reminders (opt-in)
- Optional lightweight account *only* if cross-platform purchase linking is ever needed
