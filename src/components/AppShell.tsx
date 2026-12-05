import Link from "next/link";
import { BottomNav } from "./BottomNav";

export function AppShell({
  children,
  title,
  eyebrow,
}: {
  children: React.ReactNode;
  title: string;
  eyebrow?: string;
}) {
  return (
    <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-3xl flex-col px-4 pb-24 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
      <header className="animate-rise mb-5 flex items-end justify-between gap-3">
        <div>
          <Link
            href="/todos"
            className="brand-glow font-[family-name:var(--font-display)] text-2xl font-800 tracking-tight text-[var(--banana)] sm:text-3xl"
            style={{ fontWeight: 800 }}
          >
            Banana Ball
          </Link>
          <p className="mt-0.5 text-xs uppercase tracking-[0.18em] text-[var(--chalk-dim)]">
            {eyebrow ?? "Fleet logistics"}
          </p>
        </div>
        <div className="text-right">
          <h1 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--chalk)] sm:text-xl">
            {title}
          </h1>
        </div>
      </header>
      <div className="animate-rise relative flex-1" style={{ animationDelay: "80ms" }}>
        <div
          className="animate-lane pointer-events-none absolute -left-2 top-0 h-full w-1 rounded-full bg-[var(--banana)]"
          aria-hidden
        />
        <div className="pl-3">{children}</div>
      </div>
      <BottomNav />
    </div>
  );
}
