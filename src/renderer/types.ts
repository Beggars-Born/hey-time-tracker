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

export interface Api {
  getEntries: (filters?: Record<string, unknown>) => Promise<TimeEntry[]>;
  updateEntry: (id: number, field: string, value: string | number) => Promise<{ success: boolean }>;
  deleteEntry: (id: number) => Promise<{ success: boolean }>;
  createEntry: (entry: Partial<TimeEntry>) => Promise<TimeEntry>;
  getAllTags: () => Promise<string[]>;
  clearDatabase: () => Promise<{ success: boolean }>;
  getDistinctValues: (field: string) => Promise<string[]>;
  getReport: (reportType: string, filters?: Record<string, string>) => Promise<Record<string, unknown>[]>;
  importCsv: () => Promise<{ canceled: boolean; results?: Array<{ file: string; total: number; inserted: number; skipped: number; merged: number; errors: string[] }> }>;
  exportCsv: (data: Record<string, unknown>[], filename: string) => Promise<{ canceled: boolean; filePath?: string }>;
}

declare global {
  interface Window {
    api: Api;
  }
}
