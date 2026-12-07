"use client";

import { useState } from "react";
import { getAvailabilityAction } from "./actions";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function shift(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function cells(month: string): (string | null)[] {
  const [y, m] = month.split("-").map(Number);
  const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); // 0 = Sunday
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const blanks: null[] = Array.from({ length: lead }, () => null);
  const real = Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  return [...blanks, ...real];
}

function label(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

type Props = { slug: string; today: string; initialUnavailable: string[] };

export function AvailabilityCalendar({ slug, today, initialUnavailable }: Props) {
  const minMonth = today.slice(0, 7);
  const maxMonth = shift(minMonth, 12);

  const [month, setMonth] = useState(minMonth);
  const [loaded, setLoaded] = useState<Record<string, string[]>>({ [minMonth]: initialUnavailable });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go(delta: number) {
    const target = shift(month, delta);
    if (target < minMonth || target > maxMonth) return;
    if (!loaded[target]) {
      setLoading(true);
      try {
        const res = await getAvailabilityAction(slug, target);
        if (!res.ok) {
          setError(res.message);
          return;
        }
        setLoaded((prev) => ({ ...prev, [target]: res.dates }));
      } catch {
        setError("Could not load the calendar.");
        return;
      } finally {
        setLoading(false);
      }
    }
    setError(null);
    setMonth(target);
  }

  const unavailable = new Set(loaded[month] ?? []);
  const btn = "rounded-lg border border-stone-300 px-3 py-1 text-sm hover:bg-stone-100 disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="max-w-sm">
      <div className="flex items-center justify-between">
        <button onClick={() => go(-1)} disabled={loading || month <= minMonth} className={btn} aria-label="Previous month">←</button>
        <p className="font-medium" aria-live="polite">{label(month)}</p>
        <button onClick={() => go(1)} disabled={loading || month >= maxMonth} className={btn} aria-label="Next month">→</button>
      </div>

      <div className={`mt-3 grid grid-cols-7 gap-1 text-center text-sm ${loading ? "opacity-50" : ""}`}>
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-1 text-xs font-medium text-stone-500">{d}</div>
        ))}
        {cells(month).map((iso, i) => {
          if (!iso) return <div key={`blank-${i}`} />;
          const past = iso < today;
          const taken = !past && unavailable.has(iso);
          const style = past
            ? "text-stone-300"
            : taken
              ? "bg-red-100 text-red-800 line-through"
              : "bg-emerald-50 text-emerald-900";
          return (
            <div
              key={iso}
              aria-label={`${iso}: ${past ? "past" : taken ? "unavailable" : "available"}`}
              className={`rounded py-1.5 ${style} ${iso === today ? "ring-1 ring-stone-400" : ""}`}
            >
              {Number(iso.slice(8))}
            </div>
          );
        })}
      </div>

      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      <div className="mt-3 flex gap-4 text-xs text-stone-600">
        <span><span className="mr-1 inline-block h-3 w-3 rounded bg-emerald-50 ring-1 ring-emerald-200" />Available</span>
        <span><span className="mr-1 inline-block h-3 w-3 rounded bg-red-100" />Unavailable</span>
      </div>
    </div>
  );
}