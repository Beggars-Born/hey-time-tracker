# Add Testing to Time Tracker Electron App

## Context
The application currently has zero tests and no test infrastructure. The app has well-structured, testable logic — particularly CSV parsing/date handling in `src/main/csv-import.ts` and database operations in `src/main/database.ts`. Adding tests will catch regressions and make future changes safer.

## Approach: Vitest + React Testing Library

**Why Vitest:** Already using Vite as the bundler, so Vitest integrates with zero config friction. Fast, TypeScript-native, and Jest-compatible API.

## Step 0: Save this plan to `docs/testing-plan.md`

Create `docs/` directory and copy this plan there.

## Step 1: Install dependencies

```
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

## Step 2: Create Vitest config

Create `vitest.config.ts` at project root — separate from the Vite configs used by Electron Forge (which are split across main/preload/renderer).

## Step 3: Export pure functions from `csv-import.ts`

The most valuable testable logic lives in `src/main/csv-import.ts` but the pure functions (`parseDate`, `parseDurationToFloat`, `detectFormat`, `parseRow`) are currently private. Export them so tests can call them directly.

**Files to modify:**
- `src/main/csv-import.ts` — add `export` to `parseDate`, `parseDurationToFloat`, `detectFormat`, `parseRow`

## Step 4: Write unit tests for CSV parsing

Create `src/main/__tests__/csv-import.test.ts` covering:

- **`detectFormat`** — identifies 'raw' vs 'expanded' CSV headers
- **`parseDate`** — handles `2026-03-06 11:16` and `02/02/2026 8:43:00 AM` formats, plus passthrough
- **`parseDurationToFloat`** — handles `3.1`, `3h 8m`, `2 hrs 4 min`, `43 min`, and fallback to 0
- **`parseRow`** — skips total/empty rows, maps raw and expanded formats correctly

These are pure functions with no dependencies — highest value, easiest to test.

## Step 5: Write database tests

Create `src/main/__tests__/database.test.ts` covering:

- CRUD operations (`createEntry`, `getAllEntries`, `updateEntry`, `deleteEntry`)
- Filter queries (by date range, client, tags)
- `splitEntry` — transaction correctness, duration ratio math
- `getReportData` — at least one report type
- `getAllTags` and `getDistinctValues`

**Challenge:** `database.ts` calls `app.getPath('userData')` from Electron. We'll mock the `electron` module so `getDb()` creates an in-memory SQLite database (`:memory:`) during tests.

**Files to modify:**
- `src/main/database.ts` — minor refactor: extract DB initialization to accept a custom path, or mock at module level

## Step 6: Add test script to `package.json`

```json
"scripts": {
  "test": "vitest run",
  "test:watch": "vitest"
}
```

## Verification

- Run `npm test` — all tests pass
- Run `npm start` — app still works (no regressions from exporting functions)

## What's NOT included (future phases)

- **React component tests** — would require mocking `window.api` (the preload bridge). Worth doing later for `TimeTable`, `FilterBar`, `ImportButton`.
- **E2E tests** — Playwright has Electron support. Good for full integration testing but heavier to set up.
- **IPC integration tests** — testing the preload ↔ main process bridge end-to-end.

Starting with unit tests for pure logic + database operations gives the best coverage-to-effort ratio.
