import Link from "next/link";
import { Pagination } from "@/components/pagination";
import { ApiError } from "@/lib/api";
import { todayInNepal } from "@/lib/format";
import { getBlockedDates, getHostHomestay } from "@/lib/host";
import { first, toRecord, type SP } from "@/lib/search-params";
import { requireRole } from "@/lib/session";
import { PAGE_SIZE } from "@/lib/stays";
import { ActiveToggle } from "../../active-toggle";
import { BlockedDates } from "../../blocked-dates";
import { HomestayForm } from "../../homestay-form";
import { PhotoManager } from "../../photo-manager";

export const metadata = { title: "Manage listing" };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };

function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="rounded-xl border border-stone-200 bg-white p-6">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default async function ManageListing({ params, searchParams }: Props) {
  await requireRole("host");
  const { slug } = await params;
  const sp = await searchParams;
  const blockedPage = Math.max(1, Number(first(sp, "bpage")) || 1);

  const stay = await getHostHomestay(slug); // 404 for another host's listing
  const blocked = await getBlockedDates(slug, blockedPage).catch((error) => {
    if (error instanceof ApiError && error.status === 404) return null; // page number too high
    throw error;
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold">{stay.title}</h1>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              stay.is_active ? "bg-emerald-100 text-emerald-900" : "bg-stone-200 text-stone-700"
            }`}
          >
            {stay.is_active ? "Visible" : "Hidden"}
          </span>
        </div>
        {stay.is_active && (
          <Link href={`/homestays/${stay.slug}`} className="mt-1 inline-block text-sm text-emerald-700 hover:underline">
            View public page
          </Link>
        )}
      </div>

      {first(sp, "created") && (
        <p role="status" className="rounded-lg bg-emerald-50 p-4 text-emerald-900">
          Listing created. Add some photos below so travellers can see your home.
        </p>
      )}

      <Section title="Details">
        <HomestayForm
          slug={stay.slug}
          initial={{
            title: stay.title,
            district: stay.district,
            village: stay.village,
            description: stay.description,
            price_per_night: String(stay.price_per_night),
            max_guests: String(stay.max_guests),
            amenities: stay.amenities.join(", "),
          }}
        />
      </Section>

      <Section title="Photos">
        <PhotoManager slug={stay.slug} images={stay.images} />
      </Section>

      <Section title="Blocked dates" id="blocked">
        <p className="mb-4 text-sm text-stone-600">
          Block nights when you can&apos;t host. Nights that already have a pending or confirmed booking can&apos;t be blocked.
        </p>
        <BlockedDates slug={stay.slug} today={todayInNepal()} items={blocked?.results ?? []} />
        <Pagination
          basePath={`/host/homestays/${stay.slug}`}
          params={toRecord(sp, ["bpage", "created"])}
          page={blockedPage}
          totalPages={Math.ceil((blocked?.count ?? 0) / PAGE_SIZE)}
          pageParam="bpage"
          hash="blocked"
        />
      </Section>

      <Section title="Visibility">
        <ActiveToggle slug={stay.slug} active={stay.is_active} />
      </Section>
    </div>
  );
}