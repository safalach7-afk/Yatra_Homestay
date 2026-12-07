import type { Metadata } from "next";
import { Pagination } from "@/components/pagination";
import { Rating } from "@/components/rating";
import { formatDate, todayInNepal } from "@/lib/format";
import { first, toRecord, type SP } from "@/lib/search-params";
import { getSession } from "@/lib/session";
import { getAvailability, getHomestay, getReviews, PAGE_SIZE } from "@/lib/stays";
import { AvailabilityCalendar } from "./availability-calendar";
import { BookingWidget } from "./booking-widget";
import { Gallery } from "./gallery";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SP>;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const stay = await getHomestay(slug); // shares the request with the page below
  const description = stay.description.slice(0, 160);
  return {
    title: `${stay.title} in ${stay.village}, ${stay.district}`,
    description,
    openGraph: {
      title: stay.title,
      description,
      images: stay.images[0] ? [stay.images[0].image] : undefined,
    },
  };
}

export default async function HomestayPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const stay = await getHomestay(slug);

  const today = todayInNepal();
  const reviewPage = Math.max(1, Number(first(sp, "rpage")) || 1);

  const [session, availability, reviews] = await Promise.all([
    getSession(),
    getAvailability(slug, today.slice(0, 7)),
    getReviews(slug, reviewPage).catch(() => null), // a bad ?rpage= just shows no reviews
  ]);

  const checkIn = first(sp, "check_in");
  const checkOut = first(sp, "check_out");
  const guests = Math.min(Math.max(Number(first(sp, "guests")) || 1, 1), stay.max_guests);

  return (
    <article className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-8 lg:col-span-2">
        <Gallery images={stay.images} title={stay.title} />

        <header>
          <h1 className="text-3xl font-bold">{stay.title}</h1>
          <p className="mt-1 text-stone-600">
            {stay.village}, {stay.district} · up to {stay.max_guests} guests
          </p>
          <div className="mt-2 flex items-center gap-3">
            <Rating value={stay.avg_rating} count={stay.review_count} />
            <span className="text-sm text-stone-500">Hosted by {stay.host_name}</span>
          </div>
        </header>

        <section>
          <h2 className="text-xl font-semibold">About this stay</h2>
          <p className="mt-2 whitespace-pre-line text-stone-700">{stay.description}</p>
        </section>

        {stay.amenities.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold">Amenities</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {stay.amenities.map((a) => (
                <li key={a} className="rounded-full bg-emerald-50 px-3 py-1 text-sm capitalize text-emerald-900">
                  {a}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className="text-xl font-semibold">Availability</h2>
          <div className="mt-3">
            <AvailabilityCalendar
              slug={stay.slug}
              today={today}
              initialUnavailable={availability.unavailable_dates}
            />
          </div>
        </section>

        <section id="reviews">
          <h2 className="text-xl font-semibold">
            Reviews{stay.review_count > 0 && ` (${stay.review_count})`}
          </h2>
          {!reviews || reviews.results.length === 0 ? (
            <p className="mt-3 text-stone-600">No reviews yet. Reviews appear after a guest completes a stay.</p>
          ) : (
            <>
              <ul className="mt-4 space-y-5">
                {reviews.results.map((r) => (
                  <li key={r.id} className="border-b border-stone-200 pb-5 last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{r.guest_name}</span>
                      <span aria-label={`${r.rating} out of 5`} className="text-amber-500">
                        {"★".repeat(r.rating)}
                        <span className="text-stone-300">{"★".repeat(5 - r.rating)}</span>
                      </span>
                      <span className="text-sm text-stone-500">{formatDate(r.created_at)}</span>
                    </div>
                    {r.comment && <p className="mt-1 text-stone-700">{r.comment}</p>}
                  </li>
                ))}
              </ul>
              <Pagination
                basePath={`/homestays/${stay.slug}`}
                params={toRecord(sp, ["rpage"])}
                page={reviewPage}
                totalPages={Math.ceil(reviews.count / PAGE_SIZE)}
                pageParam="rpage"
                hash="reviews"
              />
            </>
          )}
        </section>
      </div>

      <aside className="self-start lg:sticky lg:top-6">
        <BookingWidget
          slug={stay.slug}
          maxGuests={stay.max_guests}
          today={today}
          role={session?.role ?? null}
          initial={{
            check_in: DATE_RE.test(checkIn) ? checkIn : "",
            check_out: DATE_RE.test(checkOut) ? checkOut : "",
            guests,
          }}
        />
      </aside>
    </article>
  );
}