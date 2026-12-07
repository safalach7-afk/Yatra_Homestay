import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DateRangeFields } from "@/components/date-range-fields";
import { HomestayCard } from "@/components/homestay-card";
import { Pagination } from "@/components/pagination";
import { inputClass, labelClass } from "@/components/styles";
import { ApiError } from "@/lib/api";
import { todayInNepal } from "@/lib/format";
import { first, toRecord, type SP } from "@/lib/search-params";
import { getHomestays, PAGE_SIZE } from "@/lib/stays";
import Link from "next/link";

import type { HomestaySummary, Paginated } from "@/lib/types";

type Props = { searchParams: Promise<SP> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const district = first(await searchParams, "district");
  return {
    title: district ? `Homestays in ${district}` : "Homestays in Nepali villages",
    description: "Browse family-run homestays across Nepal, filter by district, price and dates.",
  };
}

export default async function HomestaysPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = Math.max(1, Number(first(sp, "page")) || 1);
  const today = todayInNepal();

  let data: Paginated<HomestaySummary> | null = null;
  let error: string | null = null;
  try {
    data = await getHomestays({
      search: first(sp, "q"),
      district: first(sp, "district"),
      min_price: first(sp, "min_price"),
      max_price: first(sp, "max_price"),
      guests: first(sp, "guests"),
      check_in: first(sp, "check_in"),
      check_out: first(sp, "check_out"),
      ordering: first(sp, "ordering"),
      page,
    });
  } catch (e) {
    if (e instanceof ApiError && e.status === 400) error = e.message; // e.g. bad dates
    else if (e instanceof ApiError && e.status === 404) notFound(); // page number too high
    else throw e;
  }

  // The searched dates and guests follow the user to the detail page
  const carry = new URLSearchParams(
    Object.fromEntries(
      ["check_in", "check_out", "guests"].map((k) => [k, first(sp, k)]).filter(([, v]) => v),
    ),
  ).toString();

  return (
    <div>
      <h1 className="text-3xl font-bold">Find a homestay</h1>

      <form
        action="/homestays"
        method="get"
        className="mt-6 grid gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="sm:col-span-2">
          <label htmlFor="q" className={labelClass}>Search</label>
          <input id="q" name="q" defaultValue={first(sp, "q")} placeholder="Village, title or keyword" className={inputClass} />
        </div>
        <div>
          <label htmlFor="district" className={labelClass}>District</label>
          <input id="district" name="district" defaultValue={first(sp, "district")} placeholder="e.g. Kaski" className={inputClass} />
        </div>
        <div>
          <label htmlFor="guests" className={labelClass}>Guests</label>
          <input id="guests" name="guests" type="number" min={1} defaultValue={first(sp, "guests")} className={inputClass} />
        </div>
        <DateRangeFields
          today={today}
          idPrefix="filter"
          defaultCheckIn={first(sp, "check_in")}
          defaultCheckOut={first(sp, "check_out")}
        />
        <div>
          <label htmlFor="min_price" className={labelClass}>Min price (NPR)</label>
          <input id="min_price" name="min_price" type="number" min={0} defaultValue={first(sp, "min_price")} className={inputClass} />
        </div>
        <div>
          <label htmlFor="max_price" className={labelClass}>Max price (NPR)</label>
          <input id="max_price" name="max_price" type="number" min={0} defaultValue={first(sp, "max_price")} className={inputClass} />
        </div>
        <div>
          <label htmlFor="ordering" className={labelClass}>Sort by</label>
          <select id="ordering" name="ordering" defaultValue={first(sp, "ordering")} className={inputClass}>
            <option value="">Newest</option>
            <option value="price_per_night">Price: low to high</option>
            <option value="-price_per_night">Price: high to low</option>
          </select>
        </div>
        <div className="flex items-end justify-end gap-2 sm:col-span-2 lg:col-span-3">
          <Link href="/homestays" className="rounded-lg px-4 py-2 text-sm text-stone-600 hover:bg-stone-100">Reset</Link>
          <button type="submit" className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800">
            Search
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>
      )}

      {data && (
        <>
          <p className="mt-6 text-sm text-stone-600">
            {data.count} {data.count === 1 ? "homestay" : "homestays"} found
          </p>
          {data.results.length === 0 ? (
            <p className="mt-6 rounded-lg border border-dashed border-stone-300 p-10 text-center text-stone-600">
              No homestays match these filters. Try fewer filters or different dates.
            </p>
          ) : (
            <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.results.map((stay) => (
                <HomestayCard key={stay.id} stay={stay} carry={carry} />
              ))}
            </div>
          )}
          <Pagination
            basePath="/homestays"
            params={toRecord(sp, ["page"])}
            page={page}
            totalPages={Math.ceil(data.count / PAGE_SIZE)}
          />
        </>
      )}
    </div>
  );
}
