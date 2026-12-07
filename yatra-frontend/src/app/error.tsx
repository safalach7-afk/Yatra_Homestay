"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="py-20 text-center">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p className="mx-auto mt-3 max-w-md text-stone-600">
        We couldn&apos;t load this page. The server may be busy, so please try again.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          onClick={reset}
          className="rounded-lg bg-emerald-700 px-5 py-2.5 font-medium text-white hover:bg-emerald-800"
        >
          Try again
        </button>
        <Link href="/" className="rounded-lg border border-stone-300 px-5 py-2.5 font-medium hover:bg-stone-100">
          Go home
        </Link>
      </div>
    </div>
  );
}