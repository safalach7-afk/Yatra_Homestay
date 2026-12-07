import "server-only";
import { cookies } from "next/headers";
import { ACCESS_COOKIE } from "./auth-cookies";

type Query = Record<string, string | number | boolean | null | undefined>;

type ApiOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  query?: Query;
  /** A plain object is sent as JSON; FormData is sent as multipart (photo upload). */
  body?: unknown;
  /** Attach the logged-in user's access token. */
  auth?: boolean;
  /** Seconds to cache a public GET. Without it nothing is cached. Ignored when auth is true. */
  revalidate?: number | false;
  tags?: string[];
};

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }

  /** DRF field errors such as {"guests": ["..."]}, for showing under form inputs. */
  get fieldErrors(): Record<string, string[]> {
    if (!this.body || typeof this.body !== "object" || "detail" in this.body) return {};
    const out: Record<string, string[]> = {};
    for (const [key, value] of Object.entries(this.body)) {
      out[key] = Array.isArray(value) ? value.map(String) : [String(value)];
    }
    return out;
  }
}

function baseUrl(): string {
  const url = process.env.API_URL;
  if (!url) throw new Error("API_URL is not set. Add it to .env.local.");
  return url.replace(/\/$/, "");
}

/** The Django origin, used for the "Django admin" link. */
export function adminUrl(): string {
  return `${new URL(baseUrl()).origin}/admin/`;
}

function messageFrom(body: unknown, status: number): string {
  if (body && typeof body === "object") {
    const detail = (body as Record<string, unknown>).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return detail.join(" ");
    const first = Object.entries(body)[0];
    if (first) {
      const [field, value] = first;
      return `${field}: ${Array.isArray(value) ? value.join(" ") : String(value)}`;
    }
  }
  return `Request failed (${status}).`;
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = "GET", query, body, auth = false, revalidate, tags } = options;

  const url = new URL(`${baseUrl()}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const headers = new Headers({ Accept: "application/json" });
  if (auth) {
    const token = (await cookies()).get(ACCESS_COOKIE)?.value;
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body; // fetch sets the multipart boundary itself
  } else if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }

  const caching =
    auth || revalidate === undefined
      ? { cache: "no-store" as const }
      : { next: { revalidate, tags } };

  let res: Response;
  try {
    res = await fetch(url, { method, headers, body: payload, ...caching });
  } catch {
    throw new ApiError(503, null, "The server is unreachable. Please try again.");
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data, messageFrom(data, res.status));
  return data as T;
}