import { useState, useEffect } from 'react'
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
import { REPORT_TYPES, type ReportId } from '../App'

interface Props {
  reportType: ReportId;
}

function ReportView({ reportType }: Props) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    const filters: Record<string, string> = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    window.api.getReport(reportType, filters).then(setData);
  }, [reportType, startDate, endDate]);

  const handleExport = async () => {
    if (data.length === 0) return;
    const label = REPORT_TYPES.find((r) => r.id === reportType)?.label ?? reportType;
    await window.api.exportCsv(data, `${label}.csv`);
  };

  const headers = data.length > 0 ? Object.keys(data[0]) : [];

  const totals: Record<string, number> = {};
  for (const h of headers) {
    const vals = data.map((r) => r[h]);
    if (vals.every((v) => typeof v === 'number')) {
      totals[h] = vals.reduce((sum: number, v) => sum + (v as number), 0);
    }
  }

  const formatCell = (value: unknown) => {
    if (typeof value === 'number') {
      return Number.isInteger(value) ? String(value) : value.toFixed(2);
    }
    return String(value ?? '');
  };

  const reportLabel = REPORT_TYPES.find((r) => r.id === reportType)?.label ?? reportType;

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4">{reportLabel}</h2>
      <div className="flex gap-3 items-end mb-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-muted-foreground">From</label>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-8 w-36" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-muted-foreground">To</label>
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-8 w-36" />
        </div>
        <Button variant="secondary" size="sm" onClick={handleExport} disabled={data.length === 0}>
          Export CSV
        </Button>
      </div>
      {data.length === 0 ? (
        <p className="text-muted-foreground p-5">No data for this report. Import some time entries first.</p>
      ) : (
        <div className="rounded-lg border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                {headers.map((h) => (
                  <TableHead key={h}>{formatHeader(h)}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row, i) => (
                <TableRow key={i}>
                  {headers.map((h) => (
                    <TableCell key={h}>{formatCell(row[h])}</TableCell>
                  ))}
                </TableRow>
              ))}
              {Object.keys(totals).length > 0 && (
                <TableRow className="font-bold bg-muted/50">
                  {headers.map((h, i) => (
                    <TableCell key={h}>
                      {i === 0 && !totals[h] ? 'Total' : totals[h] !== undefined ? formatCell(totals[h]) : ''}
                    </TableCell>
                  ))}
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function formatHeader(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default ReportView;
