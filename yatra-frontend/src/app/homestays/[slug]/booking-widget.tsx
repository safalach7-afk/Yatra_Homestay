"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { inputClass, labelClass } from "@/components/styles";
import { addDays } from "@/lib/dates";
import { formatNpr } from "@/lib/format";
import type { Quote, Role } from "@/lib/types";
import { createBookingAction, getQuoteAction } from "./actions";

type Props = {
  slug: string;
  maxGuests: number;
  today: string;
  role: Role | null;
  initial: { check_in: string; check_out: string; guests: number };
};

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ok"; quote: Quote }
  | { status: "error"; message: string };

export function BookingWidget({ slug, maxGuests, today, role, initial }: Props) {
  const router = useRouter();
  const [checkIn, setCheckIn] = useState(initial.check_in);
  const [checkOut, setCheckOut] = useState(initial.check_out);
  const [guests, setGuests] = useState(initial.guests);
  const [note, setNote] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [submitting, startSubmit] = useTransition();

  useEffect(() => {
    if (!checkIn || !checkOut) {
      setState({ status: "idle" });
      return;
    }
    let cancelled = false;
    setState({ status: "loading" });
    const timer = setTimeout(async () => {
      try {
        const res = await getQuoteAction({ slug, check_in: checkIn, check_out: checkOut, guests });
        if (cancelled) return;
        setState(res.ok ? { status: "ok", quote: res.quote } : { status: "error", message: res.message });
      } catch {
        if (!cancelled) setState({ status: "error", message: "Could not get a price. Please try again." });
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [slug, checkIn, checkOut, guests, refreshKey]);

  const available = state.status === "ok" && state.quote.available;

  function submit() {
    setSubmitError(null);
    startSubmit(async () => {
      try {
        const res = await createBookingAction({ slug, check_in: checkIn, check_out: checkOut, guests, note });
        if (res.ok) {
          router.push(`/dashboard?booked=${res.bookingId}`);
        } else {
          setSubmitError(res.message);
          setRefreshKey((k) => k + 1);
        }
      } catch {
        setSubmitError("Could not send your request. Please try again.");
      }
    });
  }

  const loginHref = (() => {
    const q = new URLSearchParams();
    if (checkIn) q.set("check_in", checkIn);
    if (checkOut) q.set("check_out", checkOut);
    q.set("guests", String(guests));
    return `/login?next=${encodeURIComponent(`/homestays/${slug}?${q}`)}`;
  })();

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="font-semibold">Check availability</h2>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="bw-in" className={labelClass}>Check-in</label>
          <input
            id="bw-in"
            type="date"
            min={today}
            value={checkIn}
            onChange={(e) => {
              setCheckIn(e.target.value);
              setSubmitError(null);
              if (checkOut && (checkOut <= e.target.value || checkOut > addDays(e.target.value, 14))) {
                setCheckOut("");
              }
            }}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="bw-out" className={labelClass}>Check-out</label>
          <input
            id="bw-out"
            type="date"
            min={addDays(checkIn || today, 1)}
            max={checkIn ? addDays(checkIn, 14) : undefined}
            value={checkOut}
            onChange={(e) => {
              setCheckOut(e.target.value);
              setSubmitError(null);
            }}
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-3">
        <label htmlFor="bw-guests" className={labelClass}>Guests</label>
        <select
          id="bw-guests"
          value={guests}
          onChange={(e) => {
            setGuests(Number(e.target.value));
            setSubmitError(null);
          }}
          className={inputClass}
        >
          {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>{n} {n === 1 ? "guest" : "guests"}</option>
          ))}
        </select>
      </div>

      <div className="mt-4 min-h-16 text-sm" aria-live="polite">
        {state.status === "idle" && <p className="text-stone-500">Pick your dates to see the price.</p>}
        {state.status === "loading" && <p className="text-stone-500">Checking…</p>}
        {state.status === "error" && <p role="alert" className="text-red-700">{state.message}</p>}
        {state.status === "ok" && (
          <div>
            <p className="text-stone-600">
              {formatNpr(state.quote.price_per_night)} × {state.quote.nights}{" "}
              {state.quote.nights === 1 ? "night" : "nights"}
            </p>
            <p className="mt-1 text-lg font-semibold">Total {formatNpr(state.quote.total_price)}</p>
            {state.quote.available ? (
              <p className="mt-1 text-emerald-700">These dates are available.</p>
            ) : (
              <p role="alert" className="mt-1 text-red-700">These dates are not available.</p>
            )}
          </div>
        )}
      </div>

      <div className="mt-4">
        {role === "guest" && (
          <>
            <label htmlFor="bw-note" className={labelClass}>Note to the host (optional)</label>
            <textarea
              id="bw-note"
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Arrival time, dietary needs…"
              className={inputClass}
            />
            {submitError && (
              <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{submitError}</p>
            )}
            <button
              onClick={submit}
              disabled={!available || submitting}
              className="mt-3 w-full rounded-lg bg-emerald-700 py-2.5 font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Sending…" : "Request to book"}
            </button>
            <p className="mt-2 text-xs text-stone-500">
              {available
                ? "The host confirms your request. You won&apos;t be charged online."
                : "Choose available dates to continue."}
            </p>
          </>
        )}
        {role === null && (
          <Link
            href={loginHref}
            className="block w-full rounded-lg bg-emerald-700 py-2.5 text-center font-medium text-white hover:bg-emerald-800"
          >
            Log in to book
          </Link>
        )}
        {(role === "host" || role === "staff") && (
          <p className="text-xs text-stone-500">
            {role === "host" ? "Host" : "Staff"} accounts can&apos;t book stays. Use a guest account.
          </p>
        )}
      </div>
    </div>
  );
}