import Link from "next/link";
import { PostCard } from "@/app/blog/post-card";
import { DateRangeFields } from "@/components/date-range-fields";
import { HomestayCard } from "@/components/homestay-card";
import { inputClass, labelClass } from "@/components/styles";
import { getPosts } from "@/lib/blog";
import { todayInNepal } from "@/lib/format";
import { getSession } from "@/lib/session";
import { getHomestays } from "@/lib/stays";

const STEPS = [
  {
    title: "Search",
    text: "Filter by district, price, guests and dates. Only homestays that are free for your nights are shown.",
  },
  {
    title: "Request",
    text: "See the exact price for your dates, then send a request. You won't be charged online.",
  },
  {
    title: "Stay",
    text: "Your host confirms, and you arrive to a family meal and a view you won't forget.",
  },
];

export default async function Home() {
  const today = todayInNepal();
  const [session, stays, posts] = await Promise.all([
    getSession(),
    getHomestays({ page: 1 }).catch(() => null),
    getPosts({ page: 1 }).catch(() => null),
  ]);

  const latest = stays?.results.slice(0, 6) ?? [];
  const districts = Array.from(
    new Set(stays?.results.map((s) => s.district) ?? [])
  ).slice(0, 8);
  const latestPosts = posts?.results.slice(0, 3) ?? [];

  const cta =
    session?.role === "guest"
      ? { href: "/dashboard", label: "My bookings" }
      : session?.role === "host"
      ? { href: "/host", label: "Host dashboard" }
      : session
      ? null
      : { href: "/login", label: "Log in" };

  return (
    <div className="space-y-16">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-700 px-6 pb-16 pt-14 text-white sm:px-12 sm:pb-24 sm:pt-20">
        <div
          aria-hidden
          className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-amber-300/20 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-emerald-300/10 blur-3xl"
        />
        <svg
          aria-hidden
          viewBox="0 0 1200 200"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-28 w-full text-emerald-950/40"
          fill="currentColor"
        >
          <path d="M0 200V140L180 60l120 70L460 30l180 120 160-70 160 60 140-70 100 50v110Z" />
        </svg>

        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <p className="text-sm font-medium uppercase tracking-widest text-emerald-200">
            Homestays across Nepal
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
            Stay with a family, not in a hotel.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-emerald-50/90">
            Book a room in a village home, share a meal at the family table and
            wake up to the mountains.
          </p>
        </div>

        <form
          action="/homestays"
          method="get"
          className="relative z-10 mx-auto mt-10 grid max-w-4xl gap-3 rounded-2xl bg-white p-4 text-stone-900 shadow-xl sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_0.7fr_auto]"
        >
          <div>
            <label htmlFor="home-district" className={labelClass}>
              Where
            </label>
            <input
              id="home-district"
              name="district"
              list="home-districts"
              placeholder="District, e.g. Kaski"
              className={inputClass}
            />
            <datalist id="home-districts">
              {districts.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>
          <DateRangeFields today={today} idPrefix="home" />
          <div>
            <label htmlFor="home-guests" className={labelClass}>
              Guests
            </label>
            <input
              id="home-guests"
              name="guests"
              type="number"
              min={1}
              placeholder="2"
              className={inputClass}
            />
          </div>
          <div className="flex items-end sm:col-span-2 lg:col-span-1">
            <button
              type="submit"
              className="w-full rounded-lg bg-emerald-700 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-800"
            >
              Search
            </button>
          </div>
        </form>
      </section>

      {/* Districts */}
      {districts.length > 0 && (
        <section aria-labelledby="districts-heading">
          <h2 id="districts-heading" className="text-2xl font-bold">
            Explore by district
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {districts.map((d) => (
              <Link
                key={d}
                href={`/homestays?district=${encodeURIComponent(d)}`}
                className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium hover:border-emerald-600 hover:text-emerald-800"
              >
                {d}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Latest stays */}
      <section aria-labelledby="stays-heading">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="stays-heading" className="text-2xl font-bold">
            Latest homestays
          </h2>
          <Link
            href="/homestays"
            className="text-sm font-medium text-emerald-700 hover:underline"
          >
            {stays ? `View all ${stays.count} →` : "Browse all →"}
          </Link>
        </div>

        {!stays ? (
          <p className="mt-4 rounded-lg border border-dashed border-stone-300 p-8 text-center text-stone-600">
            Homestays can&apos;t be loaded right now. Please try again in a moment.
          </p>
        ) : latest.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-stone-300 p-8 text-center text-stone-600">
            No homestays yet. Check back soon.
          </p>
        ) : (
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((stay) => (
              <HomestayCard key={stay.id} stay={stay} />
            ))}
          </div>
        )}
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-2xl font-bold">
          How it works
        </h2>
        <ol className="mt-5 grid gap-5 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="rounded-2xl border border-stone-200 bg-white p-6"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 font-semibold text-emerald-800">
                {i + 1}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-stone-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Blog */}
      {latestPosts.length > 0 && (
        <section aria-labelledby="blog-heading">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="blog-heading" className="text-2xl font-bold">
              From the travel blog
            </h2>
            <Link
              href="/blog"
              className="text-sm font-medium text-emerald-700 hover:underline"
            >
              All posts →
            </Link>
          </div>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latestPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      )}

      {/* Closing banner */}
      <section className="rounded-3xl bg-emerald-50 px-6 py-12 text-center">
        <h2 className="text-2xl font-bold">Ready for your next trip?</h2>
        <p className="mx-auto mt-2 max-w-md text-stone-700">
          {session
            ? "Find a village home that fits your dates."
            : "Log in to request a booking. Accounts are created by our team."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/homestays"
            className="rounded-lg bg-emerald-700 px-5 py-2.5 font-medium text-white hover:bg-emerald-800"
          >
            Browse homestays
          </Link>
          {cta && (
            <Link
              href={cta.href}
              className="rounded-lg border border-stone-300 bg-white px-5 py-2.5 font-medium hover:bg-stone-100"
            >
              {cta.label}
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}