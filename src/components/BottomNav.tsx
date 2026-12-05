"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/lib/nav";

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="nav-compact fixed inset-x-0 bottom-0 z-40 border-t border-[rgba(242,193,78,0.22)] bg-[rgba(7,21,15,0.92)] backdrop-blur-md"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
      aria-label="Primary"
    >
      <ul className="mx-auto flex max-w-3xl items-stretch justify-between gap-0.5 px-1 pt-1">
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={`touch-target flex flex-col items-center justify-center rounded-md px-1 py-1.5 text-center transition ${
                  active
                    ? "bg-[rgba(242,193,78,0.16)] text-[var(--banana)]"
                    : "text-[var(--chalk-dim)] active:bg-[rgba(243,239,228,0.06)]"
                }`}
              >
                <span className="font-[family-name:var(--font-display)] text-[11px] font-semibold tracking-wide sm:text-xs">
                  {item.short}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
