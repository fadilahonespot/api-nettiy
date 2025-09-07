import type { NeonQueryFunction } from '@neondatabase/serverless';

let cachedSql: NeonQueryFunction<false, false> | null = null;

export async function getSqlClient(databaseUrl: string): Promise<NeonQueryFunction<false, false>> {
  if (cachedSql) return cachedSql;
  const { neon, neonConfig } = await import('@neondatabase/serverless');
  neonConfig.fetchConnectionCache = true;
  cachedSql = neon(databaseUrl);
  return cachedSql;
}


