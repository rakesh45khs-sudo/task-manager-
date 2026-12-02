import type { CollectionKey, PriorityLevel } from '../types/crud';

export interface CollectionSchema {
  key: CollectionKey;
  label: string;
  singularLabel: string;
  description: string;
  titleLabel: string;
  titlePlaceholder: string;
  subtitleLabel: string;
  subtitlePlaceholder: string;
  metricLabel: string;
  metricUnitPrefix?: string;
  metricUnitSuffix?: string;
  statuses: string[];
  defaultStatus: string;
  defaultPriority: PriorityLevel;
  sampleTitle: string;
  sampleSubtitle: string;
  sampleMetric: number;
  sampleNotes: string;
}

export const COLLECTION_SCHEMAS: Record<CollectionKey, CollectionSchema> = {
  features: {
    key: 'features',
    label: 'Product Roadmap',
    singularLabel: 'Feature',
    description: 'Prioritize MVP deliverables, track build status, and adjust scope across release cycles.',
    titleLabel: 'Feature Name',
    titlePlaceholder: 'e.g., CSV Batch Export',
    subtitleLabel: 'Owner / Squad',
    subtitlePlaceholder: 'e.g., Core Platform',
    metricLabel: 'Votes',
    statuses: ['Planned', 'In Progress', 'Shipped'],
    defaultStatus: 'Planned',
    defaultPriority: 'Medium',
    sampleTitle: 'Keyboard Shortcut Palette',
    sampleSubtitle: 'Interface Team',
    sampleMetric: 42,
    sampleNotes: 'Add quick command navigation for Create, Search, and Bulk Edit actions.',
  },
  customers: {
    key: 'customers',
    label: 'Customer Directory',
    singularLabel: 'Customer',
    description: 'Manage early-access accounts, onboarding status, and monthly recurring revenue.',
    titleLabel: 'Account Name',
    titlePlaceholder: 'e.g., Northwind Logistics',
    subtitleLabel: 'Primary Contact',
    subtitlePlaceholder: 'e.g., Elena Rostova',
    metricLabel: 'Monthly MRR',
    metricUnitPrefix: '$',
    statuses: ['Trial', 'Active', 'Paused'],
    defaultStatus: 'Trial',
    defaultPriority: 'Medium',
    sampleTitle: 'Harborview Freight Co.',
    sampleSubtitle: 'Marcus Vance',
    sampleMetric: 490,
    sampleNotes: 'Completed initial data import; scheduled onboarding review for Friday.',
  },
  inventory: {
    key: 'inventory',
    label: 'Inventory Catalog',
    singularLabel: 'Item',
    description: 'Maintain SKU stock counts, warehouse locations, and reorder thresholds.',
    titleLabel: 'Item Name',
    titlePlaceholder: 'e.g., Aluminum Chassis 14"',
    subtitleLabel: 'Warehouse / Bin',
    subtitlePlaceholder: 'e.g., Austin Hub · B-14',
    metricLabel: 'Units on Hand',
    metricUnitSuffix: ' units',
    statuses: ['In Stock', 'Low Stock', 'Out of Stock'],
    defaultStatus: 'In Stock',
    defaultPriority: 'Medium',
    sampleTitle: 'Precision Rotary Encoder',
    sampleSubtitle: 'Portland Hub · A-08',
    sampleMetric: 120,
    sampleNotes: 'Standard batch replenishment verified against supplier packing list.',
  },
};

export const COLLECTION_ORDER: CollectionKey[] = ['features', 'customers', 'inventory'];

export function getStatusTextClass(status: string): string {
  switch (status) {
    case 'Shipped':
    case 'Active':
    case 'In Stock':
      return 'text-emerald-700';
    case 'In Progress':
    case 'Trial':
    case 'Low Stock':
      return 'text-amber-700';
    case 'Out of Stock':
      return 'text-red-700';
    case 'Planned':
    case 'Paused':
    default:
      return 'text-slate-600';
  }
}

export function getPriorityTextClass(priority: PriorityLevel): string {
  switch (priority) {
    case 'High':
      return 'text-red-700 font-medium';
    case 'Medium':
      return 'text-slate-800';
    case 'Low':
    default:
      return 'text-slate-500';
  }
}

export function formatMetricValue(value: number, schema: CollectionSchema): string {
  const formatted = new Intl.NumberFormat('en-US').format(value);
  return `${schema.metricUnitPrefix ?? ''}${formatted}${schema.metricUnitSuffix ?? ''}`;
}
