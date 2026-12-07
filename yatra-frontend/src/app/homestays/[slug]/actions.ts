"use server";

import { z } from "zod";
import { api, ApiError } from "@/lib/api";
import type { Availability, Quote } from "@/lib/types";
import { revalidatePath } from "next/cache";
import { describeError } from "@/lib/action-error";

const slugSchema = z.string().regex(/^[a-z0-9-]+$/).max(220);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

const quoteSchema = z.object({
  slug: slugSchema,
  check_in: dateSchema,
  check_out: dateSchema,
  guests: z.number().int().min(1).max(100),
});

export async function getQuoteAction(
  input: unknown,
): Promise<{ ok: true; quote: Quote } | { ok: false; message: string }> {
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the dates and the number of guests." };

  const { slug, ...rest } = parsed.data;
  try {
    // The price is never sent: Django calculates it
    const quote = await api<Quote>("/bookings/quote/", {
      method: "POST",
      body: { homestay: slug, ...rest },
    });
    return { ok: true, quote };
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, message: error.message };
    return { ok: false, message: "Could not get a price. Please try again." };
  }
}

export async function getAvailabilityAction(
  slug: unknown,
  month: unknown,
): Promise<{ ok: true; dates: string[] } | { ok: false; message: string }> {
  const s = slugSchema.safeParse(slug);
  const m = monthSchema.safeParse(month);
  if (!s.success || !m.success) return { ok: false, message: "Invalid month." };

  try {
    const data = await api<Availability>(`/homestays/${s.data}/availability/`, {
      query: { month: m.data },
    });
    return { ok: true, dates: data.unavailable_dates };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof ApiError ? error.message : "Could not load the calendar.",
    };
  }
}

const bookingSchema = z.object({
  slug: slugSchema,
  check_in: dateSchema,
  check_out: dateSchema,
  guests: z.number().int().min(1).max(100),
  note: z.string().max(1000),
});

export async function createBookingAction(
  input: unknown,
): Promise<{ ok: true; bookingId: number } | { ok: false; message: string }> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the dates, guests and note." };

  const { slug, ...rest } = parsed.data;
  try {
    // No price and no status are sent: Django calculates and sets them
    const booking = await api<{ id: number }>("/bookings/", {
      method: "POST",
      auth: true,
      body: { homestay: slug, ...rest },
    });
    revalidatePath("/dashboard");
    return { ok: true, bookingId: booking.id };
  } catch (error) {
    return { ok: false, message: describeError(error, "Could not send your request. Please try again.") };
  }
}