import { createManualTodo, listTodos } from "@/lib/todos";
import { isSessionUnlocked } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }
  const todos = await listTodos({ includeDone: true });
  return Response.json(
    { todos },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }
  const body = (await request.json()) as {
    title?: string;
    notes?: string;
    item_type?: string;
    priority?: number;
    due_on?: string | null;
    truck_id?: string | null;
  };
  if (!body.title?.trim()) {
    return Response.json({ error: "title required" }, { status: 400 });
  }
  const todo = await createManualTodo({
    title: body.title.trim(),
    notes: body.notes,
    item_type: body.item_type,
    priority: body.priority,
    due_on: body.due_on,
    truck_id: body.truck_id,
  });
  return Response.json(todo, {
    status: 201,
    headers: { "cache-control": "private, no-store" },
  });
}
