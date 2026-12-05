import { createNotebook, listNotebooks } from "@/lib/notes";
import {
  MAX_NOTES_JSON_BYTES,
  readJsonLimited,
  truncateTitle,
} from "@/lib/request-limits";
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
  const parsed = await readJsonLimited(request, MAX_NOTES_JSON_BYTES);
  if (!parsed.ok) return parsed.response;
  const body = parsed.value as { title?: string };
  const created = await createNotebook(truncateTitle(body.title, "Notebook"));
  return Response.json(created, {
    status: 201,
    headers: { "cache-control": "private, no-store" },
  });
}
