import { sql, type QueryFn } from "./db";
import type { Todo } from "./types";

/** Upsert open compliance-sourced todos from vehicle_compliance deadlines. */
export async function syncComplianceTodos(query: QueryFn = sql): Promise<void> {
  const rows = await query<{
    id: string;
    truck_id: string;
    item_type: string;
    title: string;
    due_on: string;
    status: string;
  }>(
    `select id, truck_id, item_type, title, due_on::text as due_on, status
     from vehicle_compliance
     where status <> 'complete'`,
  );

  for (const row of rows) {
    const priority =
      row.status === "overdue" ? 1 : row.status === "due_soon" ? 2 : 3;
    const todoId = `todo_vc_${row.id}`;
    // Prefer delete+insert for PGlite compatibility with partial unique indexes
    const existing = await query<{ id: string; status: string }>(
      `select id, status from todos
       where source = 'compliance' and source_table = 'vehicle_compliance' and source_id = $1`,
      [row.id],
    );
    if (existing[0]) {
      if (existing[0].status === "open") {
        await query(
          `update todos set
             title = $2,
             item_type = $3,
             priority = $4,
             due_on = $5::date,
             truck_id = $6,
             updated_at = now()
           where id = $1`,
          [
            existing[0].id,
            row.title,
            row.item_type,
            priority,
            row.due_on,
            row.truck_id,
          ],
        );
      }
      continue;
    }
    await query(
      `insert into todos (
         id, title, notes, source, item_type, priority, due_on, status,
         truck_id, source_table, source_id, updated_at
       ) values (
         $1, $2, $3, 'compliance', $4, $5, $6::date, 'open',
         $7, 'vehicle_compliance', $8, now()
       )`,
      [
        todoId,
        row.title,
        "Auto from vehicle compliance deadline",
        row.item_type,
        priority,
        row.due_on,
        row.truck_id,
        row.id,
      ],
    );
  }
}

export async function listTodos(opts?: {
  includeDone?: boolean;
}): Promise<Todo[]> {
  await syncComplianceTodos();
  const includeDone = opts?.includeDone ?? false;
  return sql<Todo>(
    `select
       t.*,
       t.due_on::text as due_on,
       t.completed_at::text as completed_at,
       t.created_at::text as created_at,
       t.updated_at::text as updated_at,
       tr.name as truck_name,
       tr.unit_number
     from todos t
     left join trucks tr on tr.id = t.truck_id
     where ($1::boolean = true or t.status = 'open')
     order by
       case when t.status = 'open' then 0 else 1 end,
       t.due_on nulls last,
       t.priority asc,
       t.created_at asc`,
    [includeDone],
  );
}

export async function createManualTodo(input: {
  title: string;
  notes?: string;
  item_type?: string;
  priority?: number;
  due_on?: string | null;
  truck_id?: string | null;
}): Promise<Todo> {
  const id = `todo_man_${crypto.randomUUID().slice(0, 8)}`;
  const rows = await sql<Todo>(
    `insert into todos (
       id, title, notes, source, item_type, priority, due_on, status, truck_id
     ) values (
       $1, $2, $3, 'manual', $4, $5, $6::date, 'open', $7
     )
     returning *, due_on::text as due_on, completed_at::text as completed_at,
               created_at::text as created_at, updated_at::text as updated_at`,
    [
      id,
      input.title,
      input.notes ?? "",
      input.item_type ?? "general",
      input.priority ?? 3,
      input.due_on ?? null,
      input.truck_id ?? null,
    ],
  );
  return rows[0];
}

export async function updateTodo(
  id: string,
  patch: Partial<{
    title: string;
    notes: string;
    item_type: string;
    priority: number;
    due_on: string | null;
    status: "open" | "done" | "cancelled";
    truck_id: string | null;
  }>,
): Promise<Todo | null> {
  const existing = await sql<Todo>(
    `select *, due_on::text as due_on, completed_at::text as completed_at,
            created_at::text as created_at, updated_at::text as updated_at
     from todos where id = $1`,
    [id],
  );
  const row = existing[0];
  if (!row) return null;

  const title =
    row.source === "compliance" ? row.title : (patch.title ?? row.title);
  const notes =
    row.source === "compliance" ? row.notes : (patch.notes ?? row.notes);
  const itemType =
    row.source === "compliance"
      ? row.item_type
      : (patch.item_type ?? row.item_type);
  const priority = patch.priority ?? row.priority;
  const dueOn =
    row.source === "compliance" ? row.due_on : (patch.due_on ?? row.due_on);
  const status = patch.status ?? row.status;
  const truckId =
    row.source === "compliance"
      ? row.truck_id
      : (patch.truck_id ?? row.truck_id);
  const completedAt = status === "done" ? new Date().toISOString() : null;

  const updated = await sql<Todo>(
    `update todos set
       title = $2,
       notes = $3,
       item_type = $4,
       priority = $5,
       due_on = $6::date,
       status = $7,
       truck_id = $8,
       completed_at = $9::timestamptz,
       updated_at = now()
     where id = $1
     returning *, due_on::text as due_on, completed_at::text as completed_at,
               created_at::text as created_at, updated_at::text as updated_at`,
    [
      id,
      title,
      notes,
      itemType,
      priority,
      dueOn,
      status,
      truckId,
      completedAt,
    ],
  );
  return updated[0] ?? null;
}

export async function removeTodo(id: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `delete from todos where id = $1 and source = 'manual' returning id`,
    [id],
  );
  return rows.length > 0;
}
