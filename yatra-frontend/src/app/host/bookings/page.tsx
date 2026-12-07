import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Pagination } from "@/components/pagination";
import { StatusBadge } from "@/components/status-badge";
import { ApiError } from "@/lib/api";
import { formatDate, formatNpr, todayInNepal } from "@/lib/format";
import { getHostBookings } from "@/lib/host";
import { first, toRecord, type SP } from "@/lib/search-params";
import { requireRole } from "@/lib/session";
import { PAGE_SIZE } from "@/lib/stays";
import type { HostBooking, Paginated } from "@/lib/types";
import { DecisionButtons } from "./decision-buttons";

export const metadata = { title: "Booking requests" };

const TABS = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

export default async function HostBookings({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("host");
  const sp = await searchParams;

  const requested = first(sp, "status");
  const status = TABS.some((t) => t.value === requested) ? requested : "pending";
  const page = Math.max(1, Number(first(sp, "page")) || 1);
  const today = todayInNepal();

  let data: Paginated<HostBooking>;
  try {
    data = await getHostBookings({
      status: status === "all" ? "" : status,
      ordering: status === "pending" ? "check_in" : "",
      page,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    if (error instanceof ApiError && error.status === 401) redirect("/login?next=/host/bookings");
    throw error;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Booking requests</h1>

      <nav aria-label="Filter by status" className="mt-6 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/host/bookings?status=${tab.value}`}
            aria-current={tab.value === status ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-sm ${
              tab.value === status ? "bg-stone-800 text-white" : "border border-stone-300 hover:bg-stone-100"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {data.results.length === 0 ? (
        <p className="mt-6 rounded-lg border border-dashed border-stone-300 p-10 text-center text-stone-600">
          {status === "pending"
            ? "No pending requests. You're all caught up."
            : status === "all"
              ? "No bookings yet."
              : `No ${status} bookings.`}
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {data.results.map((b) => (
            <li key={b.id} className="rounded-xl border border-stone-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-semibold">{b.guest_name}</p>
                  <Link href={`/host/homestays/${b.homestay}`} className="text-sm text-emerald-700 hover:underline">
                    {b.homestay_title}
                  </Link>
                </div>
                <StatusBadge status={b.status} />
              </div>

              <p className="mt-3 text-stone-700">
                {formatDate(b.check_in)} → {formatDate(b.check_out)} · {b.nights}{" "}
                {b.nights === 1 ? "night" : "nights"} · {b.guests} {b.guests === 1 ? "guest" : "guests"}
              </p>
              <p className="mt-1 font-medium">{formatNpr(b.total_price)}</p>

              {b.guest_phone && (
                <p className="mt-2 text-sm text-stone-600">
                  Phone: <a href={`tel:${b.guest_phone}`} className="text-emerald-700 hover:underline">{b.guest_phone}</a>
                </p>
              )}
              {b.note && (
                <p className="mt-2 rounded bg-stone-50 p-3 text-sm text-stone-700">
                  <span className="font-medium">Guest note:</span> {b.note}
                </p>
              )}
              <p className="mt-2 text-xs text-stone-500">Requested on {formatDate(b.created_at)} · Booking #{b.id}</p>

              {b.status === "pending" && (
                <div className="mt-4">
                  {b.check_in < today && (
                    <p className="mb-3 text-sm text-amber-800">The check-in date has already passed. Rejecting is usually the right answer.</p>
                  )}
                  <DecisionButtons id={b.id} guestName={b.guest_name} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Pagination basePath="/host/bookings" params={toRecord(sp, ["page"])} page={page} totalPages={Math.ceil(data.count / PAGE_SIZE)} />
    </div>
  );
}