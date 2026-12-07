import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="text-6xl font-bold text-emerald-700">404</p>
      <h1 className="mt-4 text-2xl font-bold">We couldn&apos;t find that page</h1>
      <p className="mx-auto mt-2 max-w-md text-stone-600">
        The link may be old, or the homestay may have been hidden by its host.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/homestays" className="rounded-lg bg-emerald-700 px-5 py-2.5 font-medium text-white hover:bg-emerald-800">
          Browse homestays
        </Link>
        <Link href="/" className="rounded-lg border border-stone-300 px-5 py-2.5 font-medium hover:bg-stone-100">
          Go home
        </Link>
      </div>
    </div>
  );
}