import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { api, ApiError } from "./api";
import type { Availability, HomestayDetail, HomestaySummary, Paginated, Review } from "./types";

export const PAGE_SIZE = 12; // matches the Django setting

export function getHomestays(query: Record<string, string | number | undefined>) {
  // Searches by date depend on live bookings, so they are never cached
  const byDate = Boolean(query.check_in || query.check_out);
  return api<Paginated<HomestaySummary>>("/homestays/", {
    query,
    revalidate: byDate ? undefined : 30,
  });
}

/** React's cache() lets the page and generateMetadata share one request. */
export const getHomestay = cache(async (slug: string): Promise<HomestayDetail> => {
  try {
    return await api<HomestayDetail>(`/homestays/${encodeURIComponent(slug)}/`, {
      revalidate: 60,
      tags: [`homestay:${slug}`],
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
});

export function getReviews(slug: string, page: number) {
  return api<Paginated<Review>>(`/homestays/${encodeURIComponent(slug)}/reviews/`, {
    query: { page },
    revalidate: 60,
  });
}

/** Never cached: availability must be live. */
export function getAvailability(slug: string, month: string) {
  return api<Availability>(`/homestays/${encodeURIComponent(slug)}/availability/`, {
    query: { month },
  });
}