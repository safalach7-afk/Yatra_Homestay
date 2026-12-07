import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearAuthCookies,
  setAuthCookies,
} from "@/lib/auth-cookies";
import { decodeJwt } from "@/lib/jwt";
import { refreshTokens } from "@/lib/refresh";
import { homeFor } from "@/lib/roles";
import type { Role } from "@/lib/types";

const REFRESH_WINDOW_SECONDS = 30;

function requiredRole(pathname: string): Role | null {
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) return "guest";
  if (pathname === "/host" || pathname.startsWith("/host/")) return "host";
  return null;
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const now = Math.floor(Date.now() / 1000);

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  let claims = accessToken ? decodeJwt(accessToken) : null;

  let newAccess: string | undefined;
  let newRefresh: string | undefined;
  let clear = false;

  if ((!claims || claims.exp - now <= REFRESH_WINDOW_SECONDS) && refreshToken) {
    const result = await refreshTokens(refreshToken);
    if (result.kind === "ok") {
      newAccess = result.access;
      newRefresh = result.refresh;
      claims = decodeJwt(result.access);
      request.cookies.set(ACCESS_COOKIE, result.access);
      if (newRefresh) request.cookies.set(REFRESH_COOKIE, newRefresh);
    } else if (result.kind === "invalid") {
      clear = true;
      claims = null;
      request.cookies.delete(ACCESS_COOKIE);
      request.cookies.delete(REFRESH_COOKIE);
    }
  }

  const loggedIn = !!claims && claims.exp > now;
  const role = claims?.role;
  const needed = requiredRole(pathname);

  let response: NextResponse;
  if (needed && !loggedIn) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    response = NextResponse.redirect(url);
  } else if (needed && role !== needed) {
    response = NextResponse.redirect(new URL(homeFor(role), request.url));
  } else if (pathname === "/login" && loggedIn) {
    response = NextResponse.redirect(new URL(homeFor(role), request.url));
  } else {
    response = NextResponse.next({ request: { headers: request.headers } });
  }

  if (newAccess) setAuthCookies(response.cookies, newAccess, newRefresh);
  if (clear) clearAuthCookies(response.cookies);
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};