import { AppShell } from "@/components/AppShell";
import { UploadSlot } from "@/components/UploadSlot";
import { getVehicleCompliance } from "@/lib/queries";

export default async function VehiclesPage() {
  const items = await getVehicleCompliance();
  return (
    <AppShell title="Vehicle deadlines" eyebrow="Compliance">
      <p className="mb-5 max-w-prose text-sm text-[var(--chalk-dim)]">
        Upcoming renewals and inspections. Completing these also feeds the
        Dispatcher todo list.
      </p>
      <ul className="space-y-4">
        {items.map((item) => (
          <li
            key={item.id}
            className="border-b border-[rgba(243,239,228,0.08)] pb-4"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-medium text-[var(--chalk)]">{item.title}</h2>
              <span
                className={`text-xs uppercase tracking-wider ${
                  item.status === "due_soon" || item.status === "overdue"
                    ? "text-[var(--signal)]"
                    : "text-[var(--banana)]"
                }`}
              >
                {item.status.replace("_", " ")}
              </span>
            </div>
            <p className="text-xs text-[var(--chalk-dim)]">
              Due {item.due_on} · {item.truck_name} ({item.unit_number}) ·{" "}
              {item.item_type}
            </p>
            {item.notes ? (
              <p className="mt-1 text-xs text-[var(--chalk-dim)]">{item.notes}</p>
            ) : null}
            <UploadSlot
              label="Upload renewal / inspection doc"
              ownerKind="vehicle_compliance"
              ownerId={item.id}
              hint="Updates vehicle record when parsers land"
            />
          </li>
        ))}
      </ul>
    </AppShell>
  );
}
