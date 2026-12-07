"use server";

import { z } from "zod";
import { describeError } from "@/lib/action-error";
import { api } from "@/lib/api";
import { commentSchema } from "@/lib/schemas";

const slugSchema = z.string().regex(/^[a-z0-9-]+$/).max(220);

export async function addCommentAction(
  slug: unknown,
  input: unknown,
): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  const s = slugSchema.safeParse(slug);
  const parsed = commentSchema.safeParse(input);
  if (!s.success) return { ok: false, message: "Invalid post." };
  if (!parsed.success) return { ok: false, message: "Write a comment of up to 2000 characters." };

  try {
    // The user, the post and is_approved are never sent: Django decides them
    const created = await api<{ detail?: string }>(`/posts/${s.data}/comments/`, {
      method: "POST",
      auth: true,
      body: { body: parsed.data.body },
    });
    return {
      ok: true,
      message: created.detail ?? "Your comment is awaiting approval.",
    };
    // No revalidation: a new comment is hidden until staff approve it
  } catch (error) {
    // A 429 carries Django's own "Request was throttled..." text
    return { ok: false, message: describeError(error, "Could not post your comment. Please try again.") };
  }
}