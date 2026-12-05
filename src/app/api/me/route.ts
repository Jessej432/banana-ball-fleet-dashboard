import { getIdentity } from "../../../../cursor/identity";
import { isSessionUnlocked } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Viewer identity from Cursor gate (simulated locally). Session PIN is separate. */
export async function GET(request: Request) {
  const identity = await getIdentity(request);
  const unlocked = await isSessionUnlocked();
  return Response.json(
    {
      unlocked,
      identity: identity.verified
        ? {
            name: identity.name,
            email: identity.email,
            kind: identity.kind,
            simulated: identity.simulated,
          }
        : { verified: false, reason: identity.reason },
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
