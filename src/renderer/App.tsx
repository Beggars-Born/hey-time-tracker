import { useState } from 'react'
import { Trash2, Clock, BarChart3, ChevronRight, ChevronDown } from 'lucide-react'
import TimeTable from './components/TimeTable'
import ReportView from './components/ReportView'
import ImportButton from './components/ImportButton'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

export const REPORT_TYPES = [
  { id: 'hours-by-client', label: 'Hours by Client' },
  { id: 'weekly-breakdown', label: 'Weekly Breakdown' },
  { id: 'billable-summary', label: 'Billable vs Non-Billable' },
  { id: 'hours-by-category', label: 'Hours by Work Type' },
  { id: 'hours-by-cycle', label: 'Hours by Cycle' },
  { id: 'incomplete-entries', label: 'Incomplete Entries' },
  { id: 'monthly-totals', label: 'Monthly Totals' },
  { id: 'hours-by-tag', label: 'Hours by Tag' },
  { id: 'tag-breakdown', label: 'Tag Breakdown' },
] as const;

export type ReportId = typeof REPORT_TYPES[number]['id'];
type Tab = 'entries' | ReportId;

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('entries');
  const [refreshKey, setRefreshKey] = useState(0);
  const [reportsExpanded, setReportsExpanded] = useState(false);

  const handleImportComplete = () => {
    setRefreshKey((k) => k + 1);
  };

  const handleClearDatabase = async () => {
    await window.api.clearDatabase();
    setRefreshKey((k) => k + 1);
  };

  const isReport = activeTab !== 'entries';

  return (
    <div className="flex h-screen">
      <nav className="w-52 bg-sidebar-background border-r flex flex-col shrink-0">
        <h1 className="text-base font-semibold px-4 py-4 text-sidebar-primary">Time Tracker</h1>
        <Separator />
        <div className="flex flex-col gap-1 p-2 flex-1">
          <Button
            variant={activeTab === 'entries' ? 'secondary' : 'ghost'}
            className="justify-start"
            onClick={() => setActiveTab('entries')}
          >
            <Clock className="mr-2 h-4 w-4" />
            Time Entries
          </Button>
          <Button
            variant={isReport ? 'secondary' : 'ghost'}
            className="justify-start"
            onClick={() => setReportsExpanded(!reportsExpanded)}
          >
            {reportsExpanded ? <ChevronDown className="mr-2 h-4 w-4" /> : <ChevronRight className="mr-2 h-4 w-4" />}
            <BarChart3 className="mr-1 h-4 w-4" />
            Reports
          </Button>
          {reportsExpanded && (
            <div className="flex flex-col gap-0.5 ml-4">
              {REPORT_TYPES.map((r) => (
                <Button
                  key={r.id}
                  variant={activeTab === r.id ? 'secondary' : 'ghost'}
                  size="sm"
                  className="justify-start text-xs h-7"
                  onClick={() => setActiveTab(r.id)}
                >
                  {r.label}
                </Button>
              ))}
            </div>
          )}
        </div>
        <div className="p-2">
          <Separator className="mb-2" />
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10">
                <Trash2 className="mr-2 h-4 w-4" />
                Clear Database
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete all time entries. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleClearDatabase}
                  className="bg-destructive text-white hover:bg-destructive/90"
                >
                  Delete All Entries
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </nav>
      <main className="flex-1 overflow-auto p-5">
        {activeTab === 'entries' && (
          <>
            <div className="flex justify-between items-center mb-4">
              <ImportButton onImportComplete={handleImportComplete} />
            </div>
            <TimeTable key={refreshKey} />
          </>
        )}
        {isReport && <ReportView reportType={activeTab as ReportId} />}
      </main>
    </div>
  );
}

export default App;
