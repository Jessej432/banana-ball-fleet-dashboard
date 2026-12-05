import {
  checkUnlockAllowed,
  clearUnlockFailures,
  recordUnlockFailure,
  unlockClientKey,
} from "@/lib/pin-rate-limit";
import { MAX_PIN_LENGTH, MIN_PIN_LENGTH } from "@/lib/request-limits";
import {
  createSessionToken,
  sessionSecretsConfigured,
  setSessionCookie,
  unlockPin,
} from "@/lib/session";
import { timingSafeEqual } from "node:crypto";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sessionSecretsConfigured()) {
    return Response.json(
      {
        error:
          "SESSION_UNLOCK_PIN and SESSION_SECRET must be set (app secrets or local .env.local)",
      },
      { status: 503 },
    );
  }

  const key = unlockClientKey(request);
  const allowed = checkUnlockAllowed(key);
  if (!allowed.ok) {
    return Response.json(
      { error: "Too many attempts. Try again later." },
      {
        status: 429,
        headers: {
          "retry-after": String(allowed.retryAfterSec),
          "cache-control": "private, no-store",
        },
      },
    );
  }

  const body = (await request.json().catch(() => ({}))) as { pin?: string };
  const pin = typeof body.pin === "string" ? body.pin : "";

  if (pin.length < MIN_PIN_LENGTH || pin.length > MAX_PIN_LENGTH) {
    const result = recordUnlockFailure(key);
    return Response.json(
      {
        error: result.locked
          ? "Too many attempts. Try again later."
          : `PIN must be ${MIN_PIN_LENGTH}–${MAX_PIN_LENGTH} characters`,
      },
      {
        status: result.locked ? 429 : 400,
        headers: {
          ...(result.locked
            ? { "retry-after": String(result.retryAfterSec) }
            : {}),
          "cache-control": "private, no-store",
        },
      },
    );
  }

  const expected = unlockPin();
  const a = Buffer.from(pin);
  const b = Buffer.from(expected);
  const ok =
    a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
  if (!ok) {
    const result = recordUnlockFailure(key);
    return Response.json(
      {
        error: result.locked
          ? "Too many attempts. Try again later."
          : "Incorrect PIN",
      },
      {
        status: result.locked ? 429 : 401,
        headers: {
          ...(result.locked
            ? { "retry-after": String(result.retryAfterSec) }
            : {}),
          "cache-control": "private, no-store",
        },
      },
    );
  }

  clearUnlockFailures(key);
  await setSessionCookie(createSessionToken());
  return Response.json(
    { ok: true },
    { headers: { "cache-control": "private, no-store" } },
  );
}
