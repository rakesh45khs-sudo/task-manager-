import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

type CollectionKey = 'features' | 'customers' | 'inventory';
type PriorityLevel = 'Low' | 'Medium' | 'High';

interface CrudRecord {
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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'records.json');

const ALLOWED_COLLECTIONS: ReadonlySet<string> = new Set(['features', 'customers', 'inventory']);
const ALLOWED_PRIORITIES: ReadonlySet<string> = new Set(['Low', 'Medium', 'High']);
const ALLOWED_STATUSES: Record<CollectionKey, ReadonlySet<string>> = {
  features: new Set(['Planned', 'In Progress', 'Shipped']),
  customers: new Set(['Trial', 'Active', 'Paused']),
  inventory: new Set(['In Stock', 'Low Stock', 'Out of Stock']),
};

function createStarterRecords(): CrudRecord[] {
  const now = Date.now();
  const iso = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();

  return [
    {
      id: 'FEAT-101',
      collection: 'features',
      title: 'Role-Based Access Controls',
      subtitle: 'Security Squad',
      status: 'Shipped',
      priority: 'High',
      metricValue: 128,
      notes: 'Scoped read and write permissions verified across workspace roles.',
      createdAt: iso(4320),
      updatedAt: iso(180),
    },
    {
      id: 'FEAT-102',
      collection: 'features',
      title: 'Inline Record Quick-Edit',
      subtitle: 'Interface Team',
      status: 'In Progress',
      priority: 'High',
      metricValue: 94,
      notes: 'Allow immediate status transitions and slide-over editing without page reloads.',
      createdAt: iso(2880),
      updatedAt: iso(45),
    },
    {
      id: 'FEAT-103',
      collection: 'features',
      title: 'Bulk Selection & Removal',
      subtitle: 'Core Platform',
      status: 'Shipped',
      priority: 'Medium',
      metricValue: 67,
      notes: 'Multi-row checkbox bar with server-side batch deletion endpoint.',
      createdAt: iso(2160),
      updatedAt: iso(320),
    },
    {
      id: 'FEAT-104',
      collection: 'features',
      title: 'Webhook Event Retry Queue',
      subtitle: 'Data Pipeline',
      status: 'Planned',
      priority: 'Medium',
      metricValue: 51,
      notes: 'Exponential backoff for failed outbound payload deliveries.',
      createdAt: iso(1440),
      updatedAt: iso(720),
    },
    {
      id: 'FEAT-105',
      collection: 'features',
      title: 'JSON & CSV Collection Export',
      subtitle: 'Core Platform',
      status: 'In Progress',
      priority: 'Low',
      metricValue: 38,
      notes: 'Download active filtered view directly from the workbench sidebar.',
      createdAt: iso(900),
      updatedAt: iso(95),
    },
    {
      id: 'CUST-201',
      collection: 'customers',
      title: 'Meridian Field Systems',
      subtitle: 'Clara Lindqvist',
      status: 'Active',
      priority: 'High',
      metricValue: 2400,
      notes: 'Production workspace running 14 daily dispatch operators.',
      createdAt: iso(7200),
      updatedAt: iso(120),
    },
    {
      id: 'CUST-202',
      collection: 'customers',
      title: 'Kestrel Precision Tooling',
      subtitle: 'Devon Alverez',
      status: 'Active',
      priority: 'Medium',
      metricValue: 1250,
      notes: 'Annual billing confirmed; tracking machine shop calibration logs.',
      createdAt: iso(5100),
      updatedAt: iso(640),
    },
    {
      id: 'CUST-203',
      collection: 'customers',
      title: 'Solstice Cold Chain',
      subtitle: 'Nadia Okafor',
      status: 'Trial',
      priority: 'High',
      metricValue: 850,
      notes: '14-day pilot evaluating real-time sensor alert thresholds.',
      createdAt: iso(1800),
      updatedAt: iso(30),
    },
    {
      id: 'CUST-204',
      collection: 'customers',
      title: 'Bramwell Architectural',
      subtitle: 'Thomas Kroll',
      status: 'Paused',
      priority: 'Low',
      metricValue: 390,
      notes: 'Seasonal pause until Q2 residential project kickoff.',
      createdAt: iso(6000),
      updatedAt: iso(1500),
    },
    {
      id: 'INV-301',
      collection: 'inventory',
      title: 'CNC Milled Enclosure 2U',
      subtitle: 'Chicago Hub · A-12',
      status: 'In Stock',
      priority: 'Medium',
      metricValue: 184,
      notes: 'Anodized matte slate finish, batch QA passed.',
      createdAt: iso(4800),
      updatedAt: iso(240),
    },
    {
      id: 'INV-302',
      collection: 'inventory',
      title: 'Industrial 24V Power Supply',
      subtitle: 'Austin Hub · C-04',
      status: 'Low Stock',
      priority: 'High',
      metricValue: 14,
      notes: 'Below 20-unit reorder floor; purchase order drafted.',
      createdAt: iso(3600),
      updatedAt: iso(55),
    },
    {
      id: 'INV-303',
      collection: 'inventory',
      title: 'Shielded M12 Sensor Cable',
      subtitle: 'Portland Hub · B-09',
      status: 'In Stock',
      priority: 'Low',
      metricValue: 420,
      notes: '5-meter braided assembly, standard stock.',
      createdAt: iso(2900),
      updatedAt: iso(500),
    },
    {
      id: 'INV-304',
      collection: 'inventory',
      title: 'Optical Flow Meter v2',
      subtitle: 'Austin Hub · D-01',
      status: 'Out of Stock',
      priority: 'High',
      metricValue: 0,
      notes: 'Backordered with supplier; replacement shipment due next Tuesday.',
      createdAt: iso(1900),
      updatedAt: iso(15),
    },
  ];
}

let writeQueue: Promise<void> = Promise.resolve();

async function ensureDataFile(): Promise<void> {
  if (!DATA_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    const initial = createStarterRecords();
    await fs.writeFile(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
  }
}

async function readRecords(): Promise<CrudRecord[]> {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as CrudRecord[]) : [];
}

function writeRecords(records: CrudRecord[]): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpFile = path.resolve(DATA_DIR, `records.${Date.now()}.tmp`);
    if (!tmpFile.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Invalid temp path');
    }
    await fs.writeFile(tmpFile, JSON.stringify(records, null, 2), 'utf8');
    await fs.rename(tmpFile, DATA_FILE);
  });
  return writeQueue;
}

function generateRecordId(collection: CollectionKey, existing: CrudRecord[]): string {
  const prefix =
    collection === 'features' ? 'FEAT' : collection === 'customers' ? 'CUST' : 'INV';
  let maxNum = collection === 'features' ? 100 : collection === 'customers' ? 200 : 300;
  for (const item of existing) {
    if (item.collection === collection && item.id.startsWith(`${prefix}-`)) {
      const n = Number.parseInt(item.id.slice(prefix.length + 1), 10);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

function sanitizeString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function validateMetric(value: unknown): number | null {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 1_000_000_000) {
    return null;
  }
  return Math.round(num * 100) / 100;
}

async function startServer() {
  await ensureDataFile();

  const app = express();
  app.use(express.json({ limit: '100kb' }));

  // READ: list records with optional collection, search, status, and sorting
  app.get('/api/records', async (req, res) => {
    try {
      const records = await readRecords();
      const collection = typeof req.query.collection === 'string' ? req.query.collection : '';
      const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
      const status = typeof req.query.status === 'string' ? req.query.status : '';
      const sort = typeof req.query.sort === 'string' ? req.query.sort : 'updatedAt';
      const order = req.query.order === 'asc' ? 'asc' : 'desc';

      const counts: Record<CollectionKey, number> = {
        features: 0,
        customers: 0,
        inventory: 0,
      };
      for (const r of records) {
        if (r.collection in counts) {
          counts[r.collection] += 1;
        }
      }

      let filtered = records;
      if (collection && ALLOWED_COLLECTIONS.has(collection)) {
        filtered = filtered.filter((r) => r.collection === collection);
      }
      if (status && status !== 'All') {
        filtered = filtered.filter((r) => r.status === status);
      }
      if (search) {
        filtered = filtered.filter(
          (r) =>
            r.id.toLowerCase().includes(search) ||
            r.title.toLowerCase().includes(search) ||
            r.subtitle.toLowerCase().includes(search) ||
            r.notes.toLowerCase().includes(search)
        );
      }

      const sorted = [...filtered].sort((a, b) => {
        let comparison = 0;
        if (sort === 'title') {
          comparison = a.title.localeCompare(b.title);
        } else if (sort === 'metricValue') {
          comparison = a.metricValue - b.metricValue;
        } else if (sort === 'priority') {
          const rank: Record<PriorityLevel, number> = { Low: 1, Medium: 2, High: 3 };
          comparison = rank[a.priority] - rank[b.priority];
        } else if (sort === 'status') {
          comparison = a.status.localeCompare(b.status);
        } else {
          comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
        }
        return order === 'asc' ? comparison : -comparison;
      });

      res.json({ records: sorted, counts });
    } catch (error) {
      console.error('GET /api/records error:', error);
      res.status(500).json({ error: 'Failed to read records' });
    }
  });

  // READ: single record by ID
  app.get('/api/records/:id', async (req, res) => {
    try {
      const id = sanitizeString(req.params.id, 32);
      const records = await readRecords();
      const record = records.find((r) => r.id === id);
      if (!record) {
        res.status(404).json({ error: 'Record not found' });
        return;
      }
      res.json({ record });
    } catch (error) {
      console.error('GET /api/records/:id error:', error);
      res.status(500).json({ error: 'Failed to read record' });
    }
  });

  // CREATE: insert a new record
  app.post('/api/records', async (req, res) => {
    try {
      const body = req.body ?? {};
      const collection = body.collection;
      if (typeof collection !== 'string' || !ALLOWED_COLLECTIONS.has(collection)) {
        res.status(400).json({ error: 'Valid collection (features, customers, inventory) is required.' });
        return;
      }
      const typedCollection = collection as CollectionKey;

      const title = sanitizeString(body.title, 120);
      if (!title) {
        res.status(400).json({ error: 'Title is required.' });
        return;
      }

      const subtitle = sanitizeString(body.subtitle, 120);
      const status = typeof body.status === 'string' ? body.status.trim() : '';
      if (!ALLOWED_STATUSES[typedCollection].has(status)) {
        res.status(400).json({ error: 'Invalid status for selected collection.' });
        return;
      }

      const priority = typeof body.priority === 'string' ? body.priority.trim() : 'Medium';
      if (!ALLOWED_PRIORITIES.has(priority)) {
        res.status(400).json({ error: 'Priority must be Low, Medium, or High.' });
        return;
      }

      const metricValue = validateMetric(body.metricValue ?? 0);
      if (metricValue === null) {
        res.status(400).json({ error: 'Metric value must be a valid non-negative number.' });
        return;
      }

      const notes = sanitizeString(body.notes, 500);
      const records = await readRecords();
      const nowIso = new Date().toISOString();

      const newRecord: CrudRecord = {
        id: generateRecordId(typedCollection, records),
        collection: typedCollection,
        title,
        subtitle: subtitle || 'Unassigned',
        status,
        priority: priority as PriorityLevel,
        metricValue,
        notes,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const updated = [newRecord, ...records];
      await writeRecords(updated);
      res.status(201).json({ record: newRecord });
    } catch (error) {
      console.error('POST /api/records error:', error);
      res.status(500).json({ error: 'Failed to create record' });
    }
  });

  // UPDATE: modify an existing record
  app.patch('/api/records/:id', async (req, res) => {
    try {
      const id = sanitizeString(req.params.id, 32);
      const body = req.body ?? {};
      const records = await readRecords();
      const index = records.findIndex((r) => r.id === id);
      if (index === -1) {
        res.status(404).json({ error: 'Record not found' });
        return;
      }

      const current = records[index];
      let nextTitle = current.title;
      if (body.title !== undefined) {
        const cleaned = sanitizeString(body.title, 120);
        if (!cleaned) {
          res.status(400).json({ error: 'Title cannot be empty.' });
          return;
        }
        nextTitle = cleaned;
      }

      let nextSubtitle = current.subtitle;
      if (body.subtitle !== undefined) {
        nextSubtitle = sanitizeString(body.subtitle, 120) || 'Unassigned';
      }

      let nextStatus = current.status;
      if (body.status !== undefined) {
        const cleanedStatus = typeof body.status === 'string' ? body.status.trim() : '';
        if (!ALLOWED_STATUSES[current.collection].has(cleanedStatus)) {
          res.status(400).json({ error: 'Invalid status for this collection.' });
          return;
        }
        nextStatus = cleanedStatus;
      }

      let nextPriority = current.priority;
      if (body.priority !== undefined) {
        const cleanedPriority = typeof body.priority === 'string' ? body.priority.trim() : '';
        if (!ALLOWED_PRIORITIES.has(cleanedPriority)) {
          res.status(400).json({ error: 'Priority must be Low, Medium, or High.' });
          return;
        }
        nextPriority = cleanedPriority as PriorityLevel;
      }

      let nextMetric = current.metricValue;
      if (body.metricValue !== undefined) {
        const validated = validateMetric(body.metricValue);
        if (validated === null) {
          res.status(400).json({ error: 'Metric value must be a valid non-negative number.' });
          return;
        }
        nextMetric = validated;
      }

      let nextNotes = current.notes;
      if (body.notes !== undefined) {
        nextNotes = sanitizeString(body.notes, 500);
      }

      const updatedRecord: CrudRecord = {
        ...current,
        title: nextTitle,
        subtitle: nextSubtitle,
        status: nextStatus,
        priority: nextPriority,
        metricValue: nextMetric,
        notes: nextNotes,
        updatedAt: new Date().toISOString(),
      };

      const nextRecords = [...records];
      nextRecords[index] = updatedRecord;
      await writeRecords(nextRecords);

      res.json({ record: updatedRecord });
    } catch (error) {
      console.error('PATCH /api/records/:id error:', error);
      res.status(500).json({ error: 'Failed to update record' });
    }
  });

  // DELETE: remove multiple records
  app.post('/api/records/bulk-delete', async (req, res) => {
    try {
      const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
      const validIds = new Set(
        ids.filter((item: unknown): item is string => typeof item === 'string' && item.length <= 32)
      );
      if (validIds.size === 0) {
        res.status(400).json({ error: 'At least one record ID is required.' });
        return;
      }

      const records = await readRecords();
      const remaining = records.filter((r) => !validIds.has(r.id));
      const deletedCount = records.length - remaining.length;
      await writeRecords(remaining);

      res.json({ deletedCount, deletedIds: Array.from(validIds) });
    } catch (error) {
      console.error('POST /api/records/bulk-delete error:', error);
      res.status(500).json({ error: 'Failed to delete selected records' });
    }
  });

  // RESET: restore sample MVP dataset for a collection or all collections
  app.post('/api/records/reset', async (req, res) => {
    try {
      const collection = typeof req.body?.collection === 'string' ? req.body.collection : 'all';
      const starter = createStarterRecords();

      if (collection !== 'all' && ALLOWED_COLLECTIONS.has(collection)) {
        const existing = await readRecords();
        const others = existing.filter((r) => r.collection !== collection);
        const restored = starter.filter((r) => r.collection === collection);
        await writeRecords([...restored, ...others]);
        res.json({ reset: collection, count: restored.length });
        return;
      }

      await writeRecords(starter);
      res.json({ reset: 'all', count: starter.length });
    } catch (error) {
      console.error('POST /api/records/reset error:', error);
      res.status(500).json({ error: 'Failed to reset sample data' });
    }
  });

  // DELETE: remove a single record
  app.delete('/api/records/:id', async (req, res) => {
    try {
      const id = sanitizeString(req.params.id, 32);
      const records = await readRecords();
      const target = records.find((r) => r.id === id);
      if (!target) {
        res.status(404).json({ error: 'Record not found' });
        return;
      }
      const remaining = records.filter((r) => r.id !== id);
      await writeRecords(remaining);
      res.json({ deletedId: id, record: target });
    } catch (error) {
      console.error('DELETE /api/records/:id error:', error);
      res.status(500).json({ error: 'Failed to delete record' });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
