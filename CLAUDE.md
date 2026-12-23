# CLAUDE.md

## Project Overview

Readnest is a React Native + Expo app for remembering and applying what you read. TypeScript strict mode is enabled.

**Today:** save ideas from books quickly, and get a few of them back each day to review. All data is stored on-device using Zustand + AsyncStorage — there is no backend, account system, or analytics. The only outside service is Open Library, for finding books.

**Naming:** the interface says "idea". Code, storage keys and `testID`s keep the name `Insight`.

**Direction:** `docs/development-plan.md` is the source of truth for new work: milestones, data model changes, and what not to build yet. Read it before planning or building a feature.

- Work on the current milestone only (now **MVP step 1**, designed in `docs/superpowers/specs/2026-12-22-readnest-mvp-design.md`; where it differs from the plan, it wins. Update this line when it changes). Don't add a backend, accounts, or sync before the milestone that introduces them.
- The app must always work offline and without an account.
- `docs/guidelines.md` and `docs/roadmap.md` describe the previous direction. Where they conflict with the plan, the plan wins.
- `docs/product-direction.html` holds the reasoning and mockups. It is large; open it only when the plan isn't enough.

## Tech Stack

- **Framework:** Expo ~58, React 19.3, React Native 0.88
- **Routing:** Expo Router (file-based routing in `app/`)
- **Styling:** NativeWind + Tailwind CSS
- **State:** Zustand with AsyncStorage persistence
- **Icons:** Ionicons via `@expo/vector-icons`
- **Fonts:** Montserrat (Regular, Medium, SemiBold, Bold)
- **Dates:** dayjs
- **E2E:** Maestro (YAML flows in `e2e/`)
- **File I/O:** `expo-document-picker`, `expo-file-system`, `expo-sharing` (used by backup/restore)
- **Camera:** `expo-camera` (barcodes)
- **Covers:** `expo-image`, cached on disk
- **Reminders:** `expo-notifications`, local notifications only

## Commands

- `npm start` — start Expo dev server
- `npm run android` — run on Android
- `npm run android:release` — run Android release variant
- `npm run ios` — run on iOS
- `npm run lint` — run ESLint + Prettier
- `npm test` — run all tests
- `npm run test:watch` — run tests in watch mode
- `npm run test:coverage` — run tests with coverage report
- `npm run check-deps` — `expo install --fix` to align native deps with Expo SDK
- `npm run prebuild` — clean Expo prebuild
- `npm run update:preview` — publish OTA update via EAS to the `preview` branch
- `npm run e2e` — run all Maestro E2E flows in `e2e/flows/`
- `npm run e2e:one` — run a single Maestro flow (pass file path as arg)

## Project Structure

```
app/                  # Expo Router screens and layouts
  index.tsx           # Root redirect → (tabs)
  (tabs)/             # Today (index), Shelf, ＋ (add, opens /capture), Ideas, You
  capture.tsx         # Save an idea (modal, optional bookId)
  books/[id]/         # Book details, edit, find cover, and insight editing
  add-book.tsx        # Find a book by title or barcode
  add-book-manual.tsx # Add a book by hand
  recent-activity.tsx # Opened from You
  privacy-policy.tsx  # Privacy policy (modal)
src/
  components/         # Feature components (BookCard, InsightForm, etc.)
    books/            # Book picker, covers, barcode scanner
    capture/          # Capture modes
    today/            # Daily review cards
    shared/           # Generic reusable components (Toast, IconButton, DateField, etc.)
  store/              # Zustand stores (booksStore.ts, insightsStore.ts, settingsStore.ts)
  types/              # TypeScript type definitions (book.ts, insight.ts, backup.ts)
  utils/              # helpers, colors, constants (contants.ts), tags, navigation, backup,
                      # review (schedule), localDate, bookLookup (Open Library), reminders
  test-utils/         # Shared testing helpers
mocks/                # Mock data for development
assets/               # App icons and splash screen images
e2e/                  # Maestro E2E tests (flows/, helpers/, config.yaml, TESTING_STRATEGY.md)
docs/                 # Development plan, product direction, older guidelines and roadmap
```

## Code Conventions

### Exports

- Prefer **named exports** over default exports wherever possible

### Components

- Use **arrow functions**, not regular function declarations
- Named exports: `export const ComponentName = ({ prop }: Props) => { ... }`
- PascalCase filenames for components, camelCase for utilities and stores

### TypeScript

- Prefer **`type` over `interface`** for all type definitions
- Use `type` keyword for type-only imports: `import type { Book } from "@/types/book"`
- Prop types follow the pattern: `type ComponentNameProps = { ... }`

### Styling

- Prefer **Tailwind/NativeWind** (`className` prop) over the `style` prop
- When using components from external libraries (e.g., Ionicons), wrap them with **`cssInterop`** from nativewind to enable Tailwind styling:
  ```tsx
  import { cssInterop } from "nativewind";
  const TailwindIonicons = cssInterop(Ionicons, { className: "style" });
  ```
- Custom theme colors are defined in `src/utils/colors.ts` and extended in `tailwind.config.js`
- Custom spacing tokens: `screen` (20px), `card` (16px), `field` (12px), `button` (16px)
- Custom border radius: `card` (16px), `control` (12px)
- Font classes: `font-sans`, `font-sansMedium`, `font-sansSemibold`, `font-sansBold`

### Imports

- Path alias: `@/*` maps to `src/*`
- Import order: React/RN → Expo → Third-party → Internal types → Internal modules
- Use relative imports for sibling/same-directory files, `@/` for cross-directory

### Icons

- Use **Ionicons** (`@expo/vector-icons`) for all icons to keep a consistent design across the app

### Formatting

- Follow **Prettier** defaults (no project-level config override): double quotes, semicolons, 2-space indentation, 80-char print width, trailing commas (ES5)
- Run `npm run lint` to check formatting and lint rules

### Accessibility

- Use `accessibilityRole` and `accessibilityLabel` on interactive elements
- Set `hitSlop` on small touch targets

## State Management

- Zustand stores live in `src/store/` with `persist()` middleware and AsyncStorage
- Stores expose a `hasHydrated` flag — check it before rendering data-dependent UI
- Cross-store coordination: deleting a book cascades to removing its insights
- IDs are generated with `expo-crypto` (`randomUUID()`)
- Changing the shape of `Book` or `Insight` takes four things together: the type, a store migration for existing users, a backup format bump (see Key Patterns), and a test that imports an old backup. Add new fields as optional

## Key Patterns

- `forwardRef` + `useImperativeHandle` for triggering form submission from a parent component
- No form library — forms use local state with `useMemo` for validation (`canSave`)
- `Record` types for status/genre style mappings
- The review schedule is pure functions in `src/utils/review.ts` that take the date as input. Due dates are local calendar dates (`YYYY-MM-DD`), never timestamps
- A review never changes an idea's `content`. The reader's own words go in `note`
- Tag normalization utilities in `src/utils/tags.ts`
- Data constraints (max chars) defined in `src/utils/contants.ts`
- Export/Import (backup) lives in `src/utils/backup.ts` using a versioned JSON schema (`BackupData` in `src/types/backup.ts`). Bump `CURRENT_FORMAT_VERSION` and update `validateBackup` when changing the shape.
- Root layout (`app/_layout.tsx`) wraps the app in `KeyboardProvider`, `SafeAreaProvider`, `ActionSheetProvider`, and a custom `ToastProvider` (`@/components/shared/Toast`) — use these instead of installing alternatives

## Releases and Privacy

- Adding or upgrading a native module needs a new store build **and** a higher `version` in `app.json`. `runtimeVersion` follows the app version, so without the bump an OTA update can reach builds that lack the module
- Any change to what data leaves the device must update the privacy policy in the same release, in both `app/privacy-policy.tsx` and `docs/privacy.html`. Use the `check-privacy-policy` skill
- Never send book titles, authors, tags, or insight content to analytics

## Testing

### Workflow

After completing a feature:

- check the changes against the principles and the milestone's "Done when" list in `docs/development-plan.md`
- make sure that formatting and linting is fixed
- write tests for the feature and run the related ones

### Stack

- **Runner:** Jest via `jest-expo` preset
- **Component testing:** `@testing-library/react-native` v14 (`render`, `fireEvent`, `act`, `renderHook` are async — always `await` them)
- **Config:** Jest config in `package.json`, setup file at `jest.setup.ts`
- NativeWind JSX transform is disabled in test env (see `babel.config.js`)
- Tests live in `__tests__/` next to the code they cover; follow the existing ones and use the factories in `src/test-utils/factories.ts`

### E2E (Maestro)

- Flows live in `e2e/flows/*.yaml`; helpers in `e2e/helpers/`; backups to import in `e2e/fixtures/`; project config in `e2e/config.yaml`
- Requires a release build and clears the app's data — see `e2e/TESTING_STRATEGY.md`
- Selectors prefer text and `accessibilityLabel`; add `testID` only when those are insufficient
