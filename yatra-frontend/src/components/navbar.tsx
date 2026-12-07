import Link from "next/link";
import { adminUrl } from "@/lib/api";
import { getMe, getSession } from "@/lib/session";
import { NavLink } from "./nav-link";
import { UserMenu } from "./user-menu";

export async function Navbar() {
  const session = await getSession();
  const me = session ? await getMe().catch(() => null) : null;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-3">
        <Link
          href="/"
          className="mr-3 flex items-center gap-2 rounded-lg font-bold text-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <path d="M3 19 9.5 7l3.5 6 2-3L21 19H3Z" />
            </svg>
          </span>
          <span className="hidden text-lg sm:inline">Yatra Homestays</span>
        </Link>

        <NavLink href="/homestays">Stays</NavLink>
        <NavLink href="/blog">Blog</NavLink>

        <div className="ml-auto">
          {session ? (
            <UserMenu
              username={session.username}
              role={session.role}
              avatarUrl={me?.avatar ?? null}
              adminHref={session.role === "staff" ? adminUrl() : null}
            />
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              Log in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}