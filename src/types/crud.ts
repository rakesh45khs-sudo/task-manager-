export type CollectionKey = 'features' | 'customers' | 'inventory';

export type PriorityLevel = 'Low' | 'Medium' | 'High';

export interface CrudRecord {
  id: string;
  collection: CollectionKey;
  title: string;
  subtitle: string;
  status: string;
  priority: PriorityLevel;
  metricValue: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRecordInput {
  collection: CollectionKey;
  title: string;
  subtitle: string;
  status: string;
  priority: PriorityLevel;
  metricValue: number;
  notes: string;
}

export interface UpdateRecordInput {
  title?: string;
  subtitle?: string;
  status?: string;
  priority?: PriorityLevel;
  metricValue?: number;
  notes?: string;
}

export type CrudVerb = 'CREATE' | 'READ' | 'UPDATE' | 'DELETE';

export interface CrudOperationLog {
  id: string;
  verb: CrudVerb;
  method: 'POST' | 'GET' | 'PATCH' | 'DELETE';
  endpoint: string;
  statusCode: number;
  durationMs: number;
  timestamp: string;
  summary: string;
  requestBody?: unknown;
  responseBody?: unknown;
}
