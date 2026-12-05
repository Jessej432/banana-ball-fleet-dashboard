"use client";

import { useState } from "react";

export function UploadSlot({
  label,
  ownerKind,
  ownerId,
  hint,
}: {
  label: string;
  ownerKind: string;
  ownerId: string;
  hint?: string;
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setStatus(null);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("ownerKind", ownerKind);
      body.set("ownerId", ownerId);
      const res = await fetch("/api/uploads", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setStatus(
        data.backend === "google_drive"
          ? `Saved to Drive: ${data.fileName}`
          : `Stub saved: ${data.fileName} (Drive seam later)`,
      );
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  return (
    <label className="mt-3 flex cursor-pointer flex-col gap-1 rounded-lg border border-dashed border-[rgba(242,193,78,0.35)] bg-[rgba(7,21,15,0.35)] px-3 py-3 transition active:border-[var(--banana)]">
      <span className="text-sm font-medium text-[var(--chalk)]">{label}</span>
      {hint ? (
        <span className="text-xs text-[var(--chalk-dim)]">{hint}</span>
      ) : null}
      <input
        type="file"
        className="mt-1 text-xs text-[var(--chalk-dim)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--banana)] file:px-3 file:py-2 file:font-semibold file:text-[var(--ink)]"
        disabled={busy}
        onChange={onChange}
      />
      {status ? (
        <span className="text-xs text-[var(--banana)]">{status}</span>
      ) : null}
    </label>
  );
}
