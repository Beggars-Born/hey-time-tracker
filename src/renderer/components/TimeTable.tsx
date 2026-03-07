import { useEffect, useState, useMemo, useCallback } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
} from '@tanstack/react-table'
import type { TimeEntry } from '../types'
import EditableCell from './EditableCell'
import FilterBar, { Filters } from './FilterBar'
import TagCell from './TagCell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { X } from 'lucide-react'

const columnHelper = createColumnHelper<TimeEntry>();

const LEGACY_PREFIXES: Record<string, string> = {
  'Billable: ': 'billable',
  'In Wave: ': 'in_wave',
  'Category: ': 'category',
  'Cycle: ': 'cycle',
}

export function getEntryTags(entry: TimeEntry): string[] {
  const tags: string[] = []
  if (entry.billable) tags.push(`Billable: ${entry.billable}`)
  if (entry.in_wave) tags.push(`In Wave: ${entry.in_wave}`)
  if (entry.category) tags.push(`Category: ${entry.category}`)
  if (entry.cycle) tags.push(`Cycle: ${entry.cycle}`)
  try { tags.push(...JSON.parse(entry.tags || '[]')) } catch { /* ignore */ }
  return tags
}

function parseLegacyPrefix(tag: string): { prefix: string; column: string; value: string } | null {
  for (const [prefix, column] of Object.entries(LEGACY_PREFIXES)) {
    if (tag.startsWith(prefix)) {
      return { prefix, column, value: tag.slice(prefix.length) }
    }
  }
  return null
}

function TimeTable() {
  const [data, setData] = useState<TimeEntry[]>([]);
  const [sorting, setSorting] = useState<SortingState>([{ id: 'start_time', desc: true }]);
  const [filters, setFilters] = useState<Filters>({ startDate: '', endDate: '', client: '', tags: [] });
  const [allTags, setAllTags] = useState<string[]>([]);
  const [showNewForm, setShowNewForm] = useState(false);

  const loadData = useCallback(async () => {
    const cleanFilters: Record<string, unknown> = {};
    if (filters.startDate) cleanFilters.startDate = filters.startDate;
    if (filters.endDate) cleanFilters.endDate = filters.endDate;
    if (filters.client) cleanFilters.client = filters.client;
    if (filters.tags.length > 0) cleanFilters.tags = filters.tags;
    const entries = await window.api.getEntries(cleanFilters);
    setData(entries);
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    window.api.getAllTags().then(setAllTags);
  }, [data]);

  const handleUpdate = async (id: number, field: string, value: string) => {
    await window.api.updateEntry(id, field, field === 'duration_float' ? parseFloat(value) || 0 : value);
    loadData();
  };

  const handleDelete = async (id: number) => {
    await window.api.deleteEntry(id);
    loadData();
  };

  const handleSplit = async (id: number, splitTime: string) => {
    try {
      await window.api.splitEntry(id, splitTime);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Split failed');
    }
  };

  const handleTagAdd = async (entry: TimeEntry, tag: string) => {
    const legacy = parseLegacyPrefix(tag)
    if (legacy) {
      await window.api.updateEntry(entry.id, legacy.column, legacy.value)
    } else {
      const existing: string[] = (() => {
        try { return JSON.parse(entry.tags || '[]') } catch { return [] }
      })()
      existing.push(tag)
      await window.api.updateEntry(entry.id, 'tags', JSON.stringify(existing))
    }
    loadData()
  }

  const handleTagRemove = async (entry: TimeEntry, tag: string) => {
    const legacy = parseLegacyPrefix(tag)
    if (legacy) {
      await window.api.updateEntry(entry.id, legacy.column, '')
    } else {
      const existing: string[] = (() => {
        try { return JSON.parse(entry.tags || '[]') } catch { return [] }
      })()
      const updated = existing.filter((t) => t !== tag)
      await window.api.updateEntry(entry.id, 'tags', JSON.stringify(updated))
    }
    loadData()
  }

  const columns = useMemo(() => [
    columnHelper.accessor('start_time', {
      header: 'Start',
      cell: (info) => (
        <EditableCell
          value={info.getValue()}
          onSave={(v) => handleUpdate(info.row.original.id, 'start_time', v)}
        />
      ),
    }),
    columnHelper.accessor('end_time', {
      header: 'End',
      cell: (info) => (
        <EditableCell
          value={info.getValue()}
          onSave={(v) => handleUpdate(info.row.original.id, 'end_time', v)}
        />
      ),
    }),
    columnHelper.accessor('duration_display', {
      header: 'Duration',
      cell: (info) => (
        <EditableCell
          value={info.getValue()}
          onSave={(v) => handleUpdate(info.row.original.id, 'duration_display', v)}
        />
      ),
    }),
    columnHelper.accessor('duration_float', {
      header: 'Hours',
      cell: (info) => (
        <EditableCell
          value={String(info.getValue())}
          onSave={(v) => handleUpdate(info.row.original.id, 'duration_float', v)}
        />
      ),
    }),
    columnHelper.accessor('client', {
      header: 'Client',
      cell: (info) => (
        <EditableCell
          value={info.getValue()}
          onSave={(v) => handleUpdate(info.row.original.id, 'client', v)}
        />
      ),
    }),
    columnHelper.accessor('notes', {
      header: 'Notes',
      cell: (info) => (
        <EditableCell
          value={info.getValue()}
          onSave={(v) => handleUpdate(info.row.original.id, 'notes', v)}
        />
      ),
    }),
    columnHelper.display({
      id: 'tags',
      header: 'Tags',
      cell: (info) => {
        const entry = info.row.original
        const tags = getEntryTags(entry)
        return (
          <TagCell
            tags={tags}
            allTags={allTags}
            onAdd={(tag) => handleTagAdd(entry, tag)}
            onRemove={(tag) => handleTagRemove(entry, tag)}
          />
        )
      },
    }),
    columnHelper.display({
      id: 'actions',
      header: '',
      cell: (info) => {
        const entry = info.row.original
        return (
          <div className="flex gap-1">
            <SplitButton entry={entry} onSplit={handleSplit} />
            <Button
              variant="destructive"
              size="sm"
              onClick={() => handleDelete(entry.id)}
            >
              Del
            </Button>
          </div>
        )
      },
    }),
  ], [allTags]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 50 } },
  });

  return (
    <div>
      <FilterBar filters={filters} onChange={setFilters} allTags={allTags} />
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm text-muted-foreground">{data.length} entries</span>
        <Button variant="secondary" size="sm" onClick={() => setShowNewForm(!showNewForm)}>
          {showNewForm ? 'Cancel' : '+ New Entry'}
        </Button>
      </div>
      {showNewForm && <NewEntryForm onSave={() => { setShowNewForm(false); loadData(); }} allTags={allTags} />}
      <div className="rounded-lg border bg-card shadow-sm">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="cursor-pointer select-none whitespace-nowrap hover:bg-muted"
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    {{ asc: ' ^', desc: ' v' }[header.column.getIsSorted() as string] ?? ''}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-center gap-2 mt-3">
        <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
          Prev
        </Button>
        <span className="text-sm text-muted-foreground">
          Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
        </span>
        <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
          Next
        </Button>
        <select
          value={table.getState().pagination.pageSize}
          onChange={(e) => table.setPageSize(Number(e.target.value))}
          className="flex h-8 rounded-md border border-input bg-transparent px-2 py-1 text-sm"
        >
          {[25, 50, 100, 200].map((size) => (
            <option key={size} value={size}>Show {size}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

function SplitButton({ entry, onSplit }: { entry: TimeEntry; onSplit: (id: number, splitTime: string) => void }) {
  const [open, setOpen] = useState(false)

  const getMidpoint = () => {
    const startMs = new Date(entry.start_time).getTime()
    const endMs = new Date(entry.end_time).getTime()
    const midMs = startMs + (endMs - startMs) / 2
    const mid = new Date(midMs)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${mid.getFullYear()}-${pad(mid.getMonth() + 1)}-${pad(mid.getDate())}T${pad(mid.getHours())}:${pad(mid.getMinutes())}`
  }

  const [splitTime, setSplitTime] = useState(getMidpoint)

  const handleOpen = () => {
    setSplitTime(getMidpoint())
    setOpen(true)
  }

  const handleConfirm = () => {
    onSplit(entry.id, splitTime)
    setOpen(false)
  }

  if (!open) {
    return <Button variant="outline" size="sm" onClick={handleOpen}>Split</Button>
  }

  return (
    <div className="flex items-center gap-1">
      <Input
        type="datetime-local"
        value={splitTime}
        min={entry.start_time.replace(' ', 'T').slice(0, 16)}
        max={entry.end_time.replace(' ', 'T').slice(0, 16)}
        onChange={(e) => setSplitTime(e.target.value)}
        className="h-7 w-auto text-xs"
      />
      <Button size="sm" onClick={handleConfirm}>OK</Button>
      <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>X</Button>
    </div>
  )
}

function NewEntryForm({ onSave, allTags }: { onSave: () => void; allTags: string[] }) {
  const [form, setForm] = useState({
    start_time: '', end_time: '', duration_display: '', duration_float: 0,
    client: '', notes: '',
  });
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [showTagDropdown, setShowTagDropdown] = useState(false);

  const handleSubmit = async () => {
    if (!form.start_time || !form.end_time || !form.client) return;

    const entry: Record<string, unknown> = {
      ...form,
      billable: '',
      in_wave: '',
      category: '',
      cycle: '',
      tags: '[]',
      import_source: 'manual',
    };

    const customTags: string[] = [];
    for (const tag of selectedTags) {
      let matched = false;
      for (const [prefix, column] of Object.entries(LEGACY_PREFIXES)) {
        if (tag.startsWith(prefix)) {
          entry[column] = tag.slice(prefix.length);
          matched = true;
          break;
        }
      }
      if (!matched) {
        customTags.push(tag);
      }
    }
    entry.tags = JSON.stringify(customTags);

    await window.api.createEntry(entry as Partial<import('../types').TimeEntry>);
    onSave();
  };

  const update = (field: string, value: string | number) => {
    setForm((f) => ({ ...f, [field]: value }));
  };

  const addTag = (tag: string) => {
    const trimmed = tag.trim();
    if (trimmed && !selectedTags.includes(trimmed)) {
      setSelectedTags((prev) => [...prev, trimmed]);
    }
    setTagInput('');
    setShowTagDropdown(false);
  };

  const removeTag = (tag: string) => {
    setSelectedTags((prev) => prev.filter((t) => t !== tag));
  };

  const filteredSuggestions = allTags.filter(
    (t) => !selectedTags.includes(t) && t.toLowerCase().includes(tagInput.toLowerCase())
  );

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3 bg-card p-4 rounded-lg border shadow-sm mb-4">
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">Start Time</label>
        <Input type="datetime-local" value={form.start_time} onChange={(e) => update('start_time', e.target.value)} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">End Time</label>
        <Input type="datetime-local" value={form.end_time} onChange={(e) => update('end_time', e.target.value)} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">Duration</label>
        <Input value={form.duration_display} onChange={(e) => update('duration_display', e.target.value)} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">Hours (float)</label>
        <Input type="number" step="0.1" value={form.duration_float} onChange={(e) => update('duration_float', parseFloat(e.target.value) || 0)} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">Client</label>
        <Input value={form.client} onChange={(e) => update('client', e.target.value)} />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">Notes</label>
        <Input value={form.notes} onChange={(e) => update('notes', e.target.value)} />
      </div>
      <div className="flex flex-col gap-1 col-span-2">
        <label className="text-xs font-semibold text-muted-foreground">Tags</label>
        <div className="flex flex-wrap gap-1 mb-1">
          {selectedTags.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1 pr-1">
              {tag}
              <button onClick={() => removeTag(tag)} className="ml-0.5 rounded-full hover:bg-black/20 p-0.5">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
        <div className="relative">
          <Input
            value={tagInput}
            onChange={(e) => { setTagInput(e.target.value); setShowTagDropdown(true); }}
            onFocus={() => setShowTagDropdown(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addTag(tagInput);
              }
            }}
            placeholder="Type to add tags..."
            className="h-8"
          />
          {showTagDropdown && tagInput && filteredSuggestions.length > 0 && (
            <div className="absolute top-9 left-0 z-50 w-full max-h-32 overflow-auto rounded-md border bg-popover shadow-md">
              {filteredSuggestions.map((s) => (
                <button
                  key={s}
                  className="w-full text-left px-2 py-1 text-xs hover:bg-accent"
                  onMouseDown={(e) => { e.preventDefault(); addTag(s); }}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-end">
        <Button onClick={handleSubmit}>Save Entry</Button>
      </div>
    </div>
  );
}

export default TimeTable;
