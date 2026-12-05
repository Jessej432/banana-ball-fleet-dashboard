/**
 * Google Drive integration seam.
 *
 * Uploaded file blobs will live on Drive; structured metadata stays in
 * `file_assets` (and related tables). Secrets (OAuth client / refresh token)
 * are bound later via Cursor app secrets — never paste keys in chat.
 *
 * Local / foundations behavior uses `storage_backend = 'local_stub'`.
 */

export type DriveUploadInput = {
  fileName: string;
  mimeType: string;
  bytes?: Uint8Array;
  folderHint?: string;
};

export type DriveUploadResult = {
  backend: "local_stub" | "google_drive";
  localPath?: string;
  driveFileId?: string;
  webViewLink?: string;
};

export function isDriveConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_DRIVE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_DRIVE_REFRESH_TOKEN?.trim(),
  );
}

/** Foundations stub — returns a local placeholder path until Drive OAuth is bound. */
export async function uploadFleetFile(
  input: DriveUploadInput,
): Promise<DriveUploadResult> {
  if (!isDriveConfigured()) {
    const safe = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    return {
      backend: "local_stub",
      localPath: `uploads/stub/${Date.now()}-${safe}`,
    };
  }

  // Future: exchange refresh token, multipart upload to Drive, return ids/links.
  throw new Error(
    "Google Drive upload not wired yet — bind GOOGLE_DRIVE_* secrets, then implement OAuth upload here.",
  );
}
