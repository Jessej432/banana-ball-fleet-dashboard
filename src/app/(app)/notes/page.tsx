import { AppShell } from "@/components/AppShell";
import { NotesClient } from "./NotesClient";
import { countPages, listNotebooks, listPages } from "@/lib/notes";

export default async function NotesPage() {
  const notebooks = await listNotebooks();
  const activeId = notebooks[0]?.id ?? null;
  const initialPages = activeId ? await listPages(activeId, { limit: 5 }) : [];
  const initialTotal = activeId ? await countPages(activeId) : 0;

  return (
    <AppShell title="Notes" eyebrow="Ink notebooks">
      <p className="mb-4 max-w-prose text-sm text-[var(--chalk-dim)]">
        Saved notebooks with scrollable pages. Ink with finger on iPhone Duo
        (portrait or landscape).
      </p>
      <NotesClient
        notebooks={notebooks}
        initialNotebookId={activeId}
        initialPages={initialPages}
        initialTotal={initialTotal}
      />
    </AppShell>
  );
}
