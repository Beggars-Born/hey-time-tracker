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

export interface PreviewResult {
  newEntries: ParsedEntry[];
  existingCount: number;
  errors: string[];
}

export interface Api {
  getEntries: (filters?: Record<string, unknown>) => Promise<TimeEntry[]>;
  updateEntry: (id: number, field: string, value: string | number) => Promise<{ success: boolean }>;
  deleteEntry: (id: number) => Promise<{ success: boolean }>;
  splitEntry: (id: number, splitTime: string) => Promise<{ first: TimeEntry; second: TimeEntry }>;
  createEntry: (entry: Partial<TimeEntry>) => Promise<TimeEntry>;
  getAllTags: () => Promise<string[]>;
  clearDatabase: () => Promise<{ success: boolean }>;
  getDistinctValues: (field: string) => Promise<string[]>;
  getReport: (reportType: string, filters?: Record<string, string>) => Promise<Record<string, unknown>[]>;
  previewCsv: () => Promise<{ canceled: boolean; preview?: PreviewResult }>;
  commitImport: (entries: ParsedEntry[]) => Promise<{ inserted: number; errors: string[] }>;
  exportCsv: (data: Record<string, unknown>[], filename: string) => Promise<{ canceled: boolean; filePath?: string }>;
}

declare global {
  interface Window {
    api: Api;
  }
}
