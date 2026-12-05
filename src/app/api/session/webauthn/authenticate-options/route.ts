import { generateAuthenticationOptions } from "@simplewebauthn/server";
import {
  listCredentials,
  rpIDFromRequest,
  storeChallenge,
} from "@/lib/webauthn";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const existing = await listCredentials();
  if (existing.length === 0) {
    return Response.json(
      { error: "No Touch ID credential registered" },
      { status: 400 },
    );
  }
  const options = await generateAuthenticationOptions({
    rpID: rpIDFromRequest(request),
    allowCredentials: existing.map((c) => ({
      id: c.credential_id,
      transports: c.transports
        ? (c.transports.split(",") as AuthenticatorTransport[])
        : undefined,
    })),
    userVerification: "preferred",
  });
  storeChallenge("auth", options.challenge);
  return Response.json(options, {
    headers: { "cache-control": "private, no-store" },
  });
}
