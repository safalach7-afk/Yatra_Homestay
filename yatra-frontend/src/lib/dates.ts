/** Every date from `from` to `to`, both included, as YYYY-MM-DD. Null if the range is backwards or too long. */
export function expandRange(from: string, to: string, max = 62): string[] | null {
  const [y1, m1, d1] = from.split("-").map(Number);
  const [y2, m2, d2] = to.split("-").map(Number);
  const start = Date.UTC(y1, m1 - 1, d1);
  const end = Date.UTC(y2, m2 - 1, d2);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;

  const days = Math.round((end - start) / 86_400_000) + 1;
  if (days > max) return null;

  return Array.from({ length: days }, (_, i) =>
    new Date(start + i * 86_400_000).toISOString().slice(0, 10),
  );
}

/** Add (or subtract) days to a YYYY-MM-DD date, on the calendar (no timezone drift). */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}