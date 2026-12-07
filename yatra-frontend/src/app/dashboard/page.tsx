import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Pagination } from "@/components/pagination";
import { api, ApiError } from "@/lib/api";
import { first, toRecord, type SP } from "@/lib/search-params";
import { requireRole } from "@/lib/session";
import { PAGE_SIZE } from "@/lib/stays";
import type { Booking, Paginated } from "@/lib/types";
import { BookingCard } from "./booking-card";

export const metadata = { title: "My bookings" };

const TABS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "rejected", label: "Rejected" },
];

export default async function GuestDashboard({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await requireRole("guest");
  const sp = await searchParams;

  const requested = first(sp, "status");
  const status = TABS.some((t) => t.value === requested) ? requested : "";
  const page = Math.max(1, Number(first(sp, "page")) || 1);
  const justBooked = first(sp, "booked");

  let data: Paginated<Booking>;
  try {
    data = await api<Paginated<Booking>>("/bookings/", { auth: true, query: { status, page } });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound(); // page number too high
    if (error instanceof ApiError && error.status === 401) redirect("/login?next=/dashboard");
    throw error;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">My bookings</h1>
      <p className="mt-1 text-stone-600">Signed in as {session.username}.</p>

      {justBooked && (
        <p role="status" className="mt-6 rounded-lg bg-emerald-50 p-4 text-emerald-900">
          Request sent! The host will confirm it soon. Booking #{justBooked} is listed below.
        </p>
      )}

      <nav aria-label="Filter by status" className="mt-6 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={tab.value ? `/dashboard?status=${tab.value}` : "/dashboard"}
            aria-current={tab.value === status ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-sm ${
              tab.value === status
                ? "bg-emerald-700 text-white"
                : "border border-stone-300 hover:bg-stone-100"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {data.results.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-stone-300 p-10 text-center text-stone-600">
          <p>{status ? `No ${status} bookings.` : "You haven't booked anything yet."}</p>
          {!status && (
            <Link href="/homestays" className="mt-3 inline-block font-medium text-emerald-700 hover:underline">
              Find a homestay
            </Link>
          )}
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {data.results.map((b) => (
            <BookingCard key={b.id} booking={b} />
          ))}
        </ul>
      )}

      <Pagination
        basePath="/dashboard"
        params={toRecord(sp, ["page", "booked"])}
        page={page}
        totalPages={Math.ceil(data.count / PAGE_SIZE)}
      />
    </div>
  );
}