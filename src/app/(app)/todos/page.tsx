import { AppShell } from "@/components/AppShell";
import { TodoPanel } from "@/components/TodoPanel";
import { listTodos } from "@/lib/todos";

export default async function TodosPage() {
  const todos = await listTodos({ includeDone: true });
  return (
    <AppShell title="Dispatcher" eyebrow="Coordinator queue">
      <p className="mb-4 max-w-prose text-sm text-[var(--chalk-dim)]">
        Manual todos you add, plus auto items from upcoming vehicle compliance
        deadlines — one list, sorted by due date and priority.
      </p>
      <TodoPanel initial={todos} />
    </AppShell>
  );
}
