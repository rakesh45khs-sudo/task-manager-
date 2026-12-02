import { ChevronDown, ChevronRight, Play, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { CollectionSchema } from '../data/collections';
import type { CrudOperationLog, CrudRecord, CrudVerb } from '../types/crud';

interface CrudBlueprintViewProps {
  schema: CollectionSchema;
  records: CrudRecord[];
  logs: CrudOperationLog[];
  onClearLogs: () => void;
  onRunCreateTest: () => Promise<void>;
  onRunReadTest: () => Promise<void>;
  onRunUpdateTest: () => Promise<void>;
  onRunDeleteTest: () => Promise<void>;
  onOpenWorkspace: () => void;
}

function getVerbStyle(verb: CrudVerb): string {
  switch (verb) {
    case 'CREATE':
      return 'text-emerald-700';
    case 'READ':
      return 'text-blue-700';
    case 'UPDATE':
      return 'text-amber-700';
    case 'DELETE':
      return 'text-red-700';
  }
}

export function CrudBlueprintView({
  schema,
  records,
  logs,
  onClearLogs,
  onRunCreateTest,
  onRunReadTest,
  onRunUpdateTest,
  onRunDeleteTest,
  onOpenWorkspace,
}: CrudBlueprintViewProps) {
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [runningVerb, setRunningVerb] = useState<CrudVerb | null>(null);

  const runAction = async (verb: CrudVerb, fn: () => Promise<void>) => {
    setRunningVerb(verb);
    try {
      await fn();
    } finally {
      setRunningVerb(null);
    }
  };

  const operations = [
    {
      verb: 'CREATE' as CrudVerb,
      title: 'Create',
      method: 'POST',
      endpoint: '/api/records',
      sqlEquivalent: 'INSERT INTO records (...) VALUES (...)',
      purpose:
        'Adds a new entity to the system with server-side validation, generated ID, and creation timestamp.',
      buttonLabel: `Create Sample ${schema.singularLabel}`,
      disabled: false,
      onRun: () => runAction('CREATE', onRunCreateTest),
    },
    {
      verb: 'READ' as CrudVerb,
      title: 'Read',
      method: 'GET',
      endpoint: `/api/records?collection=${schema.key}`,
      sqlEquivalent: 'SELECT * FROM records WHERE collection = ?',
      purpose:
        'Retrieves stored records for display, supporting live text search, status filtering, and column sorting.',
      buttonLabel: `Fetch ${schema.label}`,
      disabled: false,
      onRun: () => runAction('READ', onRunReadTest),
    },
    {
      verb: 'UPDATE' as CrudVerb,
      title: 'Update',
      method: 'PATCH',
      endpoint: '/api/records/:id',
      sqlEquivalent: 'UPDATE records SET status = ?, updated_at = ? WHERE id = ?',
      purpose:
        'Applies partial or full edits to an existing record without duplicating data or losing its identity.',
      buttonLabel: records.length > 0 ? `Cycle Status (${records[0].id})` : 'No Record to Update',
      disabled: records.length === 0,
      onRun: () => runAction('UPDATE', onRunUpdateTest),
    },
    {
      verb: 'DELETE' as CrudVerb,
      title: 'Delete',
      method: 'DELETE',
      endpoint: '/api/records/:id',
      sqlEquivalent: 'DELETE FROM records WHERE id = ?',
      purpose:
        'Permanently removes obsolete or unwanted records individually or via batch selection.',
      buttonLabel: records.length > 0 ? `Delete Top (${records[0].id})` : 'No Record to Delete',
      disabled: records.length === 0,
      onRun: () => runAction('DELETE', onRunDeleteTest),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">
            The Four Essential MVP Operations
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Every minimum viable product relies on Create, Read, Update, and Delete to complete the
            data lifecycle. Trigger any endpoint below to test real persistence against the{' '}
            <span className="font-medium text-slate-900">{schema.label}</span> collection and inspect
            the resulting HTTP exchange.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenWorkspace}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Back to Records Table
        </button>
      </div>

      {/* 4 CRUD Pillars Blueprint */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {operations.map((op) => (
          <div
            key={op.verb}
            className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-950">{op.title}</h2>
                <span className={`font-mono text-xs font-semibold ${getVerbStyle(op.verb)}`}>
                  {op.method} {op.endpoint}
                </span>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">{op.purpose}</p>

              <div className="bg-slate-50 border border-slate-200/80 rounded px-3 py-2 font-mono text-xs text-slate-700 overflow-x-auto">
                {op.sqlEquivalent}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                Collection: <span className="font-medium text-slate-800">{schema.label}</span>
              </span>
              <button
                type="button"
                disabled={op.disabled || runningVerb !== null}
                onClick={op.onRun}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                <Play className="w-3 h-3 shrink-0" />
                <span>{runningVerb === op.verb ? 'Running...' : op.buttonLabel}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Real Session Request Log */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-950">Session HTTP Request Log</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Recorded live from your Create, Read, Update, and Delete actions in this session.
            </p>
          </div>
          {logs.length > 0 && (
            <button
              type="button"
              onClick={onClearLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 border border-slate-200 rounded-md whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Log</span>
            </button>
          )}
        </div>

        {logs.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-slate-900">No requests recorded yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Click any of the test buttons above or modify records in the table to inspect live HTTP payloads.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {logs.map((entry) => {
              const isExpanded = expandedLogId === entry.id;
              return (
                <div key={entry.id} className="text-sm">
                  <button
                    type="button"
                    onClick={() => setExpandedLogId(isExpanded ? null : entry.id)}
                    className="w-full px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span
                        className={`font-mono text-xs font-semibold w-14 shrink-0 ${getVerbStyle(
                          entry.verb
                        )}`}
                      >
                        {entry.method}
                      </span>
                      <span className="font-mono text-xs text-slate-800 truncate">
                        {entry.endpoint}
                      </span>
                      <span className="hidden sm:inline text-xs text-slate-500 truncate">
                        · {entry.summary}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 font-mono text-xs tabular-nums shrink-0">
                      <span
                        className={
                          entry.statusCode >= 400 ? 'text-red-700 font-semibold' : 'text-emerald-700 font-semibold'
                        }
                      >
                        {entry.statusCode}
                      </span>
                      <span className="text-slate-500 w-14 text-right">{entry.durationMs} ms</span>
                      <span className="text-slate-400 hidden md:inline">
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-5 pb-4 pt-1 bg-slate-50/70 grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500 mb-1.5">Request Payload</p>
                        <pre className="p-3 bg-white border border-slate-200 rounded font-mono text-xs text-slate-800 overflow-x-auto max-h-56">
                          {entry.requestBody !== undefined
                            ? JSON.stringify(entry.requestBody, null, 2)
                            : 'No request body'}
                        </pre>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500 mb-1.5">Response Payload</p>
                        <pre className="p-3 bg-white border border-slate-200 rounded font-mono text-xs text-slate-800 overflow-x-auto max-h-56">
                          {JSON.stringify(entry.responseBody ?? {}, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
