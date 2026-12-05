import { sql } from "@/lib/db";
import { uploadFleetFile } from "@/lib/drive";
import { isSessionUnlocked } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }
  const form = await request.formData();
  const file = form.get("file");
  const ownerKind = String(form.get("ownerKind") || "");
  const ownerId = String(form.get("ownerId") || "");
  if (!(file instanceof File) || !ownerKind || !ownerId) {
    return Response.json(
      { error: "file, ownerKind, and ownerId required" },
      { status: 400 },
    );
  }

  const uploaded = await uploadFleetFile({
    fileName: file.name,
    mimeType: file.type || "application/octet-stream",
  });

  const id = `fa_${crypto.randomUUID().slice(0, 8)}`;
  await sql(
    `insert into file_assets (
       id, owner_kind, owner_id, file_name, mime_type, storage_backend,
       local_path, drive_file_id, drive_web_view_link
     ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      id,
      ownerKind,
      ownerId,
      file.name,
      file.type || "application/octet-stream",
      uploaded.backend,
      uploaded.localPath ?? null,
      uploaded.driveFileId ?? null,
      uploaded.webViewLink ?? null,
    ],
  );

  return Response.json(
    {
      id,
      fileName: file.name,
      backend: uploaded.backend,
      localPath: uploaded.localPath,
      driveFileId: uploaded.driveFileId,
    },
    { status: 201, headers: { "cache-control": "private, no-store" } },
  );
}
