import { AppShell } from "@/components/AppShell";
import { UploadSlot } from "@/components/UploadSlot";
import { getDriverDocuments, getDrivers } from "@/lib/queries";

export default async function DriversPage() {
  const drivers = await getDrivers();
  const docs = await getDriverDocuments();
  return (
    <AppShell title="Driver profiles" eyebrow="People">
      <p className="mb-5 max-w-prose text-sm text-[var(--chalk-dim)]">
        DOT physicals, licenses, and other compliance materials with expiry
        visibility.
      </p>
      <div className="space-y-8">
        {drivers.map((driver) => {
          const theirs = docs.filter((d) => d.driver_id === driver.id);
          return (
            <section key={driver.id}>
              <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--chalk)]">
                {driver.full_name}
              </h2>
              <p className="text-xs text-[var(--chalk-dim)]">
                {driver.driver_type} · CDL {driver.license_number}
                {driver.license_expires_on
                  ? ` · license ${driver.license_expires_on}`
                  : ""}
                {driver.dot_physical_expires_on
                  ? ` · DOT ${driver.dot_physical_expires_on}`
                  : ""}
              </p>
              <ul className="mt-3 space-y-2">
                {theirs.map((doc) => (
                  <li key={doc.id} className="text-sm text-[var(--chalk)]">
                    {doc.title}
                    <span className="text-xs text-[var(--chalk-dim)]">
                      {doc.expires_on ? ` · expires ${doc.expires_on}` : ""} ·{" "}
                      {doc.doc_type}
                    </span>
                    <UploadSlot
                      label={`Upload ${doc.doc_type}`}
                      ownerKind="driver_document"
                      ownerId={doc.id}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </AppShell>
  );
}
