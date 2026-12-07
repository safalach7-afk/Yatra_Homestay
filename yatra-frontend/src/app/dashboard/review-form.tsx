"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { inputClass, labelClass } from "@/components/styles";
import { reviewSchema, type ReviewValues } from "@/lib/schemas";
import { reviewBookingAction } from "./actions";

const LABELS = ["", "1 – Poor", "2 – Fair", "3 – Good", "4 – Very good", "5 – Excellent"];

export function ReviewForm({ id, slug }: { id: number; slug: string }) {
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: "", comment: "" },
  });

  async function onSubmit(values: ReviewValues) {
    setServerError(null);
    try {
      const res = await reviewBookingAction({
        id,
        slug,
        rating: Number(values.rating),
        comment: values.comment,
      });
      if (!res.ok) setServerError(res.message);
      // On success the list refreshes and this booking no longer offers a review
    } catch {
      setServerError("Could not save your review.");
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800"
      >
        Leave a review
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 rounded-lg bg-stone-50 p-4" noValidate>
      {serverError && (
        <p role="alert" className="rounded bg-red-50 p-2 text-sm text-red-800">{serverError}</p>
      )}
      <div>
        <label htmlFor={`rating-${id}`} className={labelClass}>Rating</label>
        <select id={`rating-${id}`} className={inputClass} {...register("rating")}>
          <option value="">Choose…</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>{LABELS[n]}</option>
          ))}
        </select>
        {errors.rating && <p className="mt-1 text-sm text-red-700">{errors.rating.message}</p>}
      </div>
      <div>
        <label htmlFor={`comment-${id}`} className={labelClass}>Comment (optional)</label>
        <textarea id={`comment-${id}`} rows={3} className={inputClass} {...register("comment")} />
        {errors.comment && <p className="mt-1 text-sm text-red-700">{errors.comment.message}</p>}
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-emerald-700 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {isSubmitting ? "Saving…" : "Submit review"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-200"
        >
          Close
        </button>
      </div>
    </form>
  );
}