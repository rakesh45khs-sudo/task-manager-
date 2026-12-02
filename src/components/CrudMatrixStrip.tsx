import { ArrowUpRight } from 'lucide-react';

interface CrudMatrixStripProps {
  totalRecords: number;
  visibleRecords: number;
  selectedCount: number;
  onTriggerCreate: () => void;
  onTriggerReadFocus: () => void;
  onTriggerUpdateSample: () => void;
  onTriggerDeleteAction: () => void;
  canUpdateOrDelete: boolean;
}

export function CrudMatrixStrip({
  totalRecords,
  visibleRecords,
  selectedCount,
  onTriggerCreate,
  onTriggerReadFocus,
  onTriggerUpdateSample,
  onTriggerDeleteAction,
  canUpdateOrDelete,
}: CrudMatrixStripProps) {
  const pillars = [
    {
      letter: 'C',
      verb: 'Create',
      http: 'POST /api/records',
      description: 'Insert a validated record into persistent JSON storage.',
      stat: `${totalRecords} stored`,
      actionLabel: 'Add record',
      onClick: onTriggerCreate,
      disabled: false,
    },
    {
      letter: 'R',
      verb: 'Read',
      http: 'GET /api/records',
      description: 'Query, search, filter, and sort records without page reload.',
      stat: `${visibleRecords} shown`,
      actionLabel: 'Focus search',
      onClick: onTriggerReadFocus,
      disabled: false,
    },
    {
      letter: 'U',
      verb: 'Update',
      http: 'PATCH /api/records/:id',
      description: 'Edit fields in the slide-over drawer or change status inline.',
      stat: canUpdateOrDelete ? 'Ready to edit' : 'No rows',
      actionLabel: 'Edit top row',
      onClick: onTriggerUpdateSample,
      disabled: !canUpdateOrDelete,
    },
    {
      letter: 'D',
      verb: 'Delete',
      http: 'DELETE /api/records/:id',
      description: 'Remove a single entry or batch-delete selected rows.',
      stat: selectedCount > 0 ? `${selectedCount} selected` : 'Row or bulk',
      actionLabel: selectedCount > 0 ? `Delete (${selectedCount})` : 'Select rows',
      onClick: onTriggerDeleteAction,
      disabled: !canUpdateOrDelete,
    },
  ];

  return (
    <section aria-label="CRUD MVP capabilities" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {pillars.map((item) => (
        <div
          key={item.verb}
          className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3"
        >
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="font-mono text-xs font-semibold text-blue-600 shrink-0">
                  {item.letter}
                </span>
                <h2 className="text-sm font-semibold text-slate-950 whitespace-nowrap">
                  {item.verb}
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-500 truncate">
                {item.http}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {item.description}
            </p>
          </div>

          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {item.stat}
            </span>
            <button
              type="button"
              onClick={item.onClick}
              disabled={item.disabled}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 disabled:text-slate-400 disabled:cursor-not-allowed whitespace-nowrap shrink-0 transition-colors"
            >
              <span>{item.actionLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
