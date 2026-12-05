import { createNotebook, listNotebooks } from "@/lib/notes";
import { isSessionUnlocked } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }
  const notebooks = await listNotebooks();
  return Response.json(
    { notebooks },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { title?: string };
  const created = await createNotebook(body.title);
  return Response.json(created, {
    status: 201,
    headers: { "cache-control": "private, no-store" },
  });
}
