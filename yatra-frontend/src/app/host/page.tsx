import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Pagination } from "@/components/pagination";
import { ApiError } from "@/lib/api";
import { formatNpr } from "@/lib/format";
import { getHostHomestays } from "@/lib/host";
import { first, toRecord, type SP } from "@/lib/search-params";
import { requireRole } from "@/lib/session";
import { PAGE_SIZE } from "@/lib/stays";
import type { HostHomestay, Paginated } from "@/lib/types";

export const metadata = { title: "My listings" };

export default async function HostDashboard({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await requireRole("host");
  const sp = await searchParams;
  const page = Math.max(1, Number(first(sp, "page")) || 1);

  let data: Paginated<HostHomestay>;
  try {
    data = await getHostHomestays(page);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    if (error instanceof ApiError && error.status === 401) redirect("/login?next=/host");
    throw error;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">My listings</h1>
          <p className="mt-1 text-stone-600">Signed in as {session.username}.</p>
        </div>
        <Link
          href="/host/new"
          className="rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800"
        >
          New listing
        </Link>
      </div>

      {data.results.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-stone-300 p-10 text-center text-stone-600">
          <p>You don&apos;t have any listings yet.</p>
          <Link href="/host/new" className="mt-3 inline-block font-medium text-emerald-700 hover:underline">
            Create your first listing
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {data.results.map((stay) => (
            <li
              key={stay.id}
              className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white sm:flex-row"
            >
              <div className="relative h-44 bg-stone-200 sm:h-auto sm:w-56 sm:shrink-0">
                {stay.images[0] ? (
                  <Image
                    src={stay.images[0].image}
                    alt={stay.title}
                    fill
                    sizes="(min-width: 640px) 224px, 100vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-stone-500">No photo yet</div>
                )}
              </div>
              <div className="flex-1 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="text-lg font-semibold">{stay.title}</h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      stay.is_active ? "bg-emerald-100 text-emerald-900" : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    {stay.is_active ? "Visible" : "Hidden"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-stone-600">
                  {stay.village}, {stay.district} · up to {stay.max_guests} guests
                </p>
                <p className="mt-1 text-sm font-medium">{formatNpr(stay.price_per_night)} / night</p>
                <div className="mt-4 flex flex-wrap gap-2 text-sm">
                  <Link
                    href={`/host/homestays/${stay.slug}`}
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 font-medium text-white hover:bg-emerald-800"
                  >
                    Manage
                  </Link>
                  {stay.is_active && (
                    <Link
                      href={`/homestays/${stay.slug}`}
                      className="rounded-lg border border-stone-300 px-3 py-1.5 hover:bg-stone-100"
                    >
                      View public page
                    </Link>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pagination
        basePath="/host"
        params={toRecord(sp, ["page"])}
        page={page}
        totalPages={Math.ceil(data.count / PAGE_SIZE)}
      />
    </div>
  );
}