import { sql } from "./db";

export function rpIDFromRequest(request: Request): string {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "localhost";
  return host.split(":")[0] || "localhost";
}

export function originFromRequest(request: Request): string {
  const proto =
    request.headers.get("x-forwarded-proto") ||
    (rpIDFromRequest(request) === "localhost" ? "http" : "https");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "localhost:3000";
  return `${proto}://${host}`;
}

const challenges = new Map<string, string>();

export function storeChallenge(key: string, challenge: string) {
  challenges.set(key, challenge);
  setTimeout(() => challenges.delete(key), 5 * 60 * 1000);
}

export function takeChallenge(key: string): string | undefined {
  const v = challenges.get(key);
  challenges.delete(key);
  return v;
}

export type StoredCredential = {
  id: string;
  credential_id: string;
  public_key: string;
  counter: string | number;
  transports: string;
};

export async function listCredentials(): Promise<StoredCredential[]> {
  return sql<StoredCredential>(
    `select id, credential_id, public_key, counter, transports from webauthn_credentials`,
  );
}

export async function saveCredential(input: {
  credentialId: string;
  publicKey: string;
  counter: number;
  transports?: string;
}): Promise<void> {
  await sql(
    `insert into webauthn_credentials (id, credential_id, public_key, counter, transports)
     values ($1, $2, $3, $4, $5)
     on conflict (credential_id) do update set
       public_key = excluded.public_key,
       counter = excluded.counter,
       transports = excluded.transports`,
    [
      `wa_${crypto.randomUUID().slice(0, 8)}`,
      input.credentialId,
      input.publicKey,
      input.counter,
      input.transports ?? "",
    ],
  );
}

export async function bumpCounter(credentialId: string, counter: number) {
  await sql(
    `update webauthn_credentials set counter = $2 where credential_id = $1`,
    [credentialId, counter],
  );
}
