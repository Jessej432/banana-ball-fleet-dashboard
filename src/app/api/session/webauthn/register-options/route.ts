import {
  generateRegistrationOptions,
} from "@simplewebauthn/server";
import { isSessionUnlocked } from "@/lib/session";
import {
  listCredentials,
  originFromRequest,
  rpIDFromRequest,
  storeChallenge,
} from "@/lib/webauthn";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isSessionUnlocked())) {
    return Response.json({ error: "Unlock with PIN first" }, { status: 401 });
  }
  const rpID = rpIDFromRequest(request);
  const existing = await listCredentials();
  const options = await generateRegistrationOptions({
    rpName: "Banana Ball Fleet",
    rpID,
    userName: "jesse",
    userDisplayName: "Jesse Morgan",
    userID: new TextEncoder().encode("jesse-fleet"),
    attestationType: "none",
    excludeCredentials: existing.map((c) => ({
      id: c.credential_id,
      transports: c.transports
        ? (c.transports.split(",") as AuthenticatorTransport[])
        : undefined,
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "preferred",
      authenticatorAttachment: "platform",
    },
  });
  storeChallenge("reg", options.challenge);
  void originFromRequest;
  return Response.json(options, {
    headers: { "cache-control": "private, no-store" },
  });
}
