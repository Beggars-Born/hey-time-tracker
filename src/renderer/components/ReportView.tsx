import { useState, useEffect, useMemo } from 'react'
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
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from '@/components/ui/chart'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { BarChart3, Table2 } from 'lucide-react'
import { REPORT_TYPES, type ReportId } from '../App'

interface Props {
  reportType: ReportId;
}

// Reports that support chart view
const CHART_SUPPORTED_REPORTS: ReportId[] = [
  'hours-by-client',
  'billable-summary',
  'hours-by-category',
  'hours-by-tag',
  'monthly-totals',
]

function ReportView({ reportType }: Props) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [viewMode, setViewMode] = useState<'table' | 'chart'>('table');

  useEffect(() => {
    const filters: Record<string, string> = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;
    window.api.getReport(reportType, filters).then(setData);
  }, [reportType, startDate, endDate]);

  // Reset to table view when switching reports
  useEffect(() => {
    setViewMode('table');
  }, [reportType]);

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
  const supportsChart = CHART_SUPPORTED_REPORTS.includes(reportType);

  // Prepare chart data
  const chartData = useMemo(() => {
    if (data.length === 0) return [];
    return data.map(row => {
      const newRow: Record<string, unknown> = {};
      Object.entries(row).forEach(([key, value]) => {
        // Convert numeric strings to numbers
        if (typeof value === 'string' && !isNaN(Number(value)) && value !== '') {
          newRow[key] = Number(value);
        } else {
          newRow[key] = value;
        }
      });
      return newRow;
    });
  }, [data]);

  // Get chart config based on report type
  const chartConfig = useMemo<ChartConfig>(() => {
    const configs: Record<string, ChartConfig> = {
      'hours-by-client': {
        total_hours: {
          label: 'Total Hours',
          color: '#3b82f6',
        },
      },
      'billable-summary': {
        'Billable': {
          label: 'Billable',
          color: '#22c55e',
        },
        'Non-Billable': {
          label: 'Non-Billable',
          color: '#ef4444',
        },
      },
      'hours-by-category': {
        total_hours: {
          label: 'Total Hours',
          color: '#8b5cf6',
        },
      },
      'hours-by-tag': {
        total_hours: {
          label: 'Total Hours',
          color: '#06b6d4',
        },
      },
      'monthly-totals': {
        total_hours: {
          label: 'Total Hours',
          color: '#f59e0b',
        },
      },
    };
    return configs[reportType] || {};
  }, [reportType]);

  // Transform data for stacked bar chart (billable-summary)
  const stackedChartData = useMemo(() => {
    if (reportType !== 'billable-summary' || data.length === 0) return [];
    
    const grouped: Record<string, { client: string; Billable: number; 'Non-Billable': number }> = {};
    
    data.forEach((row) => {
      const client = String(row.client);
      const billable = String(row.billable).toLowerCase();
      const hours = Number(row.total_hours) || 0;
      
      if (!grouped[client]) {
        grouped[client] = { client, Billable: 0, 'Non-Billable': 0 };
      }
      
      if (billable === 'true' || billable === 'yes' || billable === '1') {
        grouped[client].Billable += hours;
      } else {
        grouped[client]['Non-Billable'] += hours;
      }
    });
    
    return Object.values(grouped);
  }, [data, reportType]);

  // Transform data for monthly totals
  const monthlyChartData = useMemo(() => {
    if (reportType !== 'monthly-totals' || data.length === 0) return [];
    
    const grouped: Record<string, { month: string; Billable: number; 'Non-Billable': number }> = {};
    
    data.forEach((row) => {
      const month = String(row.month);
      const billable = String(row.billable).toLowerCase();
      const hours = Number(row.total_hours) || 0;
      
      if (!grouped[month]) {
        grouped[month] = { month, Billable: 0, 'Non-Billable': 0 };
      }
      
      if (billable === 'true' || billable === 'yes' || billable === '1') {
        grouped[month].Billable += hours;
      } else {
        grouped[month]['Non-Billable'] += hours;
      }
    });
    
    return Object.values(grouped).sort((a, b) => a.month.localeCompare(b.month));
  }, [data, reportType]);

  // Colors for charts
  const chartColors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

  // Render chart based on report type
  const renderChart = () => {
    if (data.length === 0) {
      return (
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          No data available for chart
        </div>
      );
    }

    switch (reportType) {
      case 'hours-by-client':
        return (
          <ChartContainer config={chartConfig} className="h-[400px] w-full">
            <BarChart data={chartData} layout="vertical" margin={{ left: 100 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => `${v}h`} />
              <YAxis 
                dataKey="client" 
                type="category" 
                tick={{ fontSize: 12 }}
                width={90}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar 
                dataKey="total_hours" 
                fill="var(--color-total_hours)" 
                radius={[0, 4, 4, 0]}
                name="total_hours"
              />
            </BarChart>
          </ChartContainer>
        );

      case 'billable-summary':
        return (
          <ChartContainer config={chartConfig} className="h-[400px] w-full">
            <BarChart data={stackedChartData} layout="vertical" margin={{ left: 100 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => `${v}h`} />
              <YAxis 
                dataKey="client" 
                type="category" 
                tick={{ fontSize: 12 }}
                width={90}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="Billable" stackId="a" fill="#22c55e" radius={[0, 4, 4, 0]} />
              <Bar dataKey="Non-Billable" stackId="a" fill="#ef4444" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ChartContainer>
        );

      case 'hours-by-category':
        return (
          <ChartContainer config={chartConfig} className="h-[400px] w-full">
            <BarChart data={chartData} layout="vertical" margin={{ left: 120 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => `${v}h`} />
              <YAxis 
                dataKey="category" 
                type="category" 
                tick={{ fontSize: 11 }}
                width={110}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar 
                dataKey="total_hours" 
                fill="var(--color-total_hours)" 
                radius={[0, 4, 4, 0]}
                name="total_hours"
              />
            </BarChart>
          </ChartContainer>
        );

      case 'hours-by-tag':
        return (
          <ChartContainer config={chartConfig} className="h-[400px] w-full">
            <BarChart data={chartData} layout="vertical" margin={{ left: 150 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => `${v}h`} />
              <YAxis 
                dataKey="tag" 
                type="category" 
                tick={{ fontSize: 10 }}
                width={140}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar 
                dataKey="total_hours" 
                fill="var(--color-total_hours)" 
                radius={[0, 4, 4, 0]}
                name="total_hours"
              />
            </BarChart>
          </ChartContainer>
        );

      case 'monthly-totals':
        return (
          <ChartContainer config={chartConfig} className="h-[400px] w-full">
            <LineChart data={monthlyChartData} margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="month" 
                tick={{ fontSize: 11 }}
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis tickFormatter={(v) => `${v}h`} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Line 
                type="monotone" 
                dataKey="Billable" 
                stroke="#22c55e" 
                strokeWidth={2}
                dot={{ r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="Non-Billable" 
                stroke="#ef4444" 
                strokeWidth={2}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ChartContainer>
        );

      default:
        return null;
    }
  };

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
        {supportsChart && (
          <div className="flex gap-1 ml-auto">
            <Button
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('table')}
            >
              <Table2 className="mr-1 h-4 w-4" />
              Table
            </Button>
            <Button
              variant={viewMode === 'chart' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('chart')}
            >
              <BarChart3 className="mr-1 h-4 w-4" />
              Chart
            </Button>
          </div>
        )}
      </div>
      {data.length === 0 ? (
        <p className="text-muted-foreground p-5">No data for this report. Import some time entries first.</p>
      ) : viewMode === 'chart' && supportsChart ? (
        <div className="rounded-lg border bg-card p-4 shadow-sm">
          {renderChart()}
        </div>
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
