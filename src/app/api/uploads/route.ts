import { sql } from "@/lib/db";
import { uploadFleetFile } from "@/lib/drive";
import {
  MAX_UPLOAD_BYTES,
  contentLengthExceeded,
} from "@/lib/request-limits";
import { isSessionUnlocked } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength == null) {
    return Response.json(
      { error: "content-length required" },
      { status: 411 },
    );
  }
  if (contentLengthExceeded(request, MAX_UPLOAD_BYTES)) {
    return Response.json({ error: "payload too large" }, { status: 413 });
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
  if (file.size > MAX_UPLOAD_BYTES) {
    return Response.json({ error: "file too large" }, { status: 413 });
  }

  const uploaded = await uploadFleetFile({
    fileName: file.name.slice(0, 255),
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
      ownerKind.slice(0, 64),
      ownerId.slice(0, 64),
      file.name.slice(0, 255),
      (file.type || "application/octet-stream").slice(0, 128),
      uploaded.backend,
      uploaded.localPath ?? null,
      uploaded.driveFileId ?? null,
      uploaded.webViewLink ?? null,
    ],
  );

  return Response.json(
    {
      id,
      fileName: file.name.slice(0, 255),
      backend: uploaded.backend,
      localPath: uploaded.localPath,
      driveFileId: uploaded.driveFileId,
    },
    { status: 201, headers: { "cache-control": "private, no-store" } },
  );
}
