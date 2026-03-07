import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export interface Filters {
  startDate: string;
  endDate: string;
  client: string;
  category: string;
  billable: string;
}

interface Props {
  filters: Filters;
  onChange: (filters: Filters) => void;
}

function FilterBar({ filters, onChange }: Props) {
  const [clients, setClients] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    window.api.getDistinctValues('client').then(setClients);
    window.api.getDistinctValues('category').then(setCategories);
  }, []);

  const update = (field: keyof Filters, value: string) => {
    onChange({ ...filters, [field]: value });
  };

  return (
    <div className="flex gap-3 items-end mb-4 flex-wrap">
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">From</label>
        <Input
          type="date"
          value={filters.startDate}
          onChange={(e) => update('startDate', e.target.value)}
          className="h-8 w-36"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">To</label>
        <Input
          type="date"
          value={filters.endDate}
          onChange={(e) => update('endDate', e.target.value)}
          className="h-8 w-36"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">Client</label>
        <select
          value={filters.client}
          onChange={(e) => update('client', e.target.value)}
          className="flex h-8 rounded-md border border-input bg-transparent px-2 py-1 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <option value="">All</option>
          {clients.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">Category</label>
        <select
          value={filters.category}
          onChange={(e) => update('category', e.target.value)}
          className="flex h-8 rounded-md border border-input bg-transparent px-2 py-1 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <option value="">All</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-muted-foreground">Billable</label>
        <select
          value={filters.billable}
          onChange={(e) => update('billable', e.target.value)}
          className="flex h-8 rounded-md border border-input bg-transparent px-2 py-1 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <option value="">All</option>
          <option value="Yes">Yes</option>
          <option value="No">No</option>
        </select>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => onChange({ startDate: '', endDate: '', client: '', category: '', billable: '' })}
      >
        Clear Filters
      </Button>
    </div>
  );
}

export default FilterBar;
