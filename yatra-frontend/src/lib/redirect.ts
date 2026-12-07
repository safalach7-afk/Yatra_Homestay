/** Only allow same-site paths, so /login?next=https://evil.com can't bounce users away. */
export function safeNext(value?: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return null;
  }
  return value;
}