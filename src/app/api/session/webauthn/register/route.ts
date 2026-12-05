import {
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { isSessionUnlocked } from "@/lib/session";
import {
  originFromRequest,
  rpIDFromRequest,
  saveCredential,
  takeChallenge,
} from "@/lib/webauthn";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "locked" }, { status: 401 });
  }
  const body = (await request.json()) as RegistrationResponseJSON;
  const expectedChallenge = takeChallenge("reg");
  if (!expectedChallenge) {
    return Response.json({ error: "Challenge expired" }, { status: 400 });
  }
  const verification = await verifyRegistrationResponse({
    response: body,
    expectedChallenge,
    expectedOrigin: originFromRequest(request),
    expectedRPID: rpIDFromRequest(request),
  });
  if (!verification.verified || !verification.registrationInfo) {
    return Response.json({ error: "Registration failed" }, { status: 400 });
  }
  const { credential, credentialDeviceType, credentialBackedUp } =
    verification.registrationInfo as {
      credential: { id: string; publicKey: Uint8Array; counter: number };
      credentialDeviceType: string;
      credentialBackedUp: boolean;
    };
  void credentialDeviceType;
  void credentialBackedUp;
  await saveCredential({
    credentialId: credential.id,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    transports: (body.response.transports || []).join(","),
  });
  return Response.json(
    { ok: true },
    { headers: { "cache-control": "private, no-store" } },
  );
}
