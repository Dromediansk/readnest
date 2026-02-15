# CLAUDE.md

## Project Overview

Readnest is a React Native + Expo book tracking app with a local-first architecture. All data is stored on-device using Zustand + AsyncStorage — there is no backend API. TypeScript strict mode is enabled.

## Tech Stack

- **Framework:** Expo ~54, React 19, React Native 0.81
- **Routing:** Expo Router (file-based routing in `app/`)
- **Styling:** NativeWind + Tailwind CSS
- **State:** Zustand with AsyncStorage persistence
- **Icons:** Ionicons via `@expo/vector-icons`
- **Fonts:** Montserrat (Regular, Medium, SemiBold, Bold)
- **Dates:** dayjs

## Commands

- `npm start` — start Expo dev server
- `npm run android` — run on Android
- `npm run ios` — run on iOS
- `npm run lint` — run ESLint + Prettier
- `npm test` — run all tests
- `npm run test:watch` — run tests in watch mode
- `npm run test:coverage` — run tests with coverage report
- `npm run prebuild` — clean Expo prebuild

## Project Structure

```
app/                  # Expo Router screens and layouts
src/
  components/         # Feature components (BookCard, InsightForm, etc.)
    shared/           # Generic reusable components (Toast, IconButton, DateField, etc.)
  store/              # Zustand stores (booksStore.ts, insightsStore.ts)
  types/              # TypeScript type definitions (book.ts, insight.ts)
  utils/              # Helpers, colors, constants, tags, navigation config
mocks/                # Mock data for development
assets/               # App icons and splash screen images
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

## Key Patterns

- `forwardRef` + `useImperativeHandle` for triggering form submission from a parent component
- No form library — forms use local state with `useMemo` for validation (`canSave`)
- `Record` types for status/genre style mappings
- Tag normalization utilities in `src/utils/tags.ts`
- Data constraints (max chars) defined in `src/utils/contants.ts`

## Testing

### Workflow

- When files are changed:
  - make sure that formatting and linting is fixed
  - run the related tests to verify nothing is broken
- When a new feature is implemented, consider writing tests for it

### Stack

- **Runner:** Jest via `jest-expo` preset
- **Component testing:** `@testing-library/react-native`
- **Config:** Jest config in `package.json`, setup file at `jest.setup.ts`
- NativeWind JSX transform is disabled in test env (see `babel.config.js`)

### Test structure

Tests are co-located with source files in `__tests__/` directories:

```
src/
  utils/__tests__/         # Pure function tests (helpers, tags)
  store/__tests__/         # Zustand store tests (booksStore, insightsStore)
  components/__tests__/    # Component tests (StatusBadge, BookCard, BookForm, etc.)
  test-utils/factories.ts  # makeBook(), makeInsight() test factories
```

### Writing tests

- Store tests use `store.getState()` / `store.setState()` directly — no React rendering needed
- Reset stores in `beforeEach` with `store.setState({ ..., hasHydrated: true })`
- Use `jest.useFakeTimers()` + `jest.setSystemTime()` for deterministic dates
- Mock sub-components (DateField, FormGenresSection) when testing complex forms
- Use `userEvent.setup()` over `fireEvent` for press events that call `stopPropagation`
