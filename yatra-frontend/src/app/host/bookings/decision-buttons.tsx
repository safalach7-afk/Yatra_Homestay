"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { confirmBookingAction, rejectBookingAction } from "./actions";

export function DecisionButtons({ id, guestName }: { id: number; guestName: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function decide(kind: "confirm" | "reject") {
    if (
      kind === "reject" &&
      !window.confirm(`Reject the request from ${guestName}? The dates will be released.`)
    ) {
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const res = await (kind === "confirm" ? confirmBookingAction(id) : rejectBookingAction(id));
        if (!res.ok) {
          setError(res.message);
          router.refresh(); // the guest may have cancelled meanwhile, so show the current status
        }
        // On success the action revalidates /host and the list updates by itself
      } catch {
        setError("Could not update the booking. Please try again.");
      }
    });
  }

  return (
    <div>
      <div className="flex gap-2">
        <button
          onClick={() => decide("confirm")}
          disabled={pending}
          className="rounded-lg bg-emerald-700 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {pending ? "Working…" : "Confirm"}
        </button>
        <button
          onClick={() => decide("reject")}
          disabled={pending}
          className="rounded-lg border border-red-300 px-4 py-1.5 text-sm text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          Reject
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}