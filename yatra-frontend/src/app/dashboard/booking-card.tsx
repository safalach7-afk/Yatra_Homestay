import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { formatDate, formatNpr } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { CancelButton } from "./cancel-button";
import { ReviewForm } from "./review-form";

export function BookingCard({ booking: b }: { booking: Booking }) {
  const active = b.status === "pending" || b.status === "confirmed";

  return (
    <li className="rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Link href={`/homestays/${b.homestay}`} className="text-lg font-semibold hover:underline">
          {b.homestay_title}
        </Link>
        <StatusBadge status={b.status} />
      </div>

      <p className="mt-2 text-stone-700">
        {formatDate(b.check_in)} → {formatDate(b.check_out)} · {b.nights}{" "}
        {b.nights === 1 ? "night" : "nights"} · {b.guests} {b.guests === 1 ? "guest" : "guests"}
      </p>
      <p className="mt-1 font-medium">{formatNpr(b.total_price)}</p>
      {b.note && <p className="mt-2 text-sm text-stone-600">Your note: {b.note}</p>}
      <p className="mt-2 text-xs text-stone-500">Requested on {formatDate(b.created_at)} · Booking #{b.id}</p>

      {b.status === "pending" && (
        <p className="mt-3 text-sm text-amber-800">Waiting for the host to confirm.</p>
      )}
      {b.can_cancel && (
        <div className="mt-4">
          <CancelButton id={b.id} />
        </div>
      )}
      {active && !b.can_cancel && (
        <p className="mt-3 text-sm text-stone-500">
          Too close to check-in to cancel online (needs at least 2 days). Please contact the host.
        </p>
      )}
      {b.can_review && (
        <div className="mt-4">
          <ReviewForm id={b.id} slug={b.homestay} />
        </div>
      )}
    </li>
  );
}