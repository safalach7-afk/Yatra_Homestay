"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

function Bar() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);
  const active = useRef(false);
  const timers = useRef<{
    tick?: ReturnType<typeof setInterval>;
    fail?: ReturnType<typeof setTimeout>;
    hide?: ReturnType<typeof setTimeout>;
  }>({});

  const clearTimers = useCallback(() => {
    clearInterval(timers.current.tick);
    clearTimeout(timers.current.fail);
    clearTimeout(timers.current.hide);
  }, []);

  const finish = useCallback(() => {
    clearTimers();
    active.current = false;
    setWidth(100);
    timers.current.hide = setTimeout(() => {
      setVisible(false);
      setWidth(0);
    }, 250);
  }, [clearTimers]);

  const start = useCallback(() => {
    clearTimers();
    active.current = true;
    setVisible(true);
    setWidth(8);
    // Creep towards 90% and wait for the page to arrive
    timers.current.tick = setInterval(() => setWidth((w) => w + (90 - w) * 0.1), 200);
    timers.current.fail = setTimeout(finish, 15000); // never get stuck
  }, [clearTimers, finish]);

  // Start on any click on an internal link. Capture phase, because Next's own
  // link handler calls preventDefault() before a normal listener would run.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.("a");
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    }
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimers();
    };
  }, [start, clearTimers]);

  // The URL changed: the page has arrived
  useEffect(() => {
    if (active.current) finish();
  }, [pathname, search, finish]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5"
      style={{ opacity: visible ? 1 : 0, transition: "opacity 200ms" }}
    >
      <div
        className="h-full bg-emerald-600 shadow-[0_0_8px_rgba(5,150,105,0.7)]"
        style={{ width: `${width}%`, transition: "width 200ms ease-out" }}
      />
    </div>
  );
}

export function NavigationProgress() {
  // useSearchParams needs a Suspense boundary
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  );
}