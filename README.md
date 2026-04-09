# Time Tracker

A desktop app for importing, enriching, and reporting on time-tracking data. Import weekly CSV exports from your time-tracking service, fill in billable status, work categories, and billing cycles inline, then run reports.

## Getting Started

### Install

Download the latest release for your platform, or build from source (see [DEVELOPMENT.md](DEVELOPMENT.md)).

### Importing Data

1. Click **Import CSV** in the toolbar.
2. Select one or more `.csv` files. The app auto-detects the format:
   - **Raw CSV** — columns: `Start`, `End`, `Duration`, `Category`, `Notes`. The `Category` column is treated as the client name. Enrichment fields (billable, work type, cycle, etc.) are left empty for you to fill in.
   - **Expanded CSV** — columns: `Start`, `End`, `Duration`, `Duration (float)`, `Billable?`, `In Wave?`, `Category`, `Cycle`, `Client`, `Notes`. All fields are imported directly.
3. A summary shows how many rows were inserted. Duplicates (same start time, end time, and client) are automatically skipped. Re-importing an expanded CSV will merge enriched fields into previously imported raw entries.

### Editing Entries

- Click any cell in the table to edit it inline.
- Text fields accept free input. Billable, In Wave, Work Type, and Cycle use dropdowns populated from existing values.
- Press **Enter** or click away to save. Press **Escape** to cancel.
- Click **+ New Entry** to add a manual entry.
- Click **Del** to remove an entry.

### Filtering

Use the filter bar above the table to narrow entries by:
- Date range (From / To)
- Client
- Work Type (category)
- Billable status

Click **Clear Filters** to reset.

### Reports

Switch to the **Reports** tab in the sidebar. Available reports:

| Report | Description |
|--------|-------------|
| Hours by Client | Total hours per client |
| Weekly Breakdown | Hours per client per week |
| Billable vs Non-Billable | Totals and split by client |
| Hours by Work Type | Software Dev, Meeting, PM, etc. |
| Hours by Cycle | Totals grouped by billing cycle |
| Incomplete Entries | Rows missing billable, category, or cycle |
| Monthly Totals | Billable hours rolled up by month |

All reports support date range filtering and CSV export.

### Data Storage

All data is stored in a local SQLite database at:

- **macOS**: `~/Library/Application Support/hey-time-tracker/time-tracking.db`
- **Windows**: `%APPDATA%/hey-time-tracker/time-tracking.db`
- **Linux**: `~/.config/hey-time-tracker/time-tracking.db`

No data is sent to any server.
