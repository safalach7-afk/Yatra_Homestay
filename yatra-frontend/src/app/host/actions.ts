"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { describeError } from "@/lib/action-error";
import { api, ApiError } from "@/lib/api";
import { expandRange } from "@/lib/dates";
import { homestaySchema, parseAmenities } from "@/lib/schemas";
import type { HostHomestay } from "@/lib/types";

type Result = { ok: true } | { ok: false; message: string };
type SaveResult =
  | { ok: true; slug: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // the same limit Django enforces

const slugSchema = z.string().regex(/^[a-z0-9-]+$/).max(220);
const idSchema = z.number().int().positive();
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** The listing changed: refresh the host pages and the cached public pages. */
function refreshListing(slug: string) {
  revalidatePath("/host");
  revalidatePath(`/host/homestays/${slug}`);
  revalidatePath("/homestays");
  revalidatePath(`/homestays/${slug}`);
  revalidateTag(`homestay:${slug}`);
}

// --- create / edit --------
export async function saveHomestayAction(input: unknown, slug?: unknown): Promise<SaveResult> {
  const parsed = homestaySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Please check the form and try again." };

  let target: string | null = null;
  if (slug !== undefined) {
    const s = slugSchema.safeParse(slug);
    if (!s.success) return { ok: false, message: "Invalid listing." };
    target = s.data;
  }

  const v = parsed.data;
  // `host`, `slug` and `is_active` are never sent: Django decides them
  const body = {
    title: v.title,
    district: v.district,
    village: v.village,
    description: v.description,
    price_per_night: Number(v.price_per_night),
    max_guests: Number(v.max_guests),
    amenities: parseAmenities(v.amenities),
  };

  try {
    const saved = target
      ? await api<HostHomestay>(`/host/homestays/${target}/`, { method: "PATCH", auth: true, body })
      : await api<HostHomestay>("/host/homestays/", { method: "POST", auth: true, body });
    refreshListing(saved.slug);
    return { ok: true, slug: saved.slug };
  } catch (error) {
    return {
      ok: false,
      message: describeError(error, "Could not save the listing. Please try again."),
      fieldErrors: error instanceof ApiError ? error.fieldErrors : undefined,
    };
  }
}

// --- visibility -------

export async function setActiveAction(slug: unknown, active: unknown): Promise<Result> {
  const s = slugSchema.safeParse(slug);
  if (!s.success || typeof active !== "boolean") return { ok: false, message: "Invalid request." };

  try {
    if (active) {
      await api(`/host/homestays/${s.data}/`, { method: "PATCH", auth: true, body: { is_active: true } });
    } else {
      // DELETE deactivates; bookings and reviews stay in the database
      await api(`/host/homestays/${s.data}/`, { method: "DELETE", auth: true });
    }
    refreshListing(s.data);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: describeError(error, "Could not change the listing.") };
  }
}

// --- photos -------

export async function uploadImageAction(formData: FormData): Promise<Result> {
  const s = slugSchema.safeParse(formData.get("slug"));
  const file = formData.get("image");
  const caption = String(formData.get("caption") ?? "").trim().slice(0, 200);

  if (!s.success) return { ok: false, message: "Invalid listing." };
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a photo to upload." };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, message: "Photo must be 5 MB or smaller." };

  const body = new FormData(); // only the fields Django expects
  body.set("image", file, file.name);
  if (caption) body.set("caption", caption);

  try {
    await api(`/host/homestays/${s.data}/images/`, { method: "POST", auth: true, body });
    refreshListing(s.data);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: describeError(error, "Could not upload the photo.") };
  }
}

export async function deleteImageAction(slug: unknown, imageId: unknown): Promise<Result> {
  const s = slugSchema.safeParse(slug);
  const id = idSchema.safeParse(imageId);
  if (!s.success || !id.success) return { ok: false, message: "Invalid request." };

  try {
    await api(`/host/homestays/${s.data}/images/${id.data}/`, { method: "DELETE", auth: true });
    refreshListing(s.data);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: describeError(error, "Could not delete the photo.") };
  }
}

/** The lowest `order` is the cover. Renumber the photos with the chosen one first. */
export async function makeCoverAction(slug: unknown, imageId: unknown): Promise<Result> {
  const s = slugSchema.safeParse(slug);
  const id = idSchema.safeParse(imageId);
  if (!s.success || !id.success) return { ok: false, message: "Invalid request." };

  try {
    const stay = await api<HostHomestay>(`/host/homestays/${s.data}/`, { auth: true });
    const chosen = stay.images.find((img) => img.id === id.data);
    if (!chosen) return { ok: false, message: "Photo not found." };

    const ordered = [chosen, ...stay.images.filter((img) => img.id !== id.data)];
    for (const [index, img] of ordered.entries()) {
      if (img.order !== index) {
        await api(`/host/homestays/${s.data}/images/${img.id}/`, {
          method: "PATCH",
          auth: true,
          body: { order: index },
        });
      }
    }
    refreshListing(s.data);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: describeError(error, "Could not change the cover photo.") };
  }
}

// --- blocked dates ----

const blockSchema = z.object({
  slug: slugSchema,
  from: dateSchema,
  to: z.union([dateSchema, z.literal("")]),
  reason: z.string().max(200),
});

export async function blockDatesAction(input: unknown): Promise<Result> {
  const parsed = blockSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Choose a valid date." };

  const { slug, from, to, reason } = parsed.data;
  const dates = expandRange(from, to || from);
  if (!dates) return { ok: false, message: "Choose a range that ends after it starts, up to 62 days." };

  try {
    // All or nothing: Django refuses the whole request if one night already has a booking
    await api(`/host/homestays/${slug}/blocked-dates/`, {
      method: "POST",
      auth: true,
      body: { dates, reason: reason.trim() },
    });
    revalidatePath(`/host/homestays/${slug}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: describeError(error, "Could not block those dates.") };
  }
}

export async function unblockDateAction(slug: unknown, date: unknown): Promise<Result> {
  const s = slugSchema.safeParse(slug);
  const d = dateSchema.safeParse(date);
  if (!s.success || !d.success) return { ok: false, message: "Invalid request." };

  try {
    await api(`/host/homestays/${s.data}/blocked-dates/`, {
      method: "DELETE",
      auth: true,
      query: { date: d.data },
    });
    revalidatePath(`/host/homestays/${s.data}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: describeError(error, "Could not unblock that date.") };
  }
}