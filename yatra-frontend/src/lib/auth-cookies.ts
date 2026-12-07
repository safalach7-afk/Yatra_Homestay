import { decodeJwt } from "./jwt";

export const ACCESS_COOKIE = "yatra_access";
export const REFRESH_COOKIE = "yatra_refresh";

/** httpOnly: browser JavaScript can never read these cookies. */
export function cookieOptions(token: string) {
  const exp = decodeJwt(token)?.exp;
  const maxAge = exp ? Math.max(exp - Math.floor(Date.now() / 1000), 0) : 60 * 30;
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

// Both cookies() (route handlers) and NextResponse.cookies (middleware) fit this shape
type CookieWriter = {
  set(name: string, value: string, options: ReturnType<typeof cookieOptions>): unknown;
  delete(name: string): unknown;
};

export function setAuthCookies(jar: CookieWriter, access: string, refresh?: string) {
  jar.set(ACCESS_COOKIE, access, cookieOptions(access));
  if (refresh) jar.set(REFRESH_COOKIE, refresh, cookieOptions(refresh));
}

export function clearAuthCookies(jar: CookieWriter) {
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
}