import { removeTodo, updateTodo } from "@/lib/todos";
import { isSessionUnlocked } from "@/lib/session";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const body = (await request.json()) as Partial<{
    title: string;
    notes: string;
    item_type: string;
    priority: number;
    due_on: string | null;
    status: "open" | "done" | "cancelled";
    truck_id: string | null;
  }>;
  const todo = await updateTodo(id, body);
  if (!todo) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(todo, {
    headers: { "cache-control": "private, no-store" },
  });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const ok = await removeTodo(id);
  if (!ok) {
    return Response.json(
      { error: "not found or not removable (compliance items stay)" },
      { status: 400 },
    );
  }
  return new Response(null, { status: 204 });
}
