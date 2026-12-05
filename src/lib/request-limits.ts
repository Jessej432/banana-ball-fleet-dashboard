export const MIN_PIN_LENGTH = 4;
export const MAX_PIN_LENGTH = 32;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MiB
export const MAX_NOTES_JSON_BYTES = 512 * 1024; // 512 KiB
export const MAX_TITLE_CHARS = 200;

export function contentLengthExceeded(
  request: Request,
  maxBytes: number,
): boolean {
  const raw = request.headers.get("content-length");
  if (raw == null) return false;
  const n = Number(raw);
  return Number.isFinite(n) && n > maxBytes;
}

export async function readJsonLimited(
  request: Request,
  maxBytes: number,
): Promise<
  | { ok: true; value: unknown }
  | { ok: false; response: Response }
> {
  if (contentLengthExceeded(request, maxBytes)) {
    return {
      ok: false,
      response: Response.json({ error: "payload too large" }, { status: 413 }),
    };
  }
  const buf = await request.arrayBuffer();
  if (buf.byteLength > maxBytes) {
    return {
      ok: false,
      response: Response.json({ error: "payload too large" }, { status: 413 }),
    };
  }
  if (buf.byteLength === 0) {
    return { ok: true, value: {} };
  }
  try {
    const text = new TextDecoder("utf-8").decode(buf);
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return {
      ok: false,
      response: Response.json({ error: "invalid json" }, { status: 400 }),
    };
  }
}

export function truncateTitle(title: unknown, fallback = "Untitled"): string {
  const raw = typeof title === "string" ? title.trim() : "";
  const base = raw || fallback;
  return base.slice(0, MAX_TITLE_CHARS);
}
