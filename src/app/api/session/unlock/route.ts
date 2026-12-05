import {
  createSessionToken,
  setSessionCookie,
  unlockPin,
} from "@/lib/session";
import { timingSafeEqual } from "node:crypto";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { pin?: string };
  const pin = body.pin ?? "";
  const expected = unlockPin();
  const a = Buffer.from(pin);
  const b = Buffer.from(expected);
  const ok =
    a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
  if (!ok) {
    return Response.json({ error: "Incorrect PIN" }, { status: 401 });
  }
  await setSessionCookie(createSessionToken());
  return Response.json(
    { ok: true },
    { headers: { "cache-control": "private, no-store" } },
  );
}
