import { useState } from 'react'
import { Button } from '@/components/ui/button'

interface ImportResult {
  file: string;
  total: number;
  inserted: number;
  skipped: number;
  merged: number;
  errors: string[];
}

interface Props {
  onImportComplete: () => void;
}

function ImportButton({ onImportComplete }: Props) {
  const [results, setResults] = useState<ImportResult[] | null>(null);
  const [loading, setLoading] = useState(false);

  const handleImport = async () => {
    setLoading(true);
    setResults(null);
    try {
      const response = await window.api.importCsv();
      if (!response.canceled && response.results) {
        setResults(response.results);
        onImportComplete();
      }
    } catch (err) {
      console.error('Import failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Button onClick={handleImport} disabled={loading}>
        {loading ? 'Importing...' : 'Import CSV'}
      </Button>
      {results && (
        <div className="mt-2 space-y-2">
          {results.map((r, i) => {
            const filename = r.file.split('/').pop() || r.file;
            const hasErrors = r.errors.length > 0;
            return (
              <div
                key={i}
                className={`rounded-md border p-3 text-sm ${
                  hasErrors
                    ? 'border-destructive/50 bg-destructive/10'
                    : 'border-green-200 bg-green-50'
                }`}
              >
                <strong>{filename}</strong>: {r.total} rows processed, {r.inserted} inserted
                {r.errors.length > 0 && (
                  <div className="mt-1 text-xs text-destructive">
                    {r.errors.slice(0, 5).map((e, j) => (
                      <div key={j}>{e}</div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ImportButton;
