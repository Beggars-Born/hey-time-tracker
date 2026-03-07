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

const columnHelper = createColumnHelper<TimeEntry>();

const BILLABLE_OPTIONS = ['Yes', 'No'];
const IN_WAVE_OPTIONS = ['Yes', 'N/A'];

function TimeTable() {
  const [data, setData] = useState<TimeEntry[]>([]);
  const [sorting, setSorting] = useState<SortingState>([{ id: 'start_time', desc: true }]);
  const [filters, setFilters] = useState<Filters>({ startDate: '', endDate: '', client: '', category: '', billable: '' });
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [cycleOptions, setCycleOptions] = useState<string[]>([]);
  const [showNewForm, setShowNewForm] = useState(false);

  const loadData = useCallback(async () => {
    const cleanFilters: Record<string, string> = {};
    for (const [k, v] of Object.entries(filters)) {
      if (v) cleanFilters[k] = v;
    }
    const entries = await window.api.getEntries(cleanFilters);
    setData(entries);
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    window.api.getDistinctValues('category').then(setCategoryOptions);
    window.api.getDistinctValues('cycle').then(setCycleOptions);
  }, [data]);

  const handleUpdate = async (id: number, field: string, value: string) => {
    await window.api.updateEntry(id, field, field === 'duration_float' ? parseFloat(value) || 0 : value);
    loadData();
  };

  const handleDelete = async (id: number) => {
    await window.api.deleteEntry(id);
    loadData();
  };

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
    columnHelper.accessor('billable', {
      header: 'Billable',
      cell: (info) => (
        <EditableCell
          value={info.getValue()}
          onSave={(v) => handleUpdate(info.row.original.id, 'billable', v)}
          type="select"
          options={BILLABLE_OPTIONS}
        />
      ),
    }),
    columnHelper.accessor('in_wave', {
      header: 'In Wave',
      cell: (info) => (
        <EditableCell
          value={info.getValue()}
          onSave={(v) => handleUpdate(info.row.original.id, 'in_wave', v)}
          type="select"
          options={IN_WAVE_OPTIONS}
        />
      ),
    }),
    columnHelper.accessor('category', {
      header: 'Work Type',
      cell: (info) => (
        <EditableCell
          value={info.getValue()}
          onSave={(v) => handleUpdate(info.row.original.id, 'category', v)}
          type="select"
          options={categoryOptions}
        />
      ),
    }),
    columnHelper.accessor('cycle', {
      header: 'Cycle',
      cell: (info) => (
        <EditableCell
          value={info.getValue()}
          onSave={(v) => handleUpdate(info.row.original.id, 'cycle', v)}
          type="select"
          options={cycleOptions}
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
      id: 'actions',
      header: '',
      cell: (info) => (
        <Button
          variant="destructive"
          size="sm"
          onClick={() => handleDelete(info.row.original.id)}
        >
          Del
        </Button>
      ),
    }),
  ], [categoryOptions, cycleOptions]);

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
      <FilterBar filters={filters} onChange={setFilters} />
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm text-muted-foreground">{data.length} entries</span>
        <Button variant="secondary" size="sm" onClick={() => setShowNewForm(!showNewForm)}>
          {showNewForm ? 'Cancel' : '+ New Entry'}
        </Button>
      </div>
      {showNewForm && <NewEntryForm onSave={() => { setShowNewForm(false); loadData(); }} categoryOptions={categoryOptions} cycleOptions={cycleOptions} />}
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

function NewEntryForm({ onSave, categoryOptions, cycleOptions }: { onSave: () => void; categoryOptions: string[]; cycleOptions: string[] }) {
  const [form, setForm] = useState({
    start_time: '', end_time: '', duration_display: '', duration_float: 0,
    client: '', billable: '', in_wave: '', category: '', cycle: '', notes: '',
  });

  const handleSubmit = async () => {
    if (!form.start_time || !form.end_time || !form.client) return;
    await window.api.createEntry({ ...form, import_source: 'manual' });
    onSave();
  };

  const update = (field: string, value: string | number) => {
    setForm((f) => ({ ...f, [field]: value }));
  };

  const selectClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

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
        <label className="text-xs font-semibold text-muted-foreground">Billable</label>
        <select value={form.billable} onChange={(e) => update('billable', e.target.value)} className={selectClass}>
          <option value="">-</option>
          <option value="Yes">Yes</option>
          <option value="No">No</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">In Wave</label>
        <select value={form.in_wave} onChange={(e) => update('in_wave', e.target.value)} className={selectClass}>
          <option value="">-</option>
          <option value="Yes">Yes</option>
          <option value="N/A">N/A</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">Work Type</label>
        <select value={form.category} onChange={(e) => update('category', e.target.value)} className={selectClass}>
          <option value="">-</option>
          {categoryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">Cycle</label>
        <select value={form.cycle} onChange={(e) => update('cycle', e.target.value)} className={selectClass}>
          <option value="">-</option>
          {cycleOptions.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">Notes</label>
        <Input value={form.notes} onChange={(e) => update('notes', e.target.value)} />
      </div>
      <div className="flex items-end">
        <Button onClick={handleSubmit}>Save Entry</Button>
      </div>
    </div>
  );
}

export default TimeTable;
