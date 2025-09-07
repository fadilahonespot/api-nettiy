import { getDatabaseUrl } from '../../src/config/env';
import { getSqlClient } from '../../src/db/client';

export const handler = async () => {
  const databaseUrl = getDatabaseUrl();
  if (!databaseUrl) return json(500, { error: 'Missing env DATABASE_URL' });
  const sql = await getSqlClient(databaseUrl);

  await sql`create table if not exists books (
    id serial primary key,
    title text not null,
    author text not null,
    year integer,
    description text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`;
  await sql`create index if not exists books_id_desc_idx on books (id desc)`;
  return json(200, { ok: true });
};

function json(statusCode: number, payload: unknown) {
  return {
    statusCode,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  };
}


