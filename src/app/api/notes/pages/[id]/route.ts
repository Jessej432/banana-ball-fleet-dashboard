import { getPage, savePage } from "@/lib/notes";
import type { InkPayload } from "@/lib/notes-types";
import { isSessionUnlocked } from "@/lib/session";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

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
  const { id } = await ctx.params;
  const body = (await request.json()) as {
    title?: string;
    strokes?: InkPayload;
  };
  const page = await savePage(id, body);
  if (!page) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(page, {
    headers: { "cache-control": "private, no-store" },
  });
}
