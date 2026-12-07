"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { inputClass, labelClass } from "@/components/styles";
import type { HomestayImage } from "@/lib/types";
import { deleteImageAction, makeCoverAction, uploadImageAction } from "./actions";

const MAX_IMAGES = 10;
const MAX_BYTES = 5 * 1024 * 1024;

type Result = { ok: true } | { ok: false; message: string };

export function PhotoManager({ slug, images }: { slug: string; images: HomestayImage[] }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(task: () => Promise<Result>, fallback: string, after?: () => void) {
    setError(null);
    startTransition(async () => {
      try {
        const res = await task();
        if (!res.ok) setError(res.message);
        else after?.();
      } catch {
        setError(fallback);
      }
    });
  }

  function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const file = data.get("image");

    if (!(file instanceof File) || file.size === 0) return setError("Choose a photo first.");
    if (!file.type.startsWith("image/")) return setError("That file is not an image.");
    if (file.size > MAX_BYTES) return setError("Photo must be 5 MB or smaller.");

    data.set("slug", slug);
    run(() => uploadImageAction(data), "Upload failed. Please try again.", () => form.reset());
  }

  const full = images.length >= MAX_IMAGES;

  return (
    <div>
      <p className="text-sm text-stone-600">
        {images.length} of {MAX_IMAGES} photos. The first photo is the cover shown in search results.
      </p>

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>
      )}

      {images.length > 0 && (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img, i) => (
            <li key={img.id} className="overflow-hidden rounded-lg border border-stone-200 bg-white">
              <div className="relative aspect-[4/3] bg-stone-200">
                <Image
                  src={img.image}
                  alt={img.caption || `Photo ${i + 1}`}
                  fill
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 100vw"
                  className="object-cover"
                />
                {i === 0 && (
                  <span className="absolute left-2 top-2 rounded bg-emerald-700 px-2 py-0.5 text-xs font-medium text-white">
                    Cover
                  </span>
                )}
              </div>
              <div className="p-3 text-sm">
                <p className="truncate text-stone-600">{img.caption || "No caption"}</p>
                <div className="mt-2 flex gap-2">
                  {i > 0 && (
                    <button
                      disabled={pending}
                      onClick={() => run(() => makeCoverAction(slug, img.id), "Could not change the cover.")}
                      className="rounded border border-stone-300 px-2.5 py-1 hover:bg-stone-100 disabled:opacity-50"
                    >
                      Make cover
                    </button>
                  )}
                  <button
                    disabled={pending}
                    onClick={() => {
                      if (!window.confirm("Delete this photo?")) return;
                      run(() => deleteImageAction(slug, img.id), "Could not delete the photo.");
                    }}
                    className="rounded border border-red-300 px-2.5 py-1 text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {full ? (
        <p className="mt-4 text-sm text-stone-600">
          You have reached the limit of {MAX_IMAGES} photos. Delete one to add another.
        </p>
      ) : (
        <form onSubmit={upload} className="mt-4 grid gap-3 rounded-lg bg-stone-50 p-4 sm:grid-cols-3">
          <div>
            <label htmlFor="photo" className={labelClass}>Photo (JPG or PNG, up to 5 MB)</label>
            <input id="photo" name="image" type="file" accept="image/*" className={`${inputClass} bg-white`} />
          </div>
          <div>
            <label htmlFor="caption" className={labelClass}>Caption (optional)</label>
            <input id="caption" name="caption" maxLength={200} className={inputClass} />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {pending ? "Working…" : "Upload photo"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}