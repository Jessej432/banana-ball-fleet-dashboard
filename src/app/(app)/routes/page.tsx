import { AppShell } from "@/components/AppShell";
import { UploadSlot } from "@/components/UploadSlot";
import { getRouteWeeks, getRoutesForWeek, getFileAssets } from "@/lib/queries";

export default async function RoutesPage() {
  const weeks = await getRouteWeeks();
  const weekBlocks = await Promise.all(
    weeks.map(async (week) => ({
      week,
      routes: await getRoutesForWeek(week.id),
      files: await getFileAssets("route_week", week.id),
    })),
  );

  return (
    <AppShell title="Routes & weeks" eyebrow="Schedule">
      <p className="mb-5 max-w-prose text-sm text-[var(--chalk-dim)]">
        Current and upcoming weeks with distances. Upload a route schedule to
        refresh routing later.
      </p>
      <div className="space-y-8">
        {weekBlocks.map(({ week, routes, files }) => (
          <section key={week.id}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--chalk)]">
                {week.label}
              </h2>
              <span className="text-xs uppercase tracking-[0.14em] text-[var(--banana)]">
                {week.status}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--chalk-dim)]">
              {week.week_start} → {week.week_end}
            </p>
            <ul className="mt-3 space-y-3">
              {routes.map((r) => (
                <li
                  key={r.id}
                  className="border-b border-[rgba(243,239,228,0.08)] pb-3"
                >
                  <p className="text-sm font-medium text-[var(--chalk)]">
                    {r.route_date} · {r.origin} → {r.destination}
                  </p>
                  <p className="text-xs text-[var(--chalk-dim)]">
                    {r.truck_name} ({r.unit_number})
                    {r.driver_name ? ` · ${r.driver_name}` : ""} ·{" "}
                    {Number(r.distance_miles).toFixed(1)} mi
                  </p>
                  {r.notes ? (
                    <p className="mt-1 text-xs text-[var(--chalk-dim)]">{r.notes}</p>
                  ) : null}
                </li>
              ))}
            </ul>
            {files.length > 0 ? (
              <ul className="mt-2 space-y-1 text-xs text-[var(--banana)]">
                {files.map((f) => (
                  <li key={f.id}>
                    {f.file_name} · {f.storage_backend}
                  </li>
                ))}
              </ul>
            ) : null}
            <UploadSlot
              label="Upload route schedule"
              ownerKind="route_week"
              ownerId={week.id}
              hint="PDF/CSV stub now; parsing + Drive later"
            />
          </section>
        ))}
      </div>
    </AppShell>
  );
}
