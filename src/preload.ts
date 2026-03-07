import { contextBridge, ipcRenderer } from 'electron';

const api = {
  getEntries: (filters?: Record<string, string>) => ipcRenderer.invoke('get-entries', filters),
  updateEntry: (id: number, field: string, value: string | number) => ipcRenderer.invoke('update-entry', id, field, value),
  deleteEntry: (id: number) => ipcRenderer.invoke('delete-entry', id),
  splitEntry: (id: number, splitTime: string) => ipcRenderer.invoke('split-entry', id, splitTime),
  createEntry: (entry: Record<string, unknown>) => ipcRenderer.invoke('create-entry', entry),
  getDistinctValues: (field: string) => ipcRenderer.invoke('get-distinct-values', field),
  getAllTags: () => ipcRenderer.invoke('get-all-tags'),
  getReport: (reportType: string, filters?: Record<string, string>) => ipcRenderer.invoke('get-report', reportType, filters),
  clearDatabase: () => ipcRenderer.invoke('clear-database'),
  previewCsv: () => ipcRenderer.invoke('preview-csv'),
  commitImport: (entries: Record<string, unknown>[]) => ipcRenderer.invoke('commit-import', entries),
  exportCsv: (data: Record<string, unknown>[], filename: string) => ipcRenderer.invoke('export-csv', data, filename),
};

contextBridge.exposeInMainWorld('api', api);

export type ApiType = typeof api;
