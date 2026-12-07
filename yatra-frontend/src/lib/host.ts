import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { api, ApiError } from "./api";
import type { BlockedDate, HostHomestay, HostBooking, Paginated } from "./types";

export function getHostHomestays(page: number) {
  return api<Paginated<HostHomestay>>("/host/homestays/", { auth: true, query: { page } });
}

/** Another host's listing is a 404 from Django, which becomes our 404 page. */
export const getHostHomestay = cache(async (slug: string): Promise<HostHomestay> => {
  try {
    return await api<HostHomestay>(`/host/homestays/${encodeURIComponent(slug)}/`, { auth: true });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
});

/** Upcoming blocked dates only; Django hides the past ones. */
export function getBlockedDates(slug: string, page: number) {
  return api<Paginated<BlockedDate>>(`/host/homestays/${encodeURIComponent(slug)}/blocked-dates/`, {
    auth: true,
    query: { page },
  });
}

export function getHostBookings(query: { status?: string; ordering?: string; page: number }) {
  return api<Paginated<HostBooking>>("/host/bookings/", { auth: true, query });
}

/** For the navbar badge. A failure must never break a page, so it returns null. */
export async function getPendingCount(): Promise<number | null> {
  try {
    const data = await api<Paginated<HostBooking>>("/host/bookings/", {
      auth: true,
      query: { status: "pending" },
    });
    return data.count;
  } catch {
    return null;
  }
}