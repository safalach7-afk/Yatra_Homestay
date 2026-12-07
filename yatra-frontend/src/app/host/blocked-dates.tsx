"use client";

import { useState, useTransition } from "react";
import { inputClass, labelClass } from "@/components/styles";
import { formatDate } from "@/lib/format";
import type { BlockedDate } from "@/lib/types";
import { blockDatesAction, unblockDateAction } from "./actions";

type Props = { slug: string; today: string; items: BlockedDate[] };

export function BlockedDates({ slug, today, items }: Props) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function block(e: React.FormEvent) {
    e.preventDefault();
    if (!from) return setError("Choose the first date to block.");
    setError(null);
    startTransition(async () => {
      try {
        const res = await blockDatesAction({ slug, from, to, reason });
        if (!res.ok) {
          setError(res.message);
          return;
        }
        setFrom("");
        setTo("");
        setReason("");
      } catch {
        setError("Could not block those dates.");
      }
    });
  }

  function unblock(date: string) {
    setError(null);
    startTransition(async () => {
      try {
        const res = await unblockDateAction(slug, date);
        if (!res.ok) setError(res.message);
      } catch {
        setError("Could not unblock that date.");
      }
    });
  }

  return (
    <div>
      <form onSubmit={block} className="grid gap-3 rounded-lg bg-stone-50 p-4 sm:grid-cols-4">
        <div>
          <label htmlFor="block-from" className={labelClass}>From</label>
          <input
            id="block-from"
            type="date"
            min={today}
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              if (to && e.target.value > to) setTo("");
            }}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="block-to" className={labelClass}>To (optional, included)</label>
          <input
            id="block-to"
            type="date"
            min={from || today}
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="block-reason" className={labelClass}>Reason (optional)</label>
          <input
            id="block-reason"
            maxLength={200}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Family visit"
            className={inputClass}
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {pending ? "Working…" : "Block dates"}
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>
      )}

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-stone-600">No upcoming blocked dates.</p>
      ) : (
        <ul className="mt-4 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span>
                <span className="font-medium">{formatDate(item.date)}</span>
                {item.reason && <span className="text-stone-500"> · {item.reason}</span>}
              </span>
              <button
                onClick={() => unblock(item.date)}
                disabled={pending}
                className="rounded border border-stone-300 px-2.5 py-1 hover:bg-stone-100 disabled:opacity-50"
              >
                Unblock
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}