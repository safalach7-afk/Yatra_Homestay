"use client";

import { useState, useTransition } from "react";
import { setActiveAction } from "./actions";

export function ActiveToggle({ slug, active }: { slug: string; active: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle() {
    if (
      active &&
      !window.confirm(
        "Hide this listing? It disappears from search and nobody can request new bookings. Existing bookings stay valid.",
      )
    ) {
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const res = await setActiveAction(slug, !active);
        if (!res.ok) setError(res.message);
      } catch {
        setError("Could not change the listing.");
      }
    });
  }

  return (
    <div>
      <p className="text-sm text-stone-600">
        {active
          ? "This listing is visible to travellers. Hiding it keeps all bookings and reviews."
          : "This listing is hidden. Travellers can't find it or request new bookings."}
      </p>
      <button
        onClick={toggle}
        disabled={pending}
        className={`mt-3 rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-60 ${
          active
            ? "border border-red-300 text-red-700 hover:bg-red-50"
            : "bg-emerald-700 text-white hover:bg-emerald-800"
        }`}
      >
        {pending ? "Working…" : active ? "Hide listing" : "Make listing visible again"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}