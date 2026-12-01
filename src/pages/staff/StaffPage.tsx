import { useCallback, useEffect, useState } from "react";
import { Alert, Button } from "../../components";
import { usersApi } from "../../api/usersApi";
import type { StaffMember } from "../../auth/types";
import InviteForm from "./InviteForm";
import StaffTable from "./StaffTable";

export default function StaffPage() {
  const [members, setMembers] = useState<StaffMember[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setMembers(await usersApi.list());
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Couldn't load staff accounts.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSetActive = async (member: StaffMember, isActive: boolean) => {
    setBusyId(member.id);
    setActionError(null);
    try {
      const updated = await usersApi.setActive(member.id, isActive);
      setMembers((prev) => prev?.map((m) => (m.id === updated.id ? updated : m)) ?? prev);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Couldn't update the account.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen">
      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-3xl font-semibold tracking-tight">Staff accounts</h1>
        <p className="mt-1 text-slate-500">Add an employee by Gmail, role and store. We'll email them a temporary password.</p>

        <InviteForm members={members} onInvited={load} />

        <section className="mt-8 rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-lg font-semibold">All accounts</h2>
          </div>

          {actionError && <div className="px-6 pt-4"><Alert variant="error">{actionError}</Alert></div>}

          {loadError ? (
            <div className="space-y-3 p-6">
              <Alert variant="error">{loadError}</Alert>
              <Button variant="outline" icon="ri-refresh-line" fullWidth={false} onClick={() => void load()}>
                Try again
              </Button>
            </div>
          ) : members === null ? (
            <p className="flex items-center gap-2 p-6 text-sm text-slate-500" role="status">
              <i className="ri-loader-4-line animate-spin" aria-hidden="true" /> Loading accounts…
            </p>
          ) : (
            <StaffTable members={members} busyId={busyId} onSetActive={handleSetActive} />
          )}
        </section>
      </main>
    </div>
  );
}