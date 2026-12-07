"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { describeError } from "@/lib/action-error";
import { api } from "@/lib/api";

type Result = { ok: true } | { ok: false; message: string };

const idSchema = z.number().int().positive();

export async function cancelBookingAction(id: unknown): Promise<Result> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return { ok: false, message: "Invalid booking." };

  try {
    await api(`/bookings/${parsed.data}/cancel/`, { method: "POST", auth: true });
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    return { ok: false, message: describeError(error, "Could not cancel the booking.") };
  }
}

const reviewSchema = z.object({
  id: idSchema,
  slug: z.string().regex(/^[a-z0-9-]+$/).max(220),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000),
});

export async function reviewBookingAction(input: unknown): Promise<Result> {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check your rating and comment." };

  const { id, slug, rating, comment } = parsed.data;
  try {
    await api(`/bookings/${id}/review/`, {
      method: "POST",
      auth: true,
      body: { rating, comment },
    });
    revalidatePath("/dashboard");
    revalidatePath(`/homestays/${slug}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: describeError(error, "Could not save your review.") };
  }
}