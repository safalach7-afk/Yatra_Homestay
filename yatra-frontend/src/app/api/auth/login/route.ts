import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { setAuthCookies } from "@/lib/auth-cookies";
import { loginSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ detail: "Enter your username and password." }, { status: 400 });
  }

  let res: Response;
  try {
    res = await fetch(`${process.env.API_URL}/auth/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ detail: "Cannot reach the server. Please try again." }, { status: 502 });
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail =
      res.status === 401 ? "Wrong username or password." : (data?.detail ?? "Login failed.");
    return NextResponse.json({ detail }, { status: res.status });
  }

  setAuthCookies(await cookies(), data.access, data.refresh);
  return NextResponse.json({ user: data.user });
}