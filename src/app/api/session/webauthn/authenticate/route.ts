import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import {
  createSessionToken,
  setSessionCookie,
} from "@/lib/session";
import {
  bumpCounter,
  listCredentials,
  originFromRequest,
  rpIDFromRequest,
  takeChallenge,
} from "@/lib/webauthn";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json()) as AuthenticationResponseJSON;
  const expectedChallenge = takeChallenge("auth");
  if (!expectedChallenge) {
    return Response.json({ error: "Challenge expired" }, { status: 400 });
  }
  const creds = await listCredentials();
  const matched = creds.find((c) => c.credential_id === body.id);
  if (!matched) {
    return Response.json({ error: "Unknown credential" }, { status: 400 });
  }
  const verification = await verifyAuthenticationResponse({
    response: body,
    expectedChallenge,
    expectedOrigin: originFromRequest(request),
    expectedRPID: rpIDFromRequest(request),
    credential: {
      id: matched.credential_id,
      publicKey: Buffer.from(matched.public_key, "base64url"),
      counter: Number(matched.counter),
      transports: matched.transports
        ? (matched.transports.split(",") as AuthenticatorTransport[])
        : undefined,
    },
  });
  if (!verification.verified) {
    return Response.json({ error: "Authentication failed" }, { status: 401 });
  }
  await bumpCounter(
    matched.credential_id,
    verification.authenticationInfo.newCounter,
  );
  await setSessionCookie(createSessionToken());
  return Response.json(
    { ok: true },
    { headers: { "cache-control": "private, no-store" } },
  );
}
