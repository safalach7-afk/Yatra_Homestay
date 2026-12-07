"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { describeError } from "@/lib/action-error";
import { api } from "@/lib/api";

type Result = { ok: true } | { ok: false; message: string };

const idSchema = z.number().int().positive();

async function decide(id: unknown, action: "confirm" | "reject"): Promise<Result> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return { ok: false, message: "Invalid booking." };

  try {
    await api(`/host/bookings/${parsed.data}/${action}/`, { method: "POST", auth: true });
    // "layout" refreshes the list and the pending badge in the host navigation
    revalidatePath("/host", "layout");
    return { ok: true };
  } catch (error) {
    return { ok: false, message: describeError(error, "Could not update the booking.") };
  }
}

export async function confirmBookingAction(id: unknown): Promise<Result> {
  return decide(id, "confirm");
}

export async function rejectBookingAction(id: unknown): Promise<Result> {
  return decide(id, "reject");
}