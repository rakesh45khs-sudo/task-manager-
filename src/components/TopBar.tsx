import { Menu, Plus } from 'lucide-react';
import { COLLECTION_SCHEMAS } from '../data/collections';
import type { CollectionKey } from '../types/crud';
import type { WorkspaceView } from './Sidebar';

interface TopBarProps {
  activeCollection: CollectionKey;
  activeView: WorkspaceView;
  onOpenMobileNav: () => void;
  onOpenCreate: () => void;
}

export function TopBar({
  activeCollection,
  activeView,
  onOpenMobileNav,
  onOpenCreate,
}: TopBarProps) {
  const schema = COLLECTION_SCHEMAS[activeCollection];

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6 sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-950 rounded-md"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-500 whitespace-nowrap shrink-0">
            {activeView === 'records' ? 'Collections' : 'Architecture'}
          </span>
          <span className="text-slate-300" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-slate-950 truncate">
            {activeView === 'records' ? schema.label : 'CRUD Guide & API Log'}
          </span>
        </nav>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New {schema.singularLabel}</span>
        </button>
      </div>
    </header>
  );
}
