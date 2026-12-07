import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api } from "./api";
import { ACCESS_COOKIE } from "./auth-cookies";
import { decodeJwt } from "./jwt";
import { homeFor } from "./roles";
import type { Me, Role } from "./types";

export type Session = { username: string; role: Role };

/** Who is logged in, read from the access cookie (no network call). Null when logged out. */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return null;
  const claims = decodeJwt(token);
  if (!claims || !claims.role || claims.exp <= Math.floor(Date.now() / 1000)) return null;
  return { username: claims.username ?? "", role: claims.role };
});

/** Pages call this too: the middleware is the first guard, this is the second. */
export async function requireRole(role: Role): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== role) redirect(homeFor(session.role));
  return session;
}

/** Full profile from Django (name, email, phone). One call per request. */
export const getMe = cache(() => api<Me>("/auth/me/", { auth: true }));