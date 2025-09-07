import { getDatabaseUrl } from '../../src/config/env';
import { getSqlClient } from '../../src/db/client';
import { createBooksService } from '../../src/services/booksService';
import { bookCreateSchema, bookUpdateSchema } from '../../src/schemas/book';

type NetlifyEvent = {
  path: string;
  httpMethod?: string;
  requestContext?: { http?: { method?: string } };
  queryStringParameters?: Record<string, string | undefined>;
  body?: string | null;
};

export const handler = async (event: NetlifyEvent) => {
  try {
    const databaseUrl = getDatabaseUrl();
    if (!databaseUrl) return json(500, { error: 'Missing env DATABASE_URL' });
    const sql = await getSqlClient(databaseUrl);
    const service = createBooksService(sql);

    const method = event.httpMethod || event.requestContext?.http?.method || 'GET';
    const { id, isBooksBase } = parsePath(event.path);

    if (method === 'OPTIONS') return corsResponse(204);
    if (!isBooksBase && id == null) return json(404, { error: 'Not found' });

    switch (method) {
      case 'GET': {
        if (id != null) {
          const book = await service.getById(id);
          if (!book) return json(404, { error: 'Book not found' });
          return json(200, { data: book });
        }
        const qs = event.queryStringParameters || {};
        const limit = Math.min(parseInt(qs.limit || '20', 10) || 20, 100);
        const offset = parseInt(qs.offset || '0', 10) || 0;
        const rows = await service.list({ limit, offset });
        return json(200, { data: rows });
      }
      case 'POST': {
        const raw = parseJsonBody(event.body) ?? {};
        const parsed = bookCreateSchema.safeParse(normalizeTypes(raw));
        if (!parsed.success) return json(400, { error: parsed.error.errors.map(e => e.message).join(', ') });
        const created = await service.create(parsed.data);
        return json(201, { data: created });
      }
      case 'PUT': {
        if (id == null) return json(400, { error: 'id param required' });
        const raw = parseJsonBody(event.body) ?? {};
        const parsed = bookUpdateSchema.safeParse(normalizeTypes(raw));
        if (!parsed.success) return json(400, { error: parsed.error.errors.map(e => e.message).join(', ') });
        const updated = await service.update(id, parsed.data);
        if (!updated) return json(404, { error: 'Book not found' });
        return json(200, { data: updated });
      }
      case 'DELETE': {
        if (id == null) return json(400, { error: 'id param required' });
        const removedId = await service.remove(id);
        if (!removedId) return json(404, { error: 'Book not found' });
        return json(204, null);
      }
      default:
        return json(405, { error: 'Method not allowed' });
    }
  } catch (error) {
    return json(500, { error: String(error) });
  }
};

function parsePath(path: string): { id: number | null; isBooksBase: boolean } {
  const base = '/.netlify/functions/books';
  const apiBase = '/api/books';
  let suffix = '';
  let isBooksBase = false;
  if (path.startsWith(base)) {
    suffix = path.slice(base.length);
    isBooksBase = true;
  } else if (path.startsWith(apiBase)) {
    suffix = path.slice(apiBase.length);
    isBooksBase = true;
  }
  const match = suffix.match(/^\/(\d+)(?:\/.+)?$/);
  const id = match ? parseInt(match[1], 10) : null;
  return { id, isBooksBase };
}

function parseJsonBody(body?: string | null): unknown | null {
  if (!body) return null;
  try { return JSON.parse(body); } catch { return null; }
}

function normalizeTypes<T extends Record<string, unknown>>(obj: T): T {
  if (obj == null || typeof obj !== 'object') return obj;
  const copy: Record<string, unknown> = { ...obj };
  if ('year' in copy && typeof copy.year === 'string' && (copy.year as string).trim() !== '') {
    const n = Number(copy.year);
    copy.year = Number.isFinite(n) ? Math.trunc(n) : null;
  }
  if ('year' in copy && (copy.year === '' || copy.year === undefined)) copy.year = null;
  return copy as T;
}

function json(statusCode: number, payload: unknown) {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'access-control-allow-headers': 'content-type,authorization'
    },
    body: payload == null ? '' : JSON.stringify(payload)
  };
}

function corsResponse(statusCode: number) {
  return {
    statusCode,
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'access-control-allow-headers': 'content-type,authorization'
    },
    body: ''
  };
}


