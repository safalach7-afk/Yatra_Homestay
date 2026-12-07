import Image from "next/image";
import Link from "next/link";
import { formatNpr } from "@/lib/format";
import type { HomestaySummary } from "@/lib/types";
import { Rating } from "./rating";

export function HomestayCard({ stay, carry = "" }: { stay: HomestaySummary; carry?: string }) {
  return (
    <Link
      href={`/homestays/${stay.slug}${carry ? `?${carry}` : ""}`}
      className="group block overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:shadow-md"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-stone-200">
        {stay.cover_image ? (
          <Image
            src={stay.cover_image}
            alt={stay.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-stone-500">No photo yet</div>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-semibold leading-snug">{stay.title}</h2>
          <Rating value={stay.avg_rating} count={stay.review_count} />
        </div>
        <p className="mt-1 text-sm text-stone-600">{stay.village}, {stay.district}</p>
        <p className="mt-3 text-sm">
          <span className="font-semibold">{formatNpr(stay.price_per_night)}</span>
          <span className="text-stone-500"> / night · up to {stay.max_guests} guests</span>
        </p>
      </div>
    </Link>
  );
}