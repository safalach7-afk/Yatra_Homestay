import type { Metadata } from "next";
import { safeNext } from "@/lib/redirect";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="mx-auto max-w-sm mt-10">
      <h1 className="text-2xl font-bold">Log in</h1>
      <p className="mt-1 text-sm text-stone-600">
        Accounts are created by our staff. Ask us if you need one.
      </p>
      <LoginForm next={safeNext(next)} />
    </div>
  );
}