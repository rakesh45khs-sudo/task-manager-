import {
  Database,
  Download,
  FileCode2,
  Layers,
  Package,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { COLLECTION_ORDER, COLLECTION_SCHEMAS } from '../data/collections';
import type { CollectionKey } from '../types/crud';

export type WorkspaceView = 'records' | 'blueprint';

interface SidebarProps {
  activeCollection: CollectionKey;
  activeView: WorkspaceView;
  counts: Record<CollectionKey, number>;
  logCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectCollection: (collection: CollectionKey) => void;
  onSelectView: (view: WorkspaceView) => void;
  onExportJson: () => void;
  onResetCollection: () => void;
  isResetting: boolean;
}

function getCollectionIcon(key: CollectionKey) {
  switch (key) {
    case 'features':
      return Layers;
    case 'customers':
      return Users;
    case 'inventory':
      return Package;
  }
}

export function Sidebar({
  activeCollection,
  activeView,
  counts,
  logCount,
  mobileOpen,
  onCloseMobile,
  onSelectCollection,
  onSelectView,
  onExportJson,
  onResetCollection,
  isResetting,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200">
      <div>
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-200">
          <button
            type="button"
            onClick={() => {
              onSelectView('records');
              onCloseMobile();
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
          >
            CrudKit
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-2 -mr-2 text-slate-500 hover:text-slate-900 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3 py-5 space-y-6">
          <div>
            <p className="px-2.5 mb-2 text-xs font-medium text-slate-500">
              MVP Collections
            </p>
            <nav className="space-y-1" aria-label="Collections">
              {COLLECTION_ORDER.map((key) => {
                const schema = COLLECTION_SCHEMAS[key];
                const Icon = getCollectionIcon(key);
                const isSelected = activeView === 'records' && activeCollection === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      onSelectCollection(key);
                      onSelectView('records');
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                      isSelected
                        ? 'bg-slate-100 text-slate-950 font-semibold'
                        : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{schema.label}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-500 shrink-0">
                      {counts[key]}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-slate-200/80">
            <p className="px-2.5 mb-2 text-xs font-medium text-slate-500">
              Architecture
            </p>
            <nav className="space-y-1" aria-label="Architecture">
              <button
                type="button"
                onClick={() => {
                  onSelectView('records');
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  activeView === 'records'
                    ? 'text-slate-950 bg-slate-100 font-semibold'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50 font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Database
                    className={`w-4 h-4 shrink-0 ${
                      activeView === 'records' ? 'text-blue-600' : 'text-slate-400'
                    }`}
                  />
                  <span>Records Workspace</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectView('blueprint');
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  activeView === 'blueprint'
                    ? 'text-slate-950 bg-slate-100 font-semibold'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50 font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <FileCode2
                    className={`w-4 h-4 shrink-0 ${
                      activeView === 'blueprint' ? 'text-blue-600' : 'text-slate-400'
                    }`}
                  />
                  <span>CRUD Guide & API Log</span>
                </span>
                <span className="font-mono text-xs tabular-nums text-slate-500 shrink-0">
                  {logCount}
                </span>
              </button>
            </nav>
          </div>
        </div>
      </div>

      <div className="p-3 border-t border-slate-200 space-y-1">
        <button
          type="button"
          onClick={onExportJson}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4 text-slate-400 shrink-0" />
          <span>Export Collection JSON</span>
        </button>

        <button
          type="button"
          onClick={onResetCollection}
          disabled={isResetting}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-50 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4 text-slate-400 shrink-0" />
          <span>{isResetting ? 'Restoring Data...' : 'Reset Sample Data'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] h-full">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
