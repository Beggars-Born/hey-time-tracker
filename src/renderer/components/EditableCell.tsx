import { useState, useRef, useEffect } from 'react'
import { Input } from '@/components/ui/input'

interface Props {
  value: string;
  onSave: (value: string) => void;
  type?: 'text' | 'select';
  options?: string[];
}

function EditableCell({ value, onSave, type = 'text', options }: Props) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLSelectElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      if (inputRef.current instanceof HTMLInputElement) {
        inputRef.current.select();
      }
    }
  }, [editing]);

  const handleSave = () => {
    setEditing(false);
    if (editValue !== value) {
      onSave(editValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    }
    if (e.key === 'Escape') {
      setEditValue(value);
      setEditing(false);
    }
  };

  if (!editing) {
    return (
      <div
        className="cursor-pointer min-h-[20px] px-1 py-0.5 rounded hover:bg-accent"
        onClick={() => { setEditValue(value); setEditing(true); }}
      >
        {value || <span className="text-muted-foreground">-</span>}
      </div>
    );
  }

  if (type === 'select' && options) {
    return (
      <select
        ref={inputRef as React.RefObject<HTMLSelectElement>}
        value={editValue}
        onChange={(e) => { setEditValue(e.target.value); }}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        className="flex h-8 w-full rounded-md border border-input bg-transparent px-2 py-1 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <option value="">-</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    );
  }

  return (
    <Input
      ref={inputRef as React.RefObject<HTMLInputElement>}
      value={editValue}
      onChange={(e) => setEditValue(e.target.value)}
      onBlur={handleSave}
      onKeyDown={handleKeyDown}
      className="h-8"
    />
  );
}

export default EditableCell;
