export function parseCookieTsv(tsv: string): string {
  const lines = tsv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const cookies: string[] = [];
  const now = Date.now();

  for (const line of lines) {
    const [name, value, , , expires] = line.split("\t");
    if (!name || !value) continue;
    if (expires) {
      const expiry = Date.parse(expires);
      if (!Number.isNaN(expiry) && expiry < now) continue;
    }
    cookies.push(`${name}=${value}`);
  }

  if (cookies.length === 0) {
    throw new Error("No valid cookies found in TSV.");
  }

  return cookies.join("; ");
}
