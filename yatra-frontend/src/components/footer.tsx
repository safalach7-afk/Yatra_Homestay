import Link from "next/link";
import { getSession } from "@/lib/session";

const linkClass = "text-stone-400 hover:text-white";

export async function Footer() {
  const session = await getSession();
  const account =
    session?.role === "guest"
      ? { href: "/dashboard", label: "My bookings" }
      : session?.role === "host"
        ? { href: "/host", label: "Host dashboard" }
        : session
          ? null
          : { href: "/login", label: "Log in" };

  return (
    <footer className="mt-8 bg-stone-900 text-stone-300">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-white">Yatra Homestays</p>
          <p className="mt-3 max-w-xs text-sm text-stone-400">
            Family-run homestays in the villages of Nepal, and stories from the trail.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-stone-200">Explore</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/homestays" className={linkClass}>Browse homestays</Link></li>
            <li><Link href="/blog" className={linkClass}>Travel blog</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-stone-200">Account</p>
          <ul className="mt-3 space-y-2 text-sm">
            {account && <li><Link href={account.href} className={linkClass}>{account.label}</Link></li>}
            <li className="text-stone-400">Accounts are created by our team.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-stone-800 py-5 text-center text-xs text-stone-500">
        © {new Date().getFullYear()} Yatra Homestays · Made in Nepal
      </div>
    </footer>
  );
}