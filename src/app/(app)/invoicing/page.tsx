import { AppShell } from "@/components/AppShell";
import { UploadSlot } from "@/components/UploadSlot";
import {
  getExpenses,
  getPayPeriodConfigs,
  getPayPeriods,
} from "@/lib/queries";

export default async function InvoicingPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string }>;
}) {
  const sp = await searchParams;
  const scope = sp.scope || "all";
  const [expenses, configs, periods] = await Promise.all([
    getExpenses({ scope }),
    getPayPeriodConfigs(),
    getPayPeriods(),
  ]);

  const filters = [
    { id: "all", label: "All" },
    { id: "box", label: "Box only" },
    { id: "semi", label: "Semi only" },
    { id: "driver", label: "Driver expenses" },
  ];

  return (
    <AppShell title="Invoicing" eyebrow="Pay & expenses">
      <p className="mb-5 max-w-prose text-sm text-[var(--chalk-dim)]">
        Expenses, configurable pay calendar, and season-end filters. Semi:
        bi-monthly. Box: every other Wednesday (cutoff Friday before, payroll
        Monday).
      </p>

      <section className="mb-8">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--chalk)]">
          Pay calendar
        </h2>
        <ul className="mt-3 space-y-3">
          {configs.map((c) => (
            <li key={c.id} className="text-sm text-[var(--chalk)]">
              <span className="text-[var(--banana)]">{c.name}</span>
              <span className="block text-xs text-[var(--chalk-dim)]">
                {c.cadence.replaceAll("_", " ")} · cutoff: {c.expense_cutoff_rule}{" "}
                · payroll: {c.payroll_submit_rule}
              </span>
            </li>
          ))}
        </ul>
        <ul className="mt-4 space-y-2">
          {periods.map((p) => (
            <li
              key={p.id}
              className="border-b border-[rgba(243,239,228,0.08)] pb-2 text-sm"
            >
              <span className="text-[var(--chalk)]">{p.label}</span>
              <span className="block text-xs text-[var(--chalk-dim)]">
                {p.period_start} → {p.period_end}
                {p.expense_cutoff_on ? ` · cutoff ${p.expense_cutoff_on}` : ""}
                {p.payroll_submit_on ? ` · payroll ${p.payroll_submit_on}` : ""}{" "}
                · {p.status} · {p.driver_type}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <a
              key={f.id}
              href={`/invoicing?scope=${f.id}`}
              className={`touch-target rounded-lg px-3 py-2 text-sm ${
                scope === f.id
                  ? "bg-[rgba(242,193,78,0.2)] text-[var(--banana)]"
                  : "text-[var(--chalk-dim)]"
              }`}
            >
              {f.label}
            </a>
          ))}
        </div>
        <ul className="mt-4 space-y-3">
          {expenses.map((e) => (
            <li
              key={e.id}
              className="border-b border-[rgba(243,239,228,0.08)] pb-3"
            >
              <p className="text-sm text-[var(--chalk)]">
                {(e.amount_cents / 100).toLocaleString("en-US", {
                  style: "currency",
                  currency: "USD",
                })}{" "}
                · {e.description}
              </p>
              <p className="text-xs text-[var(--chalk-dim)]">
                {e.expense_date} · {e.category}
                {e.truck_name ? ` · ${e.truck_name}` : ""}
                {e.driver_name ? ` · ${e.driver_name}` : ""} · {e.scope}
              </p>
              <UploadSlot
                label="Attach receipt"
                ownerKind="expense"
                ownerId={e.id}
              />
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
