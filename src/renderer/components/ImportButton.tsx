import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import type { ParsedEntry, PreviewResult } from '../types'

interface Props {
  onImportComplete: () => void;
}

type State =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'previewing'; preview: PreviewResult }
  | { phase: 'importing' }
  | { phase: 'done'; inserted: number; errors: string[] }

function ImportButton({ onImportComplete }: Props) {
  const [state, setState] = useState<State>({ phase: 'idle' })

  const handlePreview = async () => {
    setState({ phase: 'loading' })
    try {
      const response = await window.api.previewCsv()
      if (response.canceled || !response.preview) {
        setState({ phase: 'idle' })
        return
      }
      setState({ phase: 'previewing', preview: response.preview })
    } catch (err) {
      console.error('Preview failed:', err)
      setState({ phase: 'idle' })
    }
  }

  const handleConfirm = async (entries: ParsedEntry[]) => {
    setState({ phase: 'importing' })
    try {
      const result = await window.api.commitImport(entries)
      setState({ phase: 'done', inserted: result.inserted, errors: result.errors })
      onImportComplete()
    } catch (err) {
      console.error('Import failed:', err)
      setState({ phase: 'idle' })
    }
  }

  const handleCancel = () => {
    setState({ phase: 'idle' })
  }

  if (state.phase === 'idle') {
    return <Button onClick={handlePreview}>Import CSV</Button>
  }

  if (state.phase === 'loading' || state.phase === 'importing') {
    return <Button disabled>{state.phase === 'loading' ? 'Reading CSV...' : 'Importing...'}</Button>
  }

  if (state.phase === 'done') {
    return (
      <div className="space-y-2">
        <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm">
          Imported {state.inserted} entries.
          {state.errors.length > 0 && (
            <div className="mt-1 text-xs text-destructive">
              {state.errors.slice(0, 5).map((e, i) => <div key={i}>{e}</div>)}
            </div>
          )}
        </div>
        <Button variant="secondary" size="sm" onClick={handleCancel}>Dismiss</Button>
      </div>
    )
  }

  // phase === 'previewing'
  const { preview } = state
  const hasNew = preview.newEntries.length > 0

  return (
    <div className="space-y-3">
      <div className="text-sm text-muted-foreground">
        <strong>{preview.newEntries.length}</strong> new {preview.newEntries.length === 1 ? 'entry' : 'entries'}
        {preview.existingCount > 0 && <>, <strong>{preview.existingCount}</strong> already in database</>}
      </div>

      {preview.errors.length > 0 && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-2 text-xs text-destructive">
          {preview.errors.slice(0, 5).map((e, i) => <div key={i}>{e}</div>)}
        </div>
      )}

      {hasNew && (
        <div className="max-h-64 overflow-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="whitespace-nowrap">Start</TableHead>
                <TableHead className="whitespace-nowrap">End</TableHead>
                <TableHead className="whitespace-nowrap">Hours</TableHead>
                <TableHead className="whitespace-nowrap">Client</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {preview.newEntries.map((entry, i) => (
                <TableRow key={i}>
                  <TableCell className="whitespace-nowrap text-xs">{entry.start_time}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{entry.end_time}</TableCell>
                  <TableCell className="text-xs">{entry.duration_float}</TableCell>
                  <TableCell className="text-xs">{entry.client}</TableCell>
                  <TableCell className="text-xs max-w-[200px] truncate">{entry.notes}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {!hasNew && (
        <div className="rounded-md border p-3 text-sm text-muted-foreground">
          No new entries to import.
        </div>
      )}

      <div className="flex gap-2">
        {hasNew && (
          <Button onClick={() => handleConfirm(preview.newEntries)}>
            Import {preview.newEntries.length} {preview.newEntries.length === 1 ? 'Entry' : 'Entries'}
          </Button>
        )}
        <Button variant="secondary" onClick={handleCancel}>Cancel</Button>
      </div>
    </div>
  )
}

export default ImportButton;
