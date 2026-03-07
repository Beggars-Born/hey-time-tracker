import Papa from 'papaparse';
import { getDb } from './database';

interface RawCsvRow {
  Start: string;
  End: string;
  Duration: string;
  Category: string;
  Notes: string;
}

interface ExpandedCsvRow {
  Start: string;
  End: string;
  Duration: string;
  'Duration (float)': string;
  'Billable?': string;
  'In Wave?': string;
  Category: string;
  Cycle: string;
  Client: string;
  Notes: string;
}

type CsvFormat = 'raw' | 'expanded';

function detectFormat(headers: string[]): CsvFormat {
  const normalized = headers.map((h) => h.trim().toLowerCase());
  if (normalized.includes('billable?') || normalized.includes('client')) {
    return 'expanded';
  }
  return 'raw';
}

function parseDate(dateStr: string): string {
  const trimmed = dateStr.trim();

  // Format: "2026-03-06 11:16" (raw CSV)
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(trimmed)) {
    return trimmed.replace(' ', 'T') + ':00';
  }

  // Format: "02/02/2026 8:43:00 AM" (expanded CSV)
  const match = trimmed.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})\s+(AM|PM)$/i
  );
  if (match) {
    const [, month, day, year, hourStr, min, sec, ampm] = match;
    let hour = parseInt(hourStr, 10);
    if (ampm.toUpperCase() === 'PM' && hour !== 12) hour += 12;
    if (ampm.toUpperCase() === 'AM' && hour === 12) hour = 0;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${String(hour).padStart(2, '0')}:${min}:${sec}`;
  }

  return trimmed;
}

function parseDurationToFloat(durationStr: string): number {
  const trimmed = durationStr.trim();

  // "3.1" — already a float
  const asNum = parseFloat(trimmed);
  if (!isNaN(asNum) && /^\d+(\.\d+)?$/.test(trimmed)) {
    return asNum;
  }

  // "3h 8m" or "0h 43m"
  const hm = trimmed.match(/(\d+)h\s*(\d+)m/);
  if (hm) {
    return parseFloat((parseInt(hm[1], 10) + parseInt(hm[2], 10) / 60).toFixed(2));
  }

  // "2 hrs 4 min" or "1 hr 15 min"
  const hrsMin = trimmed.match(/(\d+)\s*hrs?\s*(\d+)\s*min/);
  if (hrsMin) {
    return parseFloat((parseInt(hrsMin[1], 10) + parseInt(hrsMin[2], 10) / 60).toFixed(2));
  }

  // "43 min" or "37 min"
  const minOnly = trimmed.match(/(\d+)\s*min/);
  if (minOnly) {
    return parseFloat((parseInt(minOnly[1], 10) / 60).toFixed(2));
  }

  return 0;
}

export interface ParsedEntry {
  start_time: string;
  end_time: string;
  duration_display: string;
  duration_float: number;
  billable: string;
  in_wave: string;
  category: string;
  cycle: string;
  client: string;
  notes: string;
  import_source: string;
}

function parseRow(row: Record<string, string>, format: CsvFormat): ParsedEntry | null {
  // Skip total rows
  const firstVal = Object.values(row)[0] ?? '';
  if (firstVal.toLowerCase().includes('total')) return null;
  // Skip rows with empty start
  if (!row['Start'] || row['Start'].trim() === '') return null;

  if (format === 'expanded') {
    const r = row as unknown as ExpandedCsvRow;
    return {
      start_time: parseDate(r['Start']),
      end_time: parseDate(r['End']),
      duration_display: r['Duration'],
      duration_float: r['Duration (float)'] ? parseFloat(r['Duration (float)']) : parseDurationToFloat(r['Duration']),
      billable: r['Billable?'] ?? '',
      in_wave: r['In Wave?'] ?? '',
      category: r['Category'] ?? '',
      cycle: r['Cycle'] ?? '',
      client: r['Client'] ?? '',
      notes: r['Notes'] ?? '',
      import_source: 'expanded_csv',
    };
  }

  const r = row as unknown as RawCsvRow;
  return {
    start_time: parseDate(r['Start']),
    end_time: parseDate(r['End']),
    duration_display: r['Duration'],
    duration_float: parseDurationToFloat(r['Duration']),
    billable: '',
    in_wave: '',
    category: '',
    cycle: '',
    client: r['Category'] ?? '',  // Raw CSV: "Category" column maps to client
    notes: r['Notes'] ?? '',
    import_source: 'raw_csv',
  };
}

function isAlreadyImported(entry: ParsedEntry): boolean {
  const db = getDb();

  // Check 1: Exact match
  const exact = db.prepare(
    'SELECT 1 FROM time_entries WHERE start_time = @start_time AND end_time = @end_time AND client = @client LIMIT 1'
  ).get({ start_time: entry.start_time, end_time: entry.end_time, client: entry.client });
  if (exact) return true;

  // Check 2: Covered by splits — entries for the same client within the CSV row's time range
  // whose combined span covers the full range
  const coverage = db.prepare(`
    SELECT MIN(start_time) as earliest, MAX(end_time) as latest
    FROM time_entries
    WHERE client = @client AND start_time >= @csv_start AND end_time <= @csv_end
  `).get({ client: entry.client, csv_start: entry.start_time, csv_end: entry.end_time }) as { earliest: string | null; latest: string | null } | undefined;

  if (coverage && coverage.earliest === entry.start_time && coverage.latest === entry.end_time) {
    return true;
  }

  return false;
}

export interface PreviewResult {
  newEntries: ParsedEntry[];
  existingCount: number;
  errors: string[];
}

export function previewCsv(csvText: string): PreviewResult {
  const errors: string[] = [];

  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h: string) => h.trim(),
  });

  if (parsed.errors.length > 0) {
    errors.push(...parsed.errors.map((e) => `Row ${e.row}: ${e.message}`));
  }

  const headers = parsed.meta.fields ?? [];
  const format = detectFormat(headers);

  const newEntries: ParsedEntry[] = [];
  let existingCount = 0;

  for (const row of parsed.data) {
    try {
      const entry = parseRow(row, format);
      if (!entry) continue;

      if (isAlreadyImported(entry)) {
        existingCount++;
      } else {
        newEntries.push(entry);
      }
    } catch (err) {
      errors.push(`Row: ${JSON.stringify(row).slice(0, 100)} - ${err}`);
    }
  }

  return { newEntries, existingCount, errors };
}

export function commitImport(entries: ParsedEntry[]): { inserted: number; errors: string[] } {
  const db = getDb();
  const errors: string[] = [];
  let inserted = 0;

  const insertStmt = db.prepare(`
    INSERT INTO time_entries (start_time, end_time, duration_display, duration_float, billable, in_wave, category, cycle, client, notes, import_source)
    VALUES (@start_time, @end_time, @duration_display, @duration_float, @billable, @in_wave, @category, @cycle, @client, @notes, @import_source)
    ON CONFLICT(start_time, end_time, client) DO UPDATE SET
      billable = CASE WHEN excluded.billable != '' THEN excluded.billable ELSE time_entries.billable END,
      in_wave = CASE WHEN excluded.in_wave != '' THEN excluded.in_wave ELSE time_entries.in_wave END,
      category = CASE WHEN excluded.category != '' THEN excluded.category ELSE time_entries.category END,
      cycle = CASE WHEN excluded.cycle != '' THEN excluded.cycle ELSE time_entries.cycle END,
      duration_float = CASE WHEN excluded.duration_float > 0 THEN excluded.duration_float ELSE time_entries.duration_float END,
      notes = CASE WHEN excluded.notes != '' THEN excluded.notes ELSE time_entries.notes END,
      import_source = CASE WHEN time_entries.import_source = 'raw_csv' AND excluded.import_source = 'expanded_csv' THEN 'expanded_csv' ELSE time_entries.import_source END,
      updated_at = datetime('now')
  `);

  db.transaction(() => {
    for (const entry of entries) {
      try {
        insertStmt.run(entry);
        inserted++;
      } catch (err) {
        errors.push(`${entry.start_time} ${entry.client}: ${err}`);
      }
    }
  })();

  return { inserted, errors };
}
