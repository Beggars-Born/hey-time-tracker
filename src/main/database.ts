import Database from 'better-sqlite3';
import path from 'node:path';
import { app } from 'electron';

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = path.join(app.getPath('userData'), 'time-tracking.db');
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS time_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      duration_display TEXT,
      duration_float REAL,
      billable TEXT DEFAULT '',
      in_wave TEXT DEFAULT '',
      category TEXT DEFAULT '',
      cycle TEXT DEFAULT '',
      client TEXT NOT NULL,
      notes TEXT DEFAULT '',
      import_source TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_dedup ON time_entries(start_time, end_time, client);
  `);

  try {
    db.exec(`ALTER TABLE time_entries ADD COLUMN tags TEXT DEFAULT '[]'`);
  } catch {
    // Column already exists
  }
}

export interface TimeEntry {
  id: number;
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
  tags: string;
  import_source: string;
  created_at: string;
  updated_at: string;
}

export function getAllEntries(filters?: {
  startDate?: string;
  endDate?: string;
  client?: string;
  tags?: string[];
}): TimeEntry[] {
  let sql = 'SELECT * FROM time_entries WHERE 1=1';
  const params: Record<string, string> = {};

  if (filters?.startDate) {
    sql += ' AND start_time >= @startDate';
    params.startDate = filters.startDate;
  }
  if (filters?.endDate) {
    sql += ' AND start_time <= @endDate';
    params.endDate = filters.endDate;
  }
  if (filters?.client) {
    sql += ' AND client = @client';
    params.client = filters.client;
  }

  if (filters?.tags && filters.tags.length > 0) {
    for (let i = 0; i < filters.tags.length; i++) {
      const tag = filters.tags[i];
      const paramName = `tag${i}`;
      const legacyPrefixes: Record<string, string> = {
        'Billable: ': 'billable',
        'In Wave: ': 'in_wave',
        'Category: ': 'category',
        'Cycle: ': 'cycle',
      };
      let matched = false;
      for (const [prefix, column] of Object.entries(legacyPrefixes)) {
        if (tag.startsWith(prefix)) {
          params[paramName] = tag.slice(prefix.length);
          sql += ` AND ${column} = @${paramName}`;
          matched = true;
          break;
        }
      }
      if (!matched) {
        params[paramName] = tag;
        sql += ` AND EXISTS (SELECT 1 FROM json_each(tags) WHERE value = @${paramName})`;
      }
    }
  }

  sql += ' ORDER BY start_time DESC';
  return getDb().prepare(sql).all(params) as TimeEntry[];
}

export function updateEntry(id: number, field: string, value: string | number): void {
  const allowedFields = [
    'start_time', 'end_time', 'duration_display', 'duration_float',
    'billable', 'in_wave', 'category', 'cycle', 'client', 'notes', 'tags',
  ];
  if (!allowedFields.includes(field)) {
    throw new Error(`Invalid field: ${field}`);
  }
  getDb()
    .prepare(`UPDATE time_entries SET ${field} = @value, updated_at = datetime('now') WHERE id = @id`)
    .run({ id, value });
}

export function deleteEntry(id: number): void {
  getDb().prepare('DELETE FROM time_entries WHERE id = @id').run({ id });
}

export function createEntry(entry: Partial<TimeEntry>): TimeEntry {
  const stmt = getDb().prepare(`
    INSERT INTO time_entries (start_time, end_time, duration_display, duration_float, billable, in_wave, category, cycle, client, notes, tags, import_source)
    VALUES (@start_time, @end_time, @duration_display, @duration_float, @billable, @in_wave, @category, @cycle, @client, @notes, @tags, @import_source)
  `);
  const result = stmt.run({
    start_time: entry.start_time ?? '',
    end_time: entry.end_time ?? '',
    duration_display: entry.duration_display ?? '',
    duration_float: entry.duration_float ?? 0,
    billable: entry.billable ?? '',
    in_wave: entry.in_wave ?? '',
    category: entry.category ?? '',
    cycle: entry.cycle ?? '',
    client: entry.client ?? '',
    notes: entry.notes ?? '',
    tags: entry.tags ?? '[]',
    import_source: entry.import_source ?? 'manual',
  });
  return getDb().prepare('SELECT * FROM time_entries WHERE id = ?').get(result.lastInsertRowid) as TimeEntry;
}

export function getAllTags(): string[] {
  const rows = getDb().prepare(`
    SELECT DISTINCT value FROM (
      SELECT 'Billable: ' || billable as value FROM time_entries WHERE billable != ''
      UNION SELECT 'In Wave: ' || in_wave FROM time_entries WHERE in_wave != ''
      UNION SELECT 'Category: ' || category FROM time_entries WHERE category != ''
      UNION SELECT 'Cycle: ' || cycle FROM time_entries WHERE cycle != ''
      UNION SELECT j.value FROM time_entries, json_each(time_entries.tags) AS j
    ) ORDER BY value
  `).all() as { value: string }[];
  return rows.map((r) => r.value);
}

export function getDistinctValues(field: string): string[] {
  const allowedFields = ['client', 'category', 'cycle', 'billable', 'in_wave'];
  if (!allowedFields.includes(field)) {
    throw new Error(`Invalid field: ${field}`);
  }
  const rows = getDb()
    .prepare(`SELECT DISTINCT ${field} FROM time_entries WHERE ${field} != '' ORDER BY ${field}`)
    .all() as Record<string, string>[];
  return rows.map((r) => r[field]);
}

export function getReportData(reportType: string, filters?: { startDate?: string; endDate?: string }): unknown[] {
  const db = getDb();
  let sql = '';
  const params: Record<string, string> = {};
  let dateFilter = '';

  if (filters?.startDate) {
    dateFilter += ' AND start_time >= @startDate';
    params.startDate = filters.startDate;
  }
  if (filters?.endDate) {
    dateFilter += ' AND start_time <= @endDate';
    params.endDate = filters.endDate;
  }

  switch (reportType) {
    case 'hours-by-client':
      sql = `SELECT client, SUM(duration_float) as total_hours, COUNT(*) as entry_count
             FROM time_entries WHERE 1=1 ${dateFilter}
             GROUP BY client ORDER BY total_hours DESC`;
      break;

    case 'weekly-breakdown':
      sql = `SELECT strftime('%Y-W%W', start_time) as week, client, SUM(duration_float) as total_hours
             FROM time_entries WHERE 1=1 ${dateFilter}
             GROUP BY week, client ORDER BY week DESC, total_hours DESC`;
      break;

    case 'billable-summary':
      sql = `SELECT client, billable, SUM(duration_float) as total_hours
             FROM time_entries WHERE 1=1 ${dateFilter}
             GROUP BY client, billable ORDER BY client, billable`;
      break;

    case 'hours-by-category':
      sql = `SELECT category, SUM(duration_float) as total_hours, COUNT(*) as entry_count
             FROM time_entries WHERE category != '' ${dateFilter}
             GROUP BY category ORDER BY total_hours DESC`;
      break;

    case 'hours-by-cycle':
      sql = `SELECT cycle, client, SUM(duration_float) as total_hours
             FROM time_entries WHERE cycle != '' AND cycle != 'N/A' ${dateFilter}
             GROUP BY cycle, client ORDER BY cycle DESC, total_hours DESC`;
      break;

    case 'incomplete-entries':
      sql = `SELECT * FROM time_entries
             WHERE (billable = '' OR category = '' OR cycle = '') ${dateFilter}
             ORDER BY start_time DESC`;
      break;

    case 'monthly-totals':
      sql = `SELECT strftime('%Y-%m', start_time) as month, billable, SUM(duration_float) as total_hours
             FROM time_entries WHERE 1=1 ${dateFilter}
             GROUP BY month, billable ORDER BY month DESC`;
      break;

    case 'hours-by-tag':
      sql = `SELECT tag, SUM(hours) as total_hours, COUNT(*) as entry_count FROM (
               SELECT 'Billable: ' || billable as tag, duration_float as hours FROM time_entries WHERE billable != '' ${dateFilter}
               UNION ALL SELECT 'In Wave: ' || in_wave, duration_float FROM time_entries WHERE in_wave != '' ${dateFilter}
               UNION ALL SELECT 'Category: ' || category, duration_float FROM time_entries WHERE category != '' ${dateFilter}
               UNION ALL SELECT 'Cycle: ' || cycle, duration_float FROM time_entries WHERE cycle != '' ${dateFilter}
               UNION ALL SELECT j.value, duration_float FROM time_entries, json_each(time_entries.tags) AS j WHERE 1=1 ${dateFilter}
             ) GROUP BY tag ORDER BY total_hours DESC`;
      break;

    case 'tag-breakdown':
      sql = `SELECT tag, client, SUM(hours) as total_hours FROM (
               SELECT 'Billable: ' || billable as tag, client, duration_float as hours FROM time_entries WHERE billable != '' ${dateFilter}
               UNION ALL SELECT 'In Wave: ' || in_wave, client, duration_float FROM time_entries WHERE in_wave != '' ${dateFilter}
               UNION ALL SELECT 'Category: ' || category, client, duration_float FROM time_entries WHERE category != '' ${dateFilter}
               UNION ALL SELECT 'Cycle: ' || cycle, client, duration_float FROM time_entries WHERE cycle != '' ${dateFilter}
               UNION ALL SELECT j.value, client, duration_float FROM time_entries, json_each(time_entries.tags) AS j WHERE 1=1 ${dateFilter}
             ) GROUP BY tag, client ORDER BY tag, total_hours DESC`;
      break;

    default:
      return [];
  }

  return db.prepare(sql).all(params);
}

export function splitEntry(id: number, splitTime: string): { first: TimeEntry; second: TimeEntry } {
  const db = getDb();
  const original = db.prepare('SELECT * FROM time_entries WHERE id = ?').get(id) as TimeEntry | undefined;
  if (!original) throw new Error(`Entry ${id} not found`);

  if (splitTime <= original.start_time || splitTime >= original.end_time) {
    throw new Error(`Split time must be between ${original.start_time} and ${original.end_time}`);
  }

  const totalMs = new Date(original.end_time).getTime() - new Date(original.start_time).getTime();
  const firstMs = new Date(splitTime).getTime() - new Date(original.start_time).getTime();
  const ratio = firstMs / totalMs;
  const firstHours = parseFloat((original.duration_float * ratio).toFixed(4));
  const secondHours = parseFloat((original.duration_float * (1 - ratio)).toFixed(4));

  const insertStmt = db.prepare(`
    INSERT INTO time_entries (start_time, end_time, duration_display, duration_float, billable, in_wave, category, cycle, client, notes, tags, import_source)
    VALUES (@start_time, @end_time, @duration_display, @duration_float, @billable, @in_wave, @category, @cycle, @client, @notes, @tags, @import_source)
  `);

  const base = {
    billable: original.billable,
    in_wave: original.in_wave,
    category: original.category,
    cycle: original.cycle,
    client: original.client,
    notes: original.notes,
    tags: original.tags,
    import_source: original.import_source,
  };

  let first: TimeEntry;
  let second: TimeEntry;

  db.transaction(() => {
    const r1 = insertStmt.run({
      ...base,
      start_time: original.start_time,
      end_time: splitTime,
      duration_display: `${firstHours}`,
      duration_float: firstHours,
    });
    first = db.prepare('SELECT * FROM time_entries WHERE id = ?').get(r1.lastInsertRowid) as TimeEntry;

    const r2 = insertStmt.run({
      ...base,
      start_time: splitTime,
      end_time: original.end_time,
      duration_display: `${secondHours}`,
      duration_float: secondHours,
    });
    second = db.prepare('SELECT * FROM time_entries WHERE id = ?').get(r2.lastInsertRowid) as TimeEntry;

    db.prepare('DELETE FROM time_entries WHERE id = ?').run(id);
  })();

  return { first: first!, second: second! };
}

export function clearDatabase(): void {
  getDb().prepare('DELETE FROM time_entries').run();
}

export function closeDb() {
  if (db) {
    db.close();
  }
}
