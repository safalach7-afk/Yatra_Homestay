export type SP = Record<string, string | string[] | undefined>;

export function first(sp: SP, key: string): string {
  const value = sp[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export function toRecord(sp: SP, omit: string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of Object.keys(sp)) {
    const value = first(sp, key);
    if (value && !omit.includes(key)) out[key] = value;
  }
  return out;
}