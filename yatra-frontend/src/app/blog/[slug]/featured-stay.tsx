import Image from "next/image";
import Link from "next/link";
import { formatNpr } from "@/lib/format";
import type { FeaturedStay } from "@/lib/types";

export function FeaturedStayCard({ stay }: { stay: FeaturedStay }) {
  return (
    <aside aria-label="Featured stay" className="rounded-xl border border-stone-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Featured stay</p>
      <Link href={`/homestays/${stay.slug}`} className="group mt-3 flex gap-4">
        <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-lg bg-stone-200">
          {stay.cover_image && (
            <Image src={stay.cover_image} alt="" fill sizes="128px" className="object-cover" />
          )}
        </div>
        <div>
          <p className="font-semibold group-hover:underline">{stay.title}</p>
          <p className="text-sm text-stone-600">{stay.village}, {stay.district}</p>
          <p className="mt-1 text-sm">
            <span className="font-semibold">{formatNpr(stay.price_per_night)}</span>
            <span className="text-stone-500"> / night</span>
          </p>
          <span className="mt-1 inline-block text-sm font-medium text-emerald-700">View this stay →</span>
        </div>
      </Link>
    </aside>
  );
}