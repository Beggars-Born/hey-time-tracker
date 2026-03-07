import { useState, useRef, useEffect } from 'react'
import { Badge } from '@/components/ui/badge'
import { X, Plus } from 'lucide-react'

interface TagCellProps {
  tags: string[]
  allTags: string[]
  onAdd: (tag: string) => void
  onRemove: (tag: string) => void
}

function getTagVariant(tag: string) {
  if (tag.startsWith('Billable: ')) return 'default' as const
  if (tag.startsWith('In Wave: ')) return 'secondary' as const
  if (tag.startsWith('Category: ')) return 'outline' as const
  if (tag.startsWith('Cycle: ')) return 'secondary' as const
  return 'default' as const
}

function TagCell({ tags, allTags, onAdd, onRemove }: TagCellProps) {
  const [adding, setAdding] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (adding && inputRef.current) {
      inputRef.current.focus()
    }
  }, [adding])

  const handleAdd = () => {
    const trimmed = inputValue.trim()
    if (trimmed && !tags.includes(trimmed)) {
      onAdd(trimmed)
    }
    setInputValue('')
    setAdding(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAdd()
    }
    if (e.key === 'Escape') {
      setInputValue('')
      setAdding(false)
    }
  }

  const filteredSuggestions = allTags.filter(
    (t) => !tags.includes(t) && t.toLowerCase().includes(inputValue.toLowerCase())
  )

  return (
    <div className="flex flex-wrap gap-1 items-center min-w-[120px]">
      {tags.map((tag) => (
        <Badge key={tag} variant={getTagVariant(tag)} className="gap-1 pr-1">
          <span className="max-w-[120px] truncate">{tag}</span>
          <button
            onClick={() => onRemove(tag)}
            className="ml-0.5 rounded-full hover:bg-black/20 p-0.5"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
      {adding ? (
        <div className="relative">
          <input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              setTimeout(() => {
                if (inputValue.trim()) {
                  handleAdd()
                } else {
                  setAdding(false)
                }
              }, 150)
            }}
            className="h-6 w-32 rounded border border-input bg-transparent px-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="Add tag..."
            list="tag-suggestions"
          />
          {inputValue && filteredSuggestions.length > 0 && (
            <div className="absolute top-7 left-0 z-50 w-48 max-h-32 overflow-auto rounded-md border bg-popover shadow-md">
              {filteredSuggestions.map((s) => (
                <button
                  key={s}
                  className="w-full text-left px-2 py-1 text-xs hover:bg-accent"
                  onMouseDown={(e) => {
                    e.preventDefault()
                    onAdd(s)
                    setInputValue('')
                    setAdding(false)
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="h-5 w-5 rounded-full border border-dashed border-muted-foreground/50 flex items-center justify-center hover:bg-accent"
        >
          <Plus className="h-3 w-3 text-muted-foreground" />
        </button>
      )}
    </div>
  )
}

export default TagCell
