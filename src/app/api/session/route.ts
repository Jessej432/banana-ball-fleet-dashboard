import { sql } from "@/lib/db";
import { isSessionUnlocked } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const unlocked = await isSessionUnlocked();
  let hasWebAuthn = false;
  try {
    const rows = await sql<{ count: string }>(
      "select count(*)::text as count from webauthn_credentials",
    );
    hasWebAuthn = Number(rows[0]?.count ?? 0) > 0;
  } catch {
    hasWebAuthn = false;
  }
  return Response.json(
    { unlocked, hasWebAuthn },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function DELETE() {
  const { clearSessionCookie } = await import("@/lib/session");
  await clearSessionCookie();
  return new Response(null, { status: 204 });
}
