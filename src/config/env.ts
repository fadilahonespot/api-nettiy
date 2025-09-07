export function getDatabaseUrl(): string | null {
  const url = process.env.DATABASE_URL;
  if (!url || typeof url !== 'string' || url.trim() === '') {
    return null;
  }
  return url;
}


