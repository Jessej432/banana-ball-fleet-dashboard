import { SessionGate } from "@/components/SessionGate";
import { isSessionUnlocked } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const unlocked = await isSessionUnlocked();
  return (
    <>
      <SessionGate unlocked={unlocked} />
      {unlocked ? children : (
        <div className="min-h-[100dvh]" aria-hidden />
      )}
    </>
  );
}
