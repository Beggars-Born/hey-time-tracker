# Development Guide

## Prerequisites

- Node.js 18+
- npm 9+

## Setup

```bash
npm install
npm start
```

The app launches with hot-reload for the renderer process. Changes to main process files require restarting (`rs` + Enter in the terminal, or restart `npm start`).

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Electron 40 |
| Bundler | Vite via `@electron-forge/plugin-vite` |
| Frontend | React 19, TypeScript |
| Data table | TanStack Table v8 |
| Database | better-sqlite3 (local SQLite file) |
| CSV parsing | Papa Parse |

## Project Structure

```
src/
  main/
    index.ts           Main process entry. Window creation, app lifecycle.
    database.ts        SQLite schema, migrations, query functions.
    ipc-handlers.ts    ipcMain.handle registrations for all renderer calls.
    csv-import.ts      CSV parsing, format detection, normalization, dedup insert.
  preload.ts           contextBridge API exposed as window.api.
  renderer/
    index.html         HTML shell for the renderer.
    index.tsx          React entry point.
    App.tsx            Root layout with sidebar navigation.
    types.ts           Shared TypeScript interfaces (TimeEntry, Api).
    styles.css         All styles.
    components/
      TimeTable.tsx    Editable data table with sorting, filtering, pagination.
      EditableCell.tsx Click-to-edit cell (text input or dropdown).
      FilterBar.tsx    Date range, client, category, billable filters.
      ImportButton.tsx CSV import with file dialog and result summary.
      ReportView.tsx   Report type selector, aggregated tables, CSV export.
```

## Architecture

### IPC Pattern

All renderer-to-main communication goes through `contextBridge`:

1. `src/preload.ts` exposes methods on `window.api` via `ipcRenderer.invoke`.
2. `src/main/ipc-handlers.ts` registers corresponding `ipcMain.handle` listeners.
3. The renderer calls `window.api.methodName(args)` and gets back a promise.

### Database

- Single SQLite file stored in `app.getPath('userData')`.
- WAL journal mode for concurrent read performance.
- Schema auto-created on first launch.
- Deduplication index on `(start_time, end_time, client)`.

### CSV Import

- Format auto-detected from headers (presence of `Billable?` or `Client` = expanded format).
- Raw CSV maps the `Category` column to the `client` field.
- Uses `INSERT ... ON CONFLICT DO UPDATE` to merge enriched fields from expanded CSVs into existing raw entries.
- Handles two date formats: `2026-03-06 11:16` and `02/02/2026 8:43:00 AM`.
- Handles duration formats: `43 min`, `2 hrs 4 min`, `3h 8m`, and plain floats.

## Resetting the Database

The SQLite database is stored at:

```
~/Library/Application Support/my-electron-app/time-tracking.db
```

To delete and let the app recreate it from scratch:

```bash
# Quit the app first, then:
rm ~/Library/Application\ Support/my-electron-app/time-tracking.db
```

The schema is auto-created on next launch.

## Build & Package

```bash
npm run package    # Create unpacked app in out/
npm run make       # Create distributable installers
```

## Legacy Files

The following files in `src/` are from the original Electron Forge scaffold and are no longer used:

- `src/index.js`
- `src/index.html`
- `src/index.css`
- `src/preload.js`

These can be safely deleted.
