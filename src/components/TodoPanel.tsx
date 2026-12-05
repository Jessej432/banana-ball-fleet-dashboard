"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Todo } from "@/lib/types";

export function TodoPanel({ initial }: { initial: Todo[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [dueOn, setDueOn] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    router.refresh();
  }

  async function addTodo(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/todos", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          due_on: dueOn || null,
          priority: 3,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add");
      setTitle("");
      setDueOn("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add");
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(id: string, status: "open" | "done" | "cancelled") {
    await fetch(`/api/todos/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await refresh();
  }

  async function remove(id: string) {
    await fetch(`/api/todos/${id}`, { method: "DELETE" });
    await refresh();
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={addTodo}
        className="flex flex-col gap-2 rounded-xl border border-[rgba(242,193,78,0.22)] bg-[rgba(7,21,15,0.4)] p-3 sm:flex-row sm:items-end"
      >
        <label className="flex-1 text-xs text-[var(--chalk-dim)]">
          Manual todo
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-md border border-[rgba(243,239,228,0.15)] bg-transparent px-3 py-2 text-sm text-[var(--chalk)] outline-none focus:border-[var(--banana)]"
            placeholder="What needs doing?"
          />
        </label>
        <label className="text-xs text-[var(--chalk-dim)]">
          Due
          <input
            type="date"
            value={dueOn}
            onChange={(e) => setDueOn(e.target.value)}
            className="mt-1 w-full rounded-md border border-[rgba(243,239,228,0.15)] bg-transparent px-3 py-2 text-sm text-[var(--chalk)] outline-none focus:border-[var(--banana)]"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="touch-target rounded-lg bg-[var(--banana)] px-4 py-2 font-semibold text-[var(--ink)]"
        >
          Add
        </button>
      </form>
      {error ? <p className="text-sm text-[var(--signal)]">{error}</p> : null}

      <ul className="space-y-2">
        {initial.map((todo) => (
          <li
            key={todo.id}
            className="flex items-start gap-3 border-b border-[rgba(243,239,228,0.08)] py-3"
          >
            <button
              type="button"
              aria-label={todo.status === "done" ? "Reopen" : "Complete"}
              onClick={() =>
                setStatus(todo.id, todo.status === "done" ? "open" : "done")
              }
              className={`mt-0.5 h-6 w-6 shrink-0 rounded-full border ${
                todo.status === "done"
                  ? "border-[var(--banana)] bg-[var(--banana)]"
                  : "border-[rgba(242,193,78,0.45)]"
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p
                  className={`font-medium ${
                    todo.status === "done"
                      ? "text-[var(--chalk-dim)] line-through"
                      : "text-[var(--chalk)]"
                  }`}
                >
                  {todo.title}
                </p>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wider ${
                    todo.source === "compliance"
                      ? "bg-[rgba(255,107,74,0.18)] text-[var(--signal)]"
                      : "bg-[rgba(242,193,78,0.16)] text-[var(--banana)]"
                  }`}
                >
                  {todo.source === "compliance" ? "auto" : "manual"} · {todo.item_type}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--chalk-dim)]">
                {todo.due_on ? `Due ${todo.due_on}` : "No due date"}
                {todo.truck_name ? ` · ${todo.truck_name}` : ""}
                {todo.unit_number ? ` (${todo.unit_number})` : ""}
                {` · P${todo.priority}`}
              </p>
            </div>
            {todo.source === "manual" ? (
              <button
                type="button"
                onClick={() => remove(todo.id)}
                className="text-xs text-[var(--chalk-dim)] underline"
              >
                Remove
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
