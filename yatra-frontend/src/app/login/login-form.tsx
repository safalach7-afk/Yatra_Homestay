"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { homeFor } from "@/lib/roles";
import { loginSchema, type LoginValues } from "@/lib/schemas";

const inputClass =
  "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600";

export function LoginForm({ next }: { next: string | null }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [navigating, startNavigation] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setServerError(data?.detail ?? "Login failed.");
        return;
      }
      startNavigation(() => {
        router.replace(next ?? homeFor(data.user.role));
        router.refresh();
      });
    } catch {
      setServerError("Network error. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
      {serverError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {serverError}
        </p>
      )}
      <div>
        <label htmlFor="username" className="text-sm font-medium">Username</label>
        <input
          id="username"
          autoComplete="username"
          className={inputClass}
          {...register("username")}
        />
        {errors.username && <p className="mt-1 text-sm text-red-700">{errors.username.message}</p>}
      </div>
      <div>
        <label htmlFor="password" className="text-sm font-medium">Password</label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          className={inputClass}
          {...register("password")}
        />
        {errors.password && <p className="mt-1 text-sm text-red-700">{errors.password.message}</p>}
      </div>
      <button
        type="submit"
        disabled={isSubmitting || navigating}
        className="w-full rounded-lg bg-emerald-700 py-2.5 font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {isSubmitting || navigating ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}