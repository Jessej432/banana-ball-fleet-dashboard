"use client";

/**
 * Single page ink surface for iPhone Duo (portrait + landscape).
 * Finger / capacitive stylus via touch + Pointer Events.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { InkPayload, InkStroke } from "@/lib/notes-types";

type Props = {
  pageId: string;
  title: string;
  pageLabel: string;
  initial: InkPayload;
  onSaved?: () => void;
};

export function InkPad({ pageId, title, pageLabel, initial, onSaved }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<InkStroke[]>(initial.strokes ?? []);
  const drawingRef = useRef<InkStroke | null>(null);
  const [localTitle, setLocalTitle] = useState(title);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (canvas.width !== Math.floor(rect.width * dpr)) {
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ctx.clearRect(0, 0, rect.width, rect.height);
    for (const stroke of strokesRef.current) {
      if (stroke.points.length < 1) continue;
      ctx.strokeStyle = stroke.color;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      stroke.points.forEach((pt, i) => {
        const w = stroke.width * (pt.p && pt.p > 0 ? 0.4 + pt.p * 0.9 : 1);
        if (i === 0) {
          ctx.lineWidth = w;
          ctx.moveTo(pt.x, pt.y);
        } else {
          ctx.lineWidth = w;
          ctx.lineTo(pt.x, pt.y);
        }
      });
      ctx.stroke();
    }
  }, []);

  useEffect(() => {
    strokesRef.current = initial.strokes ?? [];
    setLocalTitle(title);
    redraw();
    const onResize = () => redraw();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [initial, title, pageId, redraw]);

  function pointFromEvent(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      p: e.pressure > 0 ? e.pressure : undefined,
      t: Date.now(),
    };
  }

  function scheduleSave() {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void persist();
    }, 700);
  }

  async function persist(showStatus = false) {
    setBusy(true);
    if (showStatus) setStatus(null);
    const payload: InkPayload = { version: 1, strokes: strokesRef.current };
    try {
      const res = await fetch(`/api/notes/pages/${pageId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: localTitle, strokes: payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      if (showStatus) setStatus("Saved");
      onSaved?.();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.preventDefault();
    canvasRef.current?.setPointerCapture(e.pointerId);
    const stroke: InkStroke = {
      points: [pointFromEvent(e)],
      color: "#1a1a1a",
      width: e.pointerType === "pen" ? 2.4 : 3.4,
    };
    drawingRef.current = stroke;
    strokesRef.current = [...strokesRef.current, stroke];
    redraw();
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    e.preventDefault();
    drawingRef.current.points.push(pointFromEvent(e));
    redraw();
  }

  function onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    e.preventDefault();
    drawingRef.current = null;
    scheduleSave();
  }

  function clearPad() {
    strokesRef.current = [];
    redraw();
    scheduleSave();
  }

  return (
    <section className="snap-start space-y-2 border-b border-[rgba(243,239,228,0.1)] pb-6 pt-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--banana)]">
          {pageLabel}
        </p>
        {status ? (
          <span className="text-[11px] text-[var(--chalk-dim)]">{status}</span>
        ) : null}
      </div>
      <input
        value={localTitle}
        onChange={(e) => setLocalTitle(e.target.value)}
        onBlur={() => void persist(true)}
        className="w-full rounded-lg border border-[rgba(242,193,78,0.25)] bg-[rgba(7,21,15,0.5)] px-3 py-2 text-[var(--chalk)] outline-none focus:border-[var(--banana)]"
        placeholder="Page title"
      />
      <canvas
        ref={canvasRef}
        className="ink-canvas h-[min(62vh,560px)] w-full rounded-xl border border-[rgba(20,53,40,0.35)] shadow-[0_12px_40px_rgba(0,0,0,0.35)] landscape:h-[min(70vh,420px)]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void persist(true)}
          disabled={busy}
          className="touch-target rounded-lg bg-[var(--banana)] px-4 py-2 font-semibold text-[var(--ink)] disabled:opacity-50"
        >
          Save page
        </button>
        <button
          type="button"
          onClick={clearPad}
          className="touch-target rounded-lg border border-[rgba(243,239,228,0.25)] px-4 py-2 text-[var(--chalk-dim)]"
        >
          Clear
        </button>
      </div>
    </section>
  );
}
