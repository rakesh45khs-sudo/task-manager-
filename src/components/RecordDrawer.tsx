import { Sparkles, Trash2, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import type { CollectionSchema } from '../data/collections';
import type { CreateRecordInput, CrudRecord, PriorityLevel, UpdateRecordInput } from '../types/crud';

interface RecordDrawerProps {
  open: boolean;
  mode: 'create' | 'edit';
  schema: CollectionSchema;
  record: CrudRecord | null;
  onClose: () => void;
  onCreate: (input: CreateRecordInput) => Promise<void>;
  onUpdate: (id: string, input: UpdateRecordInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const PRIORITIES: PriorityLevel[] = ['Low', 'Medium', 'High'];

export function RecordDrawer({
  open,
  mode,
  schema,
  record,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: RecordDrawerProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [status, setStatus] = useState(schema.defaultStatus);
  const [priority, setPriority] = useState<PriorityLevel>(schema.defaultPriority);
  const [metricValue, setMetricValue] = useState('0');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setConfirmDelete(false);

    if (mode === 'edit' && record) {
      setTitle(record.title);
      setSubtitle(record.subtitle);
      setStatus(record.status);
      setPriority(record.priority);
      setMetricValue(String(record.metricValue));
      setNotes(record.notes);
    } else {
      setTitle('');
      setSubtitle('');
      setStatus(schema.defaultStatus);
      setPriority(schema.defaultPriority);
      setMetricValue('0');
      setNotes('');
    }
  }, [open, mode, record, schema]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleFillSample = () => {
    setTitle(schema.sampleTitle);
    setSubtitle(schema.sampleSubtitle);
    setStatus(schema.defaultStatus);
    setPriority('High');
    setMetricValue(String(schema.sampleMetric));
    setNotes(schema.sampleNotes);
    setFormError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      setFormError(`${schema.titleLabel} is required.`);
      return;
    }

    const parsedMetric = Number(metricValue);
    if (!Number.isFinite(parsedMetric) || parsedMetric < 0) {
      setFormError(`${schema.metricLabel} must be a valid non-negative number.`);
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    try {
      if (mode === 'create') {
        await onCreate({
          collection: schema.key,
          title: cleanedTitle,
          subtitle: subtitle.trim() || 'Unassigned',
          status,
          priority,
          metricValue: parsedMetric,
          notes: notes.trim(),
        });
      } else if (record) {
        await onUpdate(record.id, {
          title: cleanedTitle,
          subtitle: subtitle.trim() || 'Unassigned',
          status,
          priority,
          metricValue: parsedMetric,
          notes: notes.trim(),
        });
      }
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save record.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!record) return;
    setIsSubmitting(true);
    setFormError(null);
    try {
      await onDelete(record.id);
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to delete record.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-slate-900/35 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg bg-white h-full border-l border-slate-200 flex flex-col shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-xs text-slate-500">
              {mode === 'create'
                ? `POST /api/records · ${schema.label}`
                : `PATCH /api/records/${record?.id}`}
            </p>
            <h2 className="text-lg font-bold text-slate-950 truncate mt-0.5">
              {mode === 'create'
                ? `Create ${schema.singularLabel}`
                : `Update ${schema.singularLabel}`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-2 -mr-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form id="record-drawer-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {mode === 'create' && (
            <div className="flex items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-md">
              <p className="text-xs text-slate-600">
                Populate fields manually or insert sample {schema.singularLabel.toLowerCase()} data.
              </p>
              <button
                type="button"
                onClick={handleFillSample}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-slate-200 hover:border-blue-300 rounded-md whitespace-nowrap shrink-0 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Fill Sample</span>
              </button>
            </div>
          )}

          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs font-medium text-red-800">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="record-title" className="block text-xs font-medium text-slate-700 mb-1.5">
              {schema.titleLabel} <span className="text-red-600">*</span>
            </label>
            <input
              id="record-title"
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={schema.titlePlaceholder}
              className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-md text-slate-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="record-subtitle" className="block text-xs font-medium text-slate-700 mb-1.5">
              {schema.subtitleLabel}
            </label>
            <input
              id="record-subtitle"
              type="text"
              maxLength={120}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder={schema.subtitlePlaceholder}
              className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-md text-slate-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="record-status" className="block text-xs font-medium text-slate-700 mb-1.5">
                Status
              </label>
              <select
                id="record-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-md text-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {schema.statuses.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="record-priority" className="block text-xs font-medium text-slate-700 mb-1.5">
                Priority
              </label>
              <select
                id="record-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-md text-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="record-metric" className="block text-xs font-medium text-slate-700 mb-1.5">
              {schema.metricLabel}
            </label>
            <input
              id="record-metric"
              type="number"
              min={0}
              step="any"
              value={metricValue}
              onChange={(e) => setMetricValue(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-md text-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="record-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
              Implementation Notes
            </label>
            <textarea
              id="record-notes"
              rows={4}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add context, acceptance criteria, or operational details..."
              className="w-full p-3 text-sm bg-white border border-slate-200 rounded-md text-slate-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-y"
            />
            <p className="mt-1 text-right font-mono text-xs tabular-nums text-slate-400">
              {notes.length}/500
            </p>
          </div>

          {mode === 'edit' && record && (
            <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Record ID</span>
                <span className="font-mono text-slate-900 mt-0.5 block">{record.id}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Last Updated</span>
                <span className="font-mono tabular-nums text-slate-900 mt-0.5 block">
                  {new Date(record.updatedAt).toLocaleString()}
                </span>
              </div>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          {mode === 'edit' && record ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleDelete}
                  className="px-3 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="record-drawer-form"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isSubmitting
                ? 'Saving...'
                : mode === 'create'
                ? `Create ${schema.singularLabel}`
                : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
