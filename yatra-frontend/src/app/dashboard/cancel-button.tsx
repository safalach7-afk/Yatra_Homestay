"use client";

import { useState, useTransition } from "react";
import { cancelBookingAction } from "./actions";

export function CancelButton({ id }: { id: number }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function cancel() {
    if (!window.confirm("Cancel this booking? The dates will be released.")) return;
    setError(null);
    startTransition(async () => {
      try {
        const res = await cancelBookingAction(id);
        if (!res.ok) setError(res.message);
      } catch {
        setError("Could not cancel the booking.");
      }
    });
  }

  return (
    <div>
      <button
        onClick={cancel}
        disabled={pending}
        className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
      >
        {pending ? "Cancelling…" : "Cancel booking"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}