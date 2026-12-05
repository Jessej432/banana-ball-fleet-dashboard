import { addPage, countPages, getNotebook, listPages } from "@/lib/notes";
import { isSessionUnlocked } from "@/lib/session";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const notebook = await getNotebook(id);
  if (!notebook) {
    return Response.json({ error: "not found" }, { status: 404 });
  }
  const url = new URL(request.url);
  const offset = Number(url.searchParams.get("offset") || "0");
  const limit = Math.min(Number(url.searchParams.get("limit") || "5"), 20);
  const [pages, total] = await Promise.all([
    listPages(id, { offset, limit }),
    countPages(id),
  ]);
  return Response.json(
    { pages, total, offset, limit },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(_request: Request, ctx: Ctx) {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const notebook = await getNotebook(id);
  if (!notebook) {
    return Response.json({ error: "not found" }, { status: 404 });
  }
  const page = await addPage(id);
  return Response.json(
    { page },
    { status: 201, headers: { "cache-control": "private, no-store" } },
  );
}
