import { sql } from "./db";
import {
  emptyInk,
  type InkNotebook,
  type InkPage,
  type InkPayload,
} from "./notes-types";

export type {
  InkNotebook,
  InkPage,
  InkPayload,
  InkPoint,
  InkStroke,
} from "./notes-types";
export { emptyInk } from "./notes-types";

export async function listNotebooks(): Promise<InkNotebook[]> {
  return sql<InkNotebook>(
    `select n.id, n.title,
            n.created_at::text as created_at, n.updated_at::text as updated_at,
            (select count(*)::int from ink_pages p where p.notebook_id = n.id) as page_count
     from ink_notebooks n
     order by n.updated_at desc`,
  );
}

export async function getNotebook(id: string): Promise<InkNotebook | null> {
  const rows = await sql<InkNotebook>(
    `select id, title, created_at::text as created_at, updated_at::text as updated_at
     from ink_notebooks where id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function createNotebook(title?: string): Promise<{
  notebook: InkNotebook;
  page: InkPage;
}> {
  const id = `nb_${crypto.randomUUID().slice(0, 8)}`;
  const notebooks = await sql<InkNotebook>(
    `insert into ink_notebooks (id, title)
     values ($1, $2)
     returning id, title, created_at::text as created_at, updated_at::text as updated_at`,
    [id, title?.trim() || "Untitled notebook"],
  );
  const page = await addPage(id);
  return { notebook: notebooks[0], page };
}

export async function renameNotebook(
  id: string,
  title: string,
): Promise<InkNotebook | null> {
  const rows = await sql<InkNotebook>(
    `update ink_notebooks set title = $2, updated_at = now()
     where id = $1
     returning id, title, created_at::text as created_at, updated_at::text as updated_at`,
    [id, title.trim() || "Untitled notebook"],
  );
  return rows[0] ?? null;
}

export async function deleteNotebook(id: string): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `delete from ink_notebooks where id = $1 returning id`,
    [id],
  );
  return rows.length > 0;
}

export async function listPages(
  notebookId: string,
  opts?: { offset?: number; limit?: number },
): Promise<InkPage[]> {
  const offset = opts?.offset ?? 0;
  const limit = opts?.limit ?? 20;
  return sql<InkPage>(
    `select id, notebook_id, page_index, title, strokes_json,
            created_at::text as created_at, updated_at::text as updated_at
     from ink_pages
     where notebook_id = $1
     order by page_index asc
     offset $2 limit $3`,
    [notebookId, offset, limit],
  );
}

export async function countPages(notebookId: string): Promise<number> {
  const rows = await sql<{ count: string }>(
    `select count(*)::text as count from ink_pages where notebook_id = $1`,
    [notebookId],
  );
  return Number(rows[0]?.count ?? 0);
}

export async function getPage(id: string): Promise<InkPage | null> {
  const rows = await sql<InkPage>(
    `select id, notebook_id, page_index, title, strokes_json,
            created_at::text as created_at, updated_at::text as updated_at
     from ink_pages where id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function addPage(notebookId: string): Promise<InkPage> {
  const max = await sql<{ max: string | null }>(
    `select max(page_index)::text as max from ink_pages where notebook_id = $1`,
    [notebookId],
  );
  const nextIndex = Number(max[0]?.max ?? -1) + 1;
  const id = `pg_${crypto.randomUUID().slice(0, 8)}`;
  const rows = await sql<InkPage>(
    `insert into ink_pages (id, notebook_id, page_index, title, strokes_json)
     values ($1, $2, $3, $4, $5)
     returning id, notebook_id, page_index, title, strokes_json,
               created_at::text as created_at, updated_at::text as updated_at`,
    [
      id,
      notebookId,
      nextIndex,
      `Page ${nextIndex + 1}`,
      JSON.stringify(emptyInk()),
    ],
  );
  await sql(`update ink_notebooks set updated_at = now() where id = $1`, [
    notebookId,
  ]);
  return rows[0];
}

export async function savePage(
  id: string,
  patch: { title?: string; strokes?: InkPayload },
): Promise<InkPage | null> {
  const existing = await getPage(id);
  if (!existing) return null;
  const title = patch.title ?? existing.title;
  const strokesJson = patch.strokes
    ? JSON.stringify(patch.strokes)
    : existing.strokes_json;
  const rows = await sql<InkPage>(
    `update ink_pages
     set title = $2, strokes_json = $3, updated_at = now()
     where id = $1
     returning id, notebook_id, page_index, title, strokes_json,
               created_at::text as created_at, updated_at::text as updated_at`,
    [id, title, strokesJson],
  );
  if (rows[0]) {
    await sql(`update ink_notebooks set updated_at = now() where id = $1`, [
      rows[0].notebook_id,
    ]);
  }
  return rows[0] ?? null;
}
