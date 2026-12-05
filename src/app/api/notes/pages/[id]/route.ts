import { getPage, savePage } from "@/lib/notes";
import type { InkPayload } from "@/lib/notes-types";
import {
  MAX_NOTES_JSON_BYTES,
  MAX_TITLE_CHARS,
  readJsonLimited,
  truncateTitle,
} from "@/lib/request-limits";
import { isSessionUnlocked } from "@/lib/session";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function isInkPayload(value: unknown): value is InkPayload {
  if (!value || typeof value !== "object") return false;
  const v = value as InkPayload;
  return v.version === 1 && Array.isArray(v.strokes);
}

export async function GET(_request: Request, ctx: Ctx) {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const page = await getPage(id);
  if (!page) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(page, {
    headers: { "cache-control": "private, no-store" },
  });
}

export async function PUT(request: Request, ctx: Ctx) {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }
  const parsed = await readJsonLimited(request, MAX_NOTES_JSON_BYTES);
  if (!parsed.ok) return parsed.response;

  const body = parsed.value as {
    title?: string;
    strokes?: InkPayload;
  };
  if (body.strokes != null && !isInkPayload(body.strokes)) {
    return Response.json({ error: "invalid strokes" }, { status: 400 });
  }
  if (typeof body.title === "string" && body.title.length > MAX_TITLE_CHARS) {
    body.title = truncateTitle(body.title, body.title);
  }

  const { id } = await ctx.params;
  const page = await savePage(id, {
    title: body.title,
    strokes: body.strokes,
  });
  if (!page) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(page, {
    headers: { "cache-control": "private, no-store" },
  });
}
