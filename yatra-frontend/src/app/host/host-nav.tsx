"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function HostNav({ pendingCount }: { pendingCount: number | null }) {
  const pathname = usePathname();
  const onBookings = pathname.startsWith("/host/bookings");

  const base = "rounded-full px-4 py-1.5 text-sm";
  const on = "bg-emerald-700 text-white";
  const off = "border border-stone-300 hover:bg-stone-100";

  return (
    <nav aria-label="Host sections" className="mb-8 flex flex-wrap gap-2">
      <Link
        href="/host"
        aria-current={!onBookings ? "page" : undefined}
        className={`${base} ${!onBookings ? on : off}`}
      >
        My listings
      </Link>
      <Link
        href="/host/bookings"
        aria-current={onBookings ? "page" : undefined}
        className={`${base} ${onBookings ? on : off}`}
      >
        Booking requests
        {pendingCount ? (
          <span
            className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${
              onBookings ? "bg-white text-emerald-800" : "bg-amber-100 text-amber-900"
            }`}
          >
            {pendingCount} pending
          </span>
        ) : null}
      </Link>
    </nav>
  );
}