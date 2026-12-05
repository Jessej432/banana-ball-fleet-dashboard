"use client";

import {
  browserSupportsWebAuthn,
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function SessionGate({ unlocked }: { unlocked: boolean }) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [webauthnOk, setWebauthnOk] = useState(false);
  const [hasCredential, setHasCredential] = useState(false);

  useEffect(() => {
    setWebauthnOk(browserSupportsWebAuthn());
    fetch("/api/session")
      .then((r) => r.json())
      .then((d) => setHasCredential(Boolean(d.hasWebAuthn)))
      .catch(() => undefined);
  }, []);

  if (unlocked) return null;

  async function unlockWithPin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/session/unlock", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unlock failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unlock failed");
    } finally {
      setBusy(false);
    }
  }

  async function unlockWithTouchId() {
    setBusy(true);
    setError(null);
    try {
      const optRes = await fetch("/api/session/webauthn/authenticate-options", {
        method: "POST",
      });
      const options = await optRes.json();
      if (!optRes.ok) throw new Error(options.error || "No Touch ID credential");
      const assertion = await startAuthentication({ optionsJSON: options });
      const verify = await fetch("/api/session/webauthn/authenticate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(assertion),
      });
      const data = await verify.json();
      if (!verify.ok) throw new Error(data.error || "Touch ID failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Touch ID failed");
    } finally {
      setBusy(false);
    }
  }

  async function registerTouchId() {
    setBusy(true);
    setError(null);
    try {
      // Must unlock with PIN first in a prior session; here we require PIN in the form
      if (pin.length < 4) {
        throw new Error("Enter PIN first, then enable Touch ID");
      }
      const unlock = await fetch("/api/session/unlock", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      if (!unlock.ok) {
        const data = await unlock.json();
        throw new Error(data.error || "PIN required to register Touch ID");
      }
      const optRes = await fetch("/api/session/webauthn/register-options", {
        method: "POST",
      });
      const options = await optRes.json();
      if (!optRes.ok) throw new Error(options.error || "Could not start registration");
      const att = await startRegistration({ optionsJSON: options });
      const verify = await fetch("/api/session/webauthn/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(att),
      });
      const data = await verify.json();
      if (!verify.ok) throw new Error(data.error || "Registration failed");
      setHasCredential(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(6,18,12,0.92)] px-5 backdrop-blur-sm">
      <div className="animate-rise w-full max-w-sm">
        <p className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight text-[var(--banana)]">
          Banana Ball
        </p>
        <p className="mt-2 text-sm text-[var(--chalk-dim)]">
          Compliance session unlock — Jesse only. Cursor sign-in stays separate.
        </p>
        <form onSubmit={unlockWithPin} className="mt-6 space-y-3">
          <label className="block text-xs uppercase tracking-[0.16em] text-[var(--chalk-dim)]">
            Session PIN
            <input
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="mt-2 w-full rounded-lg border border-[rgba(242,193,78,0.3)] bg-[rgba(7,21,15,0.8)] px-4 py-3 text-lg tracking-[0.3em] text-[var(--chalk)] outline-none focus:border-[var(--banana)]"
              placeholder="••••"
            />
          </label>
          <button
            type="submit"
            disabled={busy || pin.length < 4}
            className="touch-target w-full rounded-lg bg-[var(--banana)] px-4 py-3 font-semibold text-[var(--ink)] disabled:opacity-50"
          >
            Unlock
          </button>
        </form>
        {webauthnOk ? (
          <div className="mt-4 flex flex-col gap-2">
            {hasCredential ? (
              <button
                type="button"
                disabled={busy}
                onClick={unlockWithTouchId}
                className="touch-target w-full rounded-lg border border-[rgba(242,193,78,0.4)] px-4 py-3 text-[var(--banana)]"
              >
                Unlock with Touch ID
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={registerTouchId}
                className="touch-target w-full rounded-lg border border-[rgba(243,239,228,0.2)] px-4 py-3 text-sm text-[var(--chalk-dim)]"
              >
                Enable Touch ID after PIN
              </button>
            )}
          </div>
        ) : null}
        {error ? (
          <p className="mt-3 text-sm text-[var(--signal)]" role="alert">
            {error}
          </p>
        ) : null}
        <p className="mt-5 text-[11px] text-[var(--chalk-dim)]">
          Local default PIN is in the README. Set SESSION_UNLOCK_PIN as an app secret for publish.
        </p>
      </div>
    </div>
  );
}
