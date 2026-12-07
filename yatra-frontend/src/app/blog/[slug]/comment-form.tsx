"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { inputClass, labelClass } from "@/components/styles";
import { commentSchema, type CommentValues } from "@/lib/schemas";
import { addCommentAction } from "./actions";

export function CommentForm({ slug }: { slug: string }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CommentValues>({ resolver: zodResolver(commentSchema), defaultValues: { body: "" } });

  async function onSubmit(values: CommentValues) {
    setServerError(null);
    setNotice(null);
    try {
      const res = await addCommentAction(slug, values);
      if (!res.ok) {
        setServerError(res.message);
        return;
      }
      reset();
      setNotice(res.message);
    } catch {
      setServerError("Could not post your comment. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
      {notice && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
          Thanks! {notice} It will appear here once a moderator approves it.
        </p>
      )}
      {serverError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{serverError}</p>
      )}
      <div>
        <label htmlFor="comment-body" className={labelClass}>Add a comment</label>
        <textarea
          id="comment-body"
          rows={4}
          className={inputClass}
          {...register("body")}
        />
        {errors.body && <p className="mt-1 text-sm text-red-700">{errors.body.message}</p>}
      </div>
      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {isSubmitting ? "Posting…" : "Post comment"}
      </button>
    </form>
  );
}