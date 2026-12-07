"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { inputClass, labelClass } from "@/components/styles";
import { homestaySchema, type HomestayValues } from "@/lib/schemas";
import { saveHomestayAction } from "./actions";

const EMPTY: HomestayValues = {
  title: "",
  district: "",
  village: "",
  description: "",
  price_per_night: "",
  max_guests: "",
  amenities: "",
};

const FIELD_NAMES = ["title", "district", "village", "description", "price_per_night", "max_guests", "amenities"] as const;

function isField(name: string): name is (typeof FIELD_NAMES)[number] {
  return (FIELD_NAMES as readonly string[]).includes(name);
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      {children}
      {error ? (
        <p className="mt-1 text-sm text-red-700">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>
      )}
    </div>
  );
}

/** Pass `slug` and `initial` to edit an existing listing; leave them out to create one. */
export function HomestayForm({ slug, initial }: { slug?: string; initial?: HomestayValues }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<HomestayValues>({
    resolver: zodResolver(homestaySchema),
    defaultValues: initial ?? EMPTY,
  });

  async function onSubmit(values: HomestayValues) {
    setServerError(null);
    setSaved(false);
    try {
      const res = await saveHomestayAction(values, slug);
      if (!res.ok) {
        let matched = false;
        for (const [field, messages] of Object.entries(res.fieldErrors ?? {})) {
          if (isField(field)) {
            setError(field, { message: messages.join(" ") });
            matched = true;
          }
        }
        if (!matched) setServerError(res.message);
        return;
      }
      if (!slug) {
        router.push(`/host/homestays/${res.slug}?created=1`); // add photos next
        return;
      }
      reset(values); // the saved values are the new baseline
      setSaved(true);
    } catch {
      setServerError("Could not save the listing. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{serverError}</p>
      )}

      <Field id="title" label="Title" error={errors.title?.message}>
        <input id="title" className={inputClass} {...register("title")} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="district" label="District" error={errors.district?.message}>
          <input id="district" placeholder="e.g. Kaski" className={inputClass} {...register("district")} />
        </Field>
        <Field id="village" label="Village" error={errors.village?.message}>
          <input id="village" placeholder="e.g. Sarangkot" className={inputClass} {...register("village")} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="price_per_night" label="Price per night (NPR)" error={errors.price_per_night?.message}>
          <input id="price_per_night" inputMode="numeric" className={inputClass} {...register("price_per_night")} />
        </Field>
        <Field id="max_guests" label="Maximum guests" error={errors.max_guests?.message}>
          <input id="max_guests" inputMode="numeric" className={inputClass} {...register("max_guests")} />
        </Field>
      </div>

      <Field
        id="amenities"
        label="Amenities"
        hint="Separate with commas, e.g. wifi, breakfast, hot water (up to 20)"
        error={errors.amenities?.message}
      >
        <input id="amenities" className={inputClass} {...register("amenities")} />
      </Field>

      <Field id="description" label="Description" error={errors.description?.message}>
        <textarea id="description" rows={6} className={inputClass} {...register("description")} />
      </Field>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-emerald-700 px-5 py-2.5 font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {isSubmitting ? "Saving…" : slug ? "Save changes" : "Create listing"}
        </button>
        {saved && !isDirty && (
          <p role="status" className="text-sm text-emerald-700">Saved.</p>
        )}
      </div>
    </form>
  );
}