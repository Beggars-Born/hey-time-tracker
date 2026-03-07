import { useEffect, useState, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { X, ChevronDown } from 'lucide-react'

export interface Filters {
  startDate: string;
  endDate: string;
  client: string;
  tags: string[];
}

interface Props {
  filters: Filters;
  onChange: (filters: Filters) => void;
  allTags: string[];
}

function FilterBar({ filters, onChange, allTags }: Props) {
  const [clients, setClients] = useState<string[]>([]);
  const [tagDropdownOpen, setTagDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.api.getDistinctValues('client').then(setClients);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setTagDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const update = (field: keyof Filters, value: string) => {
    onChange({ ...filters, [field]: value });
  };

  const toggleTag = (tag: string) => {
    const next = filters.tags.includes(tag)
      ? filters.tags.filter((t) => t !== tag)
      : [...filters.tags, tag];
    onChange({ ...filters, tags: next });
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
      <div className="flex flex-col gap-1 relative" ref={dropdownRef}>
        <label className="text-xs font-semibold text-muted-foreground">Tags</label>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1"
          onClick={() => setTagDropdownOpen(!tagDropdownOpen)}
        >
          {filters.tags.length > 0 ? `${filters.tags.length} selected` : 'All'}
          <ChevronDown className="h-3 w-3" />
        </Button>
        {tagDropdownOpen && (
          <div className="absolute top-14 left-0 z-50 w-56 max-h-48 overflow-auto rounded-md border bg-popover shadow-md p-1">
            {allTags.length === 0 && (
              <p className="text-xs text-muted-foreground p-2">No tags available</p>
            )}
            {allTags.map((tag) => (
              <label key={tag} className="flex items-center gap-2 px-2 py-1 text-xs hover:bg-accent rounded cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.tags.includes(tag)}
                  onChange={() => toggleTag(tag)}
                  className="rounded"
                />
                {tag}
              </label>
            ))}
          </div>
        )}
      </div>
      {filters.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 items-center">
          {filters.tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1 pr-1">
              {tag}
              <button onClick={() => toggleTag(tag)} className="ml-0.5 rounded-full hover:bg-black/20 p-0.5">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <Button
        variant="secondary"
        size="sm"
        onClick={() => onChange({ startDate: '', endDate: '', client: '', tags: [] })}
      >
        Clear Filters
      </Button>
    </div>
  );
}

export default FilterBar;
