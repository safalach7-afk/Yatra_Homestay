export type RefreshResult =
  | { kind: "ok"; access: string; refresh?: string }
  | { kind: "invalid" } // the refresh token is expired or bad: log the user out
  | { kind: "error" }; // Django unreachable or throttled: keep the cookies, try later

export async function refreshTokens(refresh: string): Promise<RefreshResult> {
  const base = process.env.API_URL;
  if (!base) return { kind: "error" };
  try {
    const res = await fetch(`${base}/auth/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
      cache: "no-store",
    });
    if (res.status === 400 || res.status === 401) return { kind: "invalid" };
    if (!res.ok) return { kind: "error" };
    const data = await res.json();
    return { kind: "ok", access: data.access, refresh: data.refresh };
  } catch {
    return { kind: "error" };
  }
}