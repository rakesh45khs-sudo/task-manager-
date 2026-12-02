import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { type RefObject, useState } from 'react';
import {
  formatMetricValue,
  getPriorityTextClass,
  getStatusTextClass,
} from '../data/collections';
import type { CollectionSchema } from '../data/collections';
import type { CrudRecord } from '../types/crud';

export type SortField = 'updatedAt' | 'title' | 'status' | 'priority' | 'metricValue';
export type SortOrder = 'asc' | 'desc';

interface RecordsTableProps {
  schema: CollectionSchema;
  records: CrudRecord[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  statusFilter: string;
  sortField: SortField;
  sortOrder: SortOrder;
  selectedIds: Set<string>;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (status: string) => void;
  onSortChange: (field: SortField) => void;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onBulkDelete: () => void;
  isBulkDeleting: boolean;
  onEditRecord: (record: CrudRecord) => void;
  onQuickStatusUpdate: (id: string, nextStatus: string) => Promise<void>;
  onDeleteRecord: (id: string) => Promise<void>;
  onOpenCreate: () => void;
  onRetry: () => void;
}

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function RecordsTable({
  schema,
  records,
  isLoading,
  error,
  searchQuery,
  statusFilter,
  sortField,
  sortOrder,
  selectedIds,
  searchInputRef,
  onSearchChange,
  onStatusFilterChange,
  onSortChange,
  onToggleSelect,
  onToggleSelectAll,
  onClearSelection,
  onBulkDelete,
  isBulkDeleting,
  onEditRecord,
  onQuickStatusUpdate,
  onDeleteRecord,
  onOpenCreate,
  onRetry,
}: RecordsTableProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmBulk, setConfirmBulk] = useState(false);

  const allSelected = records.length > 0 && records.every((r) => selectedIds.has(r.id));
  const hasFilters = searchQuery.trim().length > 0 || statusFilter !== 'All';

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-blue-600" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-blue-600" />
    );
  };

  const handleRowDelete = async (id: string) => {
    setBusyId(id);
    try {
      await onDeleteRecord(id);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={`Search ${schema.label.toLowerCase()}...`}
              aria-label={`Search ${schema.label}`}
              className="w-full h-10 pl-9 pr-8 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter by status"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto max-w-full"
          >
            {['All', ...schema.statuses].map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onStatusFilterChange(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          {selectedIds.size > 0 ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                {selectedIds.size} selected
              </span>
              {confirmBulk ? (
                <>
                  <button
                    type="button"
                    disabled={isBulkDeleting}
                    onClick={() => {
                      onBulkDelete();
                      setConfirmBulk(false);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    {isBulkDeleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmBulk(false)}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md whitespace-nowrap shrink-0"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmBulk(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Selected</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClearSelection}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md whitespace-nowrap shrink-0"
                  >
                    Clear
                  </button>
                </>
              )}
            </div>
          ) : (
            <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
              {records.length} {records.length === 1 ? 'record' : 'records'}
            </span>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-red-50/70 border-b border-red-200">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-900">Unable to load records</p>
              <p className="text-xs text-red-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="px-3.5 py-2 text-xs font-medium text-red-800 bg-white border border-red-200 hover:bg-red-50 rounded-md whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Retry Request
          </button>
        </div>
      )}

      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <th className="w-10 py-3 pl-4 pr-2">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleSelectAll}
                  disabled={records.length === 0 || isLoading}
                  aria-label="Select all visible records"
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
              </th>
              <th className="py-3 px-3 whitespace-nowrap">ID</th>
              <th className="py-3 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => onSortChange('title')}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors"
                >
                  <span>{schema.titleLabel}</span>
                  {renderSortIcon('title')}
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap hidden md:table-cell">
                {schema.subtitleLabel}
              </th>
              <th className="py-3 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => onSortChange('status')}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors"
                >
                  <span>Status</span>
                  {renderSortIcon('status')}
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap hidden sm:table-cell">
                <button
                  type="button"
                  onClick={() => onSortChange('priority')}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors"
                >
                  <span>Priority</span>
                  {renderSortIcon('priority')}
                </button>
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => onSortChange('metricValue')}
                  className="inline-flex items-center justify-end gap-1.5 hover:text-slate-900 transition-colors ml-auto"
                >
                  <span>{schema.metricLabel}</span>
                  {renderSortIcon('metricValue')}
                </button>
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap hidden xl:table-cell">
                <button
                  type="button"
                  onClick={() => onSortChange('updatedAt')}
                  className="inline-flex items-center justify-end gap-1.5 hover:text-slate-900 transition-colors ml-auto"
                >
                  <span>Updated</span>
                  {renderSortIcon('updatedAt')}
                </button>
              </th>
              <th className="py-3 pl-3 pr-4 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-sm">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} className="h-12">
                  <td className="pl-4 pr-2">
                    <div className="w-4 h-4 bg-slate-200 rounded animate-pulse" />
                  </td>
                  <td className="px-3">
                    <div className="w-16 h-3.5 bg-slate-200 rounded animate-pulse" />
                  </td>
                  <td className="px-3">
                    <div className="w-44 h-4 bg-slate-200 rounded animate-pulse" />
                  </td>
                  <td className="px-3 hidden md:table-cell">
                    <div className="w-28 h-3.5 bg-slate-200 rounded animate-pulse" />
                  </td>
                  <td className="px-3">
                    <div className="w-20 h-3.5 bg-slate-200 rounded animate-pulse" />
                  </td>
                  <td className="px-3 hidden sm:table-cell">
                    <div className="w-14 h-3.5 bg-slate-200 rounded animate-pulse" />
                  </td>
                  <td className="px-3 text-right">
                    <div className="w-12 h-3.5 bg-slate-200 rounded animate-pulse ml-auto" />
                  </td>
                  <td className="px-3 text-right hidden xl:table-cell">
                    <div className="w-14 h-3.5 bg-slate-200 rounded animate-pulse ml-auto" />
                  </td>
                  <td className="pl-3 pr-4 text-right">
                    <div className="w-16 h-3.5 bg-slate-200 rounded animate-pulse ml-auto" />
                  </td>
                </tr>
              ))
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-16 px-6 text-center">
                  <div className="max-w-sm mx-auto space-y-3">
                    <p className="text-sm font-semibold text-slate-900">
                      {hasFilters
                        ? `No ${schema.label.toLowerCase()} match your filters`
                        : `No ${schema.label.toLowerCase()} yet`}
                    </p>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {hasFilters
                        ? 'Clear your search term or status filter to view stored records, or create a new entry.'
                        : `Create your first ${schema.singularLabel.toLowerCase()} record to test Create, Read, Update, and Delete persistence.`}
                    </p>
                    <div className="pt-1 flex items-center justify-center gap-3">
                      {hasFilters && (
                        <button
                          type="button"
                          onClick={() => {
                            onSearchChange('');
                            onStatusFilterChange('All');
                          }}
                          className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0"
                        >
                          Clear Filters
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onOpenCreate}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create First {schema.singularLabel}</span>
                      </button>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              records.map((record) => {
                const isSelected = selectedIds.has(record.id);
                const isConfirming = confirmDeleteId === record.id;
                const isBusy = busyId === record.id;

                return (
                  <tr
                    key={record.id}
                    className={`group transition-colors ${
                      isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="w-10 py-2.5 pl-4 pr-2 align-middle">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelect(record.id)}
                        aria-label={`Select ${record.title}`}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                      />
                    </td>

                    <td className="py-2.5 px-3 align-middle font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      {record.id}
                    </td>

                    <td className="py-2.5 px-3 align-middle min-w-[200px] max-w-[320px]">
                      <button
                        type="button"
                        onClick={() => onEditRecord(record)}
                        className="text-left font-medium text-slate-950 hover:text-blue-600 transition-colors block truncate max-w-full focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
                      >
                        {record.title}
                      </button>
                      <span className="block md:hidden text-xs text-slate-500 truncate">
                        {record.subtitle}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 align-middle text-slate-600 hidden md:table-cell max-w-[200px] truncate">
                      {record.subtitle}
                    </td>

                    <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                      <select
                        aria-label={`Change status for ${record.title}`}
                        value={record.status}
                        onChange={(e) => onQuickStatusUpdate(record.id, e.target.value)}
                        className={`text-xs font-semibold bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-600 focus:bg-white rounded px-1.5 py-1 -ml-1.5 cursor-pointer focus:outline-none ${getStatusTextClass(
                          record.status
                        )}`}
                      >
                        {schema.statuses.map((st) => (
                          <option key={st} value={st} className="text-slate-900 bg-white">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td
                      className={`py-2.5 px-3 align-middle text-xs hidden sm:table-cell whitespace-nowrap ${getPriorityTextClass(
                        record.priority
                      )}`}
                    >
                      {record.priority}
                    </td>

                    <td className="py-2.5 px-3 align-middle text-right font-mono text-xs tabular-nums text-slate-900 whitespace-nowrap">
                      {formatMetricValue(record.metricValue, schema)}
                    </td>

                    <td className="py-2.5 px-3 align-middle text-right font-mono text-xs tabular-nums text-slate-500 hidden xl:table-cell whitespace-nowrap">
                      {formatRelativeDate(record.updatedAt)}
                    </td>

                    <td className="py-2.5 pl-3 pr-4 align-middle text-right whitespace-nowrap">
                      {isConfirming ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRowDelete(record.id)}
                            className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded transition-colors disabled:opacity-50"
                          >
                            {isBusy ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 rounded"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEditRecord(record)}
                            aria-label={`Edit ${record.title}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(record.id)}
                            aria-label={`Delete ${record.title}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="sr-only sm:not-sr-only">Delete</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
