import { ipcMain, dialog, BrowserWindow } from 'electron';
import fs from 'node:fs';
import { getAllEntries, updateEntry, deleteEntry, createEntry, getDistinctValues, getReportData, clearDatabase, getAllTags, splitEntry } from './database';
import { previewCsv, commitImport } from './csv-import';
import type { ParsedEntry } from './csv-import';

export function registerIpcHandlers() {
  ipcMain.handle('get-entries', (_event, filters) => {
    return getAllEntries(filters);
  });

  ipcMain.handle('update-entry', (_event, id: number, field: string, value: string | number) => {
    updateEntry(id, field, value);
    return { success: true };
  });

  ipcMain.handle('delete-entry', (_event, id: number) => {
    deleteEntry(id);
    return { success: true };
  });

  ipcMain.handle('create-entry', (_event, entry) => {
    return createEntry(entry);
  });

  ipcMain.handle('split-entry', (_event, id: number, splitTime: string) => {
    return splitEntry(id, splitTime);
  });

  ipcMain.handle('get-distinct-values', (_event, field: string) => {
    return getDistinctValues(field);
  });

  ipcMain.handle('get-all-tags', () => {
    return getAllTags();
  });

  ipcMain.handle('get-report', (_event, reportType: string, filters) => {
    return getReportData(reportType, filters);
  });

  ipcMain.handle('clear-database', () => {
    clearDatabase();
    return { success: true };
  });

  ipcMain.handle('preview-csv', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showOpenDialog(win!, {
      properties: ['openFile'],
      filters: [{ name: 'CSV Files', extensions: ['csv'] }],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true };
    }

    const csvText = fs.readFileSync(result.filePaths[0], 'utf-8');
    const preview = previewCsv(csvText);
    return { canceled: false, preview };
  });

  ipcMain.handle('commit-import', (_event, entries: ParsedEntry[]) => {
    return commitImport(entries);
  });

  ipcMain.handle('export-csv', async (event, data: Record<string, unknown>[], filename: string) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showSaveDialog(win!, {
      defaultPath: filename,
      filters: [{ name: 'CSV Files', extensions: ['csv'] }],
    });

    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }

    const headers = Object.keys(data[0] || {});
    const csvLines = [
      headers.join(','),
      ...data.map((row) =>
        headers.map((h) => {
          const val = String(row[h] ?? '');
          return val.includes(',') || val.includes('"') || val.includes('\n')
            ? `"${val.replace(/"/g, '""')}"`
            : val;
        }).join(',')
      ),
    ];
    fs.writeFileSync(result.filePath, csvLines.join('\n'), 'utf-8');
    return { canceled: false, filePath: result.filePath };
  });
}
