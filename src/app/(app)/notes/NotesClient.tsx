"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { InkPad } from "@/components/InkPad";
import {
  emptyInk,
  type InkPage,
  type InkPayload,
} from "@/lib/notes-types";

type NotebookMeta = {
  id: string;
  title: string;
  updated_at: string;
  page_count?: number;
};

type PageView = InkPage & { strokes: InkPayload };

function parseStrokes(raw: string): InkPayload {
  try {
    return JSON.parse(raw) as InkPayload;
  } catch {
    return emptyInk();
  }
}

export function NotesClient({
  notebooks,
  initialNotebookId,
  initialPages,
  initialTotal,
}: {
  notebooks: NotebookMeta[];
  initialNotebookId: string | null;
  initialPages: InkPage[];
  initialTotal: number;
}) {
  const [list, setList] = useState(notebooks);
  const [notebookId, setNotebookId] = useState<string | null>(initialNotebookId);
  const [pages, setPages] = useState<PageView[]>(
    initialPages.map((p) => ({ ...p, strokes: parseStrokes(p.strokes_json) })),
  );
  const [total, setTotal] = useState(initialTotal);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const loadMore = useCallback(async () => {
    if (!notebookId || loadingMore || pages.length >= total) return;
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/notes/notebooks/${notebookId}/pages?offset=${pages.length}&limit=5`,
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load pages");
      const next = (data.pages as InkPage[]).map((p) => ({
        ...p,
        strokes: parseStrokes(p.strokes_json),
      }));
      setPages((prev) => [...prev, ...next]);
      setTotal(data.total ?? total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load pages");
    } finally {
      setLoadingMore(false);
    }
  }, [notebookId, loadingMore, pages.length, total]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: "240px" },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [loadMore]);

  async function openNotebook(id: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/notes/notebooks/${id}/pages?offset=0&limit=5`,
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not open notebook");
      setNotebookId(id);
      setPages(
        (data.pages as InkPage[]).map((p) => ({
          ...p,
          strokes: parseStrokes(p.strokes_json),
        })),
      );
      setTotal(data.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open notebook");
    } finally {
      setBusy(false);
    }
  }

  async function createNotebook() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/notes/notebooks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "New notebook" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create notebook");
      const nb = data.notebook as NotebookMeta;
      setList((prev) => [nb, ...prev]);
      setNotebookId(nb.id);
      const page = data.page as InkPage;
      setPages([{ ...page, strokes: parseStrokes(page.strokes_json) }]);
      setTotal(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create notebook");
    } finally {
      setBusy(false);
    }
  }

  async function addPage() {
    if (!notebookId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/notes/notebooks/${notebookId}/pages`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add page");
      const page = data.page as InkPage;
      setPages((prev) => [
        ...prev,
        { ...page, strokes: parseStrokes(page.strokes_json) },
      ]);
      setTotal((t) => t + 1);
      // Scroll to bottom after paint
      requestAnimationFrame(() => {
        window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add page");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-[var(--chalk-dim)]">
        Multiple notebooks · scroll pages infinitely · add pages anytime ·
        iPhone Duo finger ink
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void createNotebook()}
          className="touch-target rounded-lg bg-[var(--banana)] px-3 py-2 text-sm font-semibold text-[var(--ink)]"
        >
          New notebook
        </button>
        {list.map((n) => (
          <button
            key={n.id}
            type="button"
            disabled={busy}
            onClick={() => void openNotebook(n.id)}
            className={`touch-target rounded-lg px-3 py-2 text-sm ${
              notebookId === n.id
                ? "bg-[rgba(242,193,78,0.18)] text-[var(--banana)]"
                : "border border-[rgba(243,239,228,0.15)] text-[var(--chalk-dim)]"
            }`}
          >
            {n.title}
            {typeof n.page_count === "number" ? ` (${n.page_count})` : ""}
          </button>
        ))}
      </div>

      {error ? (
        <p className="text-sm text-[var(--signal)]" role="alert">
          {error}
        </p>
      ) : null}

      {!notebookId ? (
        <p className="text-sm text-[var(--chalk-dim)]">
          Create a notebook to start writing.
        </p>
      ) : (
        <>
          <div className="space-y-1">
            {pages.map((page) => (
              <InkPad
                key={page.id}
                pageId={page.id}
                title={page.title}
                pageLabel={`Page ${page.page_index + 1}`}
                initial={page.strokes}
              />
            ))}
          </div>
          <div ref={sentinelRef} className="h-8" aria-hidden />
          {loadingMore ? (
            <p className="text-center text-xs text-[var(--chalk-dim)]">
              Loading more pages…
            </p>
          ) : null}
          <div className="pb-4 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void addPage()}
              className="touch-target w-full rounded-lg border border-[rgba(242,193,78,0.4)] bg-[rgba(7,21,15,0.92)] px-4 py-3 font-semibold text-[var(--banana)]"
            >
              Add page
            </button>
          </div>
        </>
      )}
    </div>
  );
}
