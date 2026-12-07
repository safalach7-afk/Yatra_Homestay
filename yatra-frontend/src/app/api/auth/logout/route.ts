import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { clearAuthCookies } from "@/lib/auth-cookies";

export async function POST() {
  clearAuthCookies(await cookies());
  return new NextResponse(null, { status: 204 });
}