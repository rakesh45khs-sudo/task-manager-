import { CheckCircle2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CrudBlueprintView } from './components/CrudBlueprintView';
import { CrudMatrixStrip } from './components/CrudMatrixStrip';
import { RecordDrawer } from './components/RecordDrawer';
import { RecordsTable, type SortField, type SortOrder } from './components/RecordsTable';
import { Sidebar, type WorkspaceView } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { COLLECTION_SCHEMAS } from './data/collections';
import type {
  CollectionKey,
  CreateRecordInput,
  CrudOperationLog,
  CrudRecord,
  CrudVerb,
  UpdateRecordInput,
} from './types/crud';

interface ToastMessage {
  id: string;
  text: string;
}

export default function App() {
  const [activeCollection, setActiveCollection] = useState<CollectionKey>('features');
  const [activeView, setActiveView] = useState<WorkspaceView>('records');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [records, setRecords] = useState<CrudRecord[]>([]);
  const [counts, setCounts] = useState<Record<CollectionKey, number>>({
    features: 0,
    customers: 0,
    inventory: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortField, setSortField] = useState<SortField>('updatedAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [editingRecord, setEditingRecord] = useState<CrudRecord | null>(null);

  const [logs, setLogs] = useState<CrudOperationLog[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const schema = COLLECTION_SCHEMAS[activeCollection];

  const showToast = useCallback((text: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: String(Date.now()), text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const appendLog = useCallback((entry: Omit<CrudOperationLog, 'id' | 'timestamp'>) => {
    setLogs((prev) => [
      {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
      },
      ...prev.slice(0, 39),
    ]);
  }, []);

  const fetchRecords = useCallback(
    async (recordLog = false) => {
      setIsLoading(true);
      setError(null);
      const params = new URLSearchParams({
        collection: activeCollection,
        sort: sortField,
        order: sortOrder,
      });
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (statusFilter !== 'All') params.set('status', statusFilter);

      const endpoint = `/api/records?${params.toString()}`;
      const started = performance.now();
      try {
        const res = await fetch(endpoint);
        const durationMs = Math.round(performance.now() - started);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to fetch records');
        }
        setRecords(data.records ?? []);
        if (data.counts) {
          setCounts(data.counts);
        }
        if (recordLog) {
          appendLog({
            verb: 'READ',
            method: 'GET',
            endpoint,
            statusCode: res.status,
            durationMs,
            summary: `Fetched ${data.records?.length ?? 0} ${schema.label.toLowerCase()}`,
            responseBody: data,
          });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to reach server';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [activeCollection, searchQuery, statusFilter, sortField, sortOrder, appendLog, schema.label]
  );

  useEffect(() => {
    fetchRecords(false);
  }, [fetchRecords]);

  // Reset collection-scoped filters when switching collections
  const handleSelectCollection = (collection: CollectionKey) => {
    setActiveCollection(collection);
    setStatusFilter('All');
    setSearchQuery('');
    setSelectedIds(new Set());
  };

  // Global keyboard shortcut: "/" focuses search in records view
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        activeView === 'records' &&
        !drawerOpen &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, drawerOpen]);

  const handleSortChange = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder(field === 'title' ? 'asc' : 'desc');
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (records.length > 0 && records.every((r) => selectedIds.has(r.id))) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(records.map((r) => r.id)));
    }
  };

  const handleCreateRecord = async (input: CreateRecordInput) => {
    const started = performance.now();
    const res = await fetch('/api/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const durationMs = Math.round(performance.now() - started);
    const data = await res.json();
    appendLog({
      verb: 'CREATE',
      method: 'POST',
      endpoint: '/api/records',
      statusCode: res.status,
      durationMs,
      summary: res.ok ? `Created ${data.record?.id}` : 'Create validation error',
      requestBody: input,
      responseBody: data,
    });
    if (!res.ok) {
      throw new Error(data.error || 'Failed to create record');
    }
    await fetchRecords(false);
    showToast(`Created ${data.record.id} — ${data.record.title}`);
  };

  const handleUpdateRecord = async (id: string, input: UpdateRecordInput) => {
    const started = performance.now();
    const endpoint = `/api/records/${encodeURIComponent(id)}`;
    const res = await fetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const durationMs = Math.round(performance.now() - started);
    const data = await res.json();
    appendLog({
      verb: 'UPDATE',
      method: 'PATCH',
      endpoint,
      statusCode: res.status,
      durationMs,
      summary: res.ok ? `Updated ${id}` : `Failed updating ${id}`,
      requestBody: input,
      responseBody: data,
    });
    if (!res.ok) {
      throw new Error(data.error || 'Failed to update record');
    }
    await fetchRecords(false);
    showToast(`Updated ${data.record.id}`);
  };

  const handleQuickStatusUpdate = async (id: string, nextStatus: string) => {
    try {
      await handleUpdateRecord(id, { status: nextStatus });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed');
    }
  };

  const handleDeleteRecord = async (id: string) => {
    const started = performance.now();
    const endpoint = `/api/records/${encodeURIComponent(id)}`;
    const res = await fetch(endpoint, { method: 'DELETE' });
    const durationMs = Math.round(performance.now() - started);
    const data = await res.json();
    appendLog({
      verb: 'DELETE',
      method: 'DELETE',
      endpoint,
      statusCode: res.status,
      durationMs,
      summary: res.ok ? `Deleted ${id}` : `Failed deleting ${id}`,
      responseBody: data,
    });
    if (!res.ok) {
      throw new Error(data.error || 'Failed to delete record');
    }
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    await fetchRecords(false);
    showToast(`Deleted ${id}`);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setIsBulkDeleting(true);
    const ids = Array.from(selectedIds);
    const started = performance.now();
    try {
      const res = await fetch('/api/records/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      const durationMs = Math.round(performance.now() - started);
      const data = await res.json();
      appendLog({
        verb: 'DELETE' as CrudVerb,
        method: 'POST',
        endpoint: '/api/records/bulk-delete',
        statusCode: res.status,
        durationMs,
        summary: res.ok ? `Deleted ${data.deletedCount} records` : 'Bulk delete failed',
        requestBody: { ids },
        responseBody: data,
      });
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete selected records');
      }
      setSelectedIds(new Set());
      await fetchRecords(false);
      showToast(`Deleted ${data.deletedCount} selected records`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bulk delete failed');
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const handleResetCollection = async () => {
    setIsResetting(true);
    const started = performance.now();
    try {
      const res = await fetch('/api/records/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection: activeCollection }),
      });
      const durationMs = Math.round(performance.now() - started);
      const data = await res.json();
      appendLog({
        verb: 'CREATE',
        method: 'POST',
        endpoint: '/api/records/reset',
        statusCode: res.status,
        durationMs,
        summary: `Restored ${schema.label} sample records`,
        requestBody: { collection: activeCollection },
        responseBody: data,
      });
      if (!res.ok) {
        throw new Error(data.error || 'Failed to reset sample data');
      }
      setSelectedIds(new Set());
      setSearchQuery('');
      setStatusFilter('All');
      await fetchRecords(false);
      showToast(`Restored ${schema.label} starter dataset`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setIsResetting(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(records, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeCollection}-records.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${records.length} ${schema.label.toLowerCase()} as JSON`);
  };

  const openCreateDrawer = () => {
    setDrawerMode('create');
    setEditingRecord(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = async (record: CrudRecord) => {
    setDrawerMode('edit');
    setEditingRecord(record);
    setDrawerOpen(true);

    // Execute a real GET /api/records/:id so Read-by-ID is exercised and logged
    const started = performance.now();
    const endpoint = `/api/records/${encodeURIComponent(record.id)}`;
    try {
      const res = await fetch(endpoint);
      const durationMs = Math.round(performance.now() - started);
      const data = await res.json();
      if (res.ok && data.record) {
        setEditingRecord(data.record);
      }
      appendLog({
        verb: 'READ',
        method: 'GET',
        endpoint,
        statusCode: res.status,
        durationMs,
        summary: `Inspected ${record.id}`,
        responseBody: data,
      });
    } catch {
      // Keep optimistic row data in drawer if background refresh fails
    }
  };

  const handleDeleteStripAction = () => {
    if (selectedIds.size > 0) {
      void handleBulkDelete();
    } else if (records.length > 0) {
      setSelectedIds(new Set([records[0].id]));
      showToast(`Selected ${records[0].id} — click Delete Selected or choose more rows`);
    }
  };

  const totalStoredInActiveCollection = useMemo(
    () => counts[activeCollection] ?? records.length,
    [counts, activeCollection, records.length]
  );

  // Interactive Blueprint Test Actions
  const runBlueprintCreateTest = async () => {
    await handleCreateRecord({
      collection: activeCollection,
      title: `${schema.sampleTitle} (${new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })})`,
      subtitle: schema.sampleSubtitle,
      status: schema.defaultStatus,
      priority: 'Medium',
      metricValue: schema.sampleMetric,
      notes: schema.sampleNotes,
    });
  };

  const runBlueprintReadTest = async () => {
    await fetchRecords(true);
    showToast(`Read ${records.length} records from ${schema.label}`);
  };

  const runBlueprintUpdateTest = async () => {
    if (records.length === 0) return;
    const target = records[0];
    const currentIndex = schema.statuses.indexOf(target.status);
    const nextStatus = schema.statuses[(currentIndex + 1) % schema.statuses.length];
    await handleUpdateRecord(target.id, { status: nextStatus });
  };

  const runBlueprintDeleteTest = async () => {
    if (records.length === 0) return;
    await handleDeleteRecord(records[0].id);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <Sidebar
        activeCollection={activeCollection}
        activeView={activeView}
        counts={counts}
        logCount={logs.length}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onSelectCollection={handleSelectCollection}
        onSelectView={setActiveView}
        onExportJson={handleExportJson}
        onResetCollection={handleResetCollection}
        isResetting={isResetting}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeCollection={activeCollection}
          activeView={activeView}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenCreate={openCreateDrawer}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {activeView === 'records' ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                    {schema.label}
                  </h1>
                  <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                    {schema.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveView('blueprint')}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  Inspect CRUD Endpoints & API Log ({logs.length})
                </button>
              </div>

              <CrudMatrixStrip
                totalRecords={totalStoredInActiveCollection}
                visibleRecords={records.length}
                selectedCount={selectedIds.size}
                onTriggerCreate={openCreateDrawer}
                onTriggerReadFocus={() => searchInputRef.current?.focus()}
                onTriggerUpdateSample={() => {
                  if (records[0]) void openEditDrawer(records[0]);
                }}
                onTriggerDeleteAction={handleDeleteStripAction}
                canUpdateOrDelete={records.length > 0}
              />

              <RecordsTable
                schema={schema}
                records={records}
                isLoading={isLoading}
                error={error}
                searchQuery={searchQuery}
                statusFilter={statusFilter}
                sortField={sortField}
                sortOrder={sortOrder}
                selectedIds={selectedIds}
                searchInputRef={searchInputRef}
                onSearchChange={setSearchQuery}
                onStatusFilterChange={setStatusFilter}
                onSortChange={handleSortChange}
                onToggleSelect={handleToggleSelect}
                onToggleSelectAll={handleToggleSelectAll}
                onClearSelection={() => setSelectedIds(new Set())}
                onBulkDelete={handleBulkDelete}
                isBulkDeleting={isBulkDeleting}
                onEditRecord={openEditDrawer}
                onQuickStatusUpdate={handleQuickStatusUpdate}
                onDeleteRecord={handleDeleteRecord}
                onOpenCreate={openCreateDrawer}
                onRetry={() => fetchRecords(false)}
              />
            </>
          ) : (
            <CrudBlueprintView
              schema={schema}
              records={records}
              logs={logs}
              onClearLogs={() => setLogs([])}
              onRunCreateTest={runBlueprintCreateTest}
              onRunReadTest={runBlueprintReadTest}
              onRunUpdateTest={runBlueprintUpdateTest}
              onRunDeleteTest={runBlueprintDeleteTest}
              onOpenWorkspace={() => setActiveView('records')}
            />
          )}
        </main>
      </div>

      <RecordDrawer
        open={drawerOpen}
        mode={drawerMode}
        schema={schema}
        record={editingRecord}
        onClose={() => setDrawerOpen(false)}
        onCreate={handleCreateRecord}
        onUpdate={handleUpdateRecord}
        onDelete={handleDeleteRecord}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-slate-950 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg border border-slate-800"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
