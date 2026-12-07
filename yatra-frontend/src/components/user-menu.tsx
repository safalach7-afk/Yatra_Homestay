"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Role } from "@/lib/types";

type Props = { username: string; role: Role; avatarUrl: string | null; adminHref: string | null };

const itemClass =
  "block w-full rounded-lg px-3 py-2 text-left text-sm text-stone-700 hover:bg-stone-100 focus-visible:bg-stone-100 focus-visible:outline-none";

export function UserMenu({ username, role, avatarUrl, adminHref }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function logout() {
    startTransition(async () => {
      await fetch("/api/auth/logout", { method: "POST" });
      setOpen(false);
      router.replace("/");
      router.refresh();
    });
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full border border-stone-200 bg-white py-1 pl-1 pr-3 text-sm hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-emerald-600"
      >
        {avatarUrl ? (
          <div className="relative h-7 w-7 overflow-hidden rounded-full">
            <Image src={avatarUrl} alt={username} fill sizes="28px" className="object-cover" />
          </div>
        ) : (
          <span
            aria-hidden
            className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-700 text-xs font-semibold uppercase text-white"
          >
            {username.charAt(0) || "?"}
          </span>
        )}
        <span className="hidden max-w-32 truncate font-medium sm:inline">{username}</span>
        <svg aria-hidden viewBox="0 0 20 20" className={`h-4 w-4 text-stone-500 transition ${open ? "rotate-180" : ""}`} fill="currentColor">
          <path d="M5.5 7.5 10 12l4.5-4.5-1.1-1.1L10 9.8 6.6 6.4z" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-stone-200 bg-white p-1 shadow-lg"
        >
          <div className="border-b border-stone-100 px-3 py-2">
            <p className="truncate text-sm font-semibold">{username}</p>
            <p className="text-xs capitalize text-stone-500">{role} account</p>
          </div>
          <div className="py-1">
            {role === "guest" && (
              <Link role="menuitem" href="/dashboard" onClick={() => setOpen(false)} className={itemClass}>
                My bookings
              </Link>
            )}
            {role === "host" && (
              <>
                <Link role="menuitem" href="/host" onClick={() => setOpen(false)} className={itemClass}>
                  My listings
                </Link>
                <Link role="menuitem" href="/host/bookings" onClick={() => setOpen(false)} className={itemClass}>
                  Booking requests
                </Link>
              </>
            )}
            {role === "staff" && adminHref && (
              <a role="menuitem" href={adminHref} className={itemClass}>
                Django admin
              </a>
            )}
          </div>
          <div className="border-t border-stone-100 pt-1">
            <button
              role="menuitem"
              onClick={logout}
              disabled={pending}
              className={`${itemClass} text-red-700 disabled:opacity-50`}
            >
              {pending ? "Logging out…" : "Log out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}