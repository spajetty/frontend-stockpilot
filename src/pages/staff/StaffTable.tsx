import { useMemo, useState } from "react";
import { Button, Select } from "../../components";
import type { SelectOption } from "../../components";
import { ROLE_LABEL } from "../../auth/roles";
import type { Role, StaffMember } from "../../auth/types";
import { useStores } from "../../stores/StoreContext";

const ALL = "all";
type SortDir = "asc" | "desc" | null;

const ROLE_FILTER: SelectOption[] = [
  { value: ALL, label: "All roles" },
  ...(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] })),
];

const nameOf = (m: StaffMember) => (m.isFirstLogin ? m.email : m.fullName ?? "").toLowerCase();

function StatusBadge({ member }: { member: StaffMember }) {
  const [label, style] = !member.isActive
    ? ["Inactive", "bg-slate-100 text-slate-600"]
    : member.isFirstLogin
      ? ["Pending setup", "bg-amber-100 text-amber-800"]
      : ["Active", "bg-emerald-100 text-emerald-800"];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${style}`}>{label}</span>;
}

interface Props {
  members: StaffMember[];
  busyId: number | null;
  onSetActive: (member: StaffMember, isActive: boolean) => Promise<void>;
}

export default function StaffTable({ members, busyId, onSetActive }: Props) {
  const { stores } = useStores();
  const storeFilter: SelectOption[] = useMemo(
    () => [{ value: ALL, label: "All stores" }, ...stores.map((s) => ({ value: s.name, label: s.name }))],
    [stores],
  );

  const [search, setSearch] = useState("");
  const [role, setRole] = useState(ALL);
  const [store, setStore] = useState(ALL);
  const [sortDir, setSortDir] = useState<SortDir>(null);
  const [deactivating, setDeactivating] = useState<StaffMember | null>(null);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = members.filter(
      (m) =>
        (role === ALL || m.role === role) &&
        (store === ALL || m.storeName === store) &&
        (!q || [m.fullName ?? "", m.email, ROLE_LABEL[m.role], m.storeName ?? ""].some((v) => v.toLowerCase().includes(q))),
    );
    if (!sortDir) return list;
    const dir = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => nameOf(a).localeCompare(nameOf(b)) * dir);
  }, [members, search, role, store, sortDir]);

  const cycleSort = () => setSortDir((d) => (d === null ? "asc" : d === "asc" ? "desc" : null));
  const sortIcon = sortDir === "asc" ? "ri-arrow-up-line" : sortDir === "desc" ? "ri-arrow-down-line" : "ri-expand-up-down-line";

  const confirmDeactivate = async () => {
    if (!deactivating) return;
    const target = deactivating;
    setDeactivating(null);
    await onSetActive(target, false);
  };

  return (
    <>
      <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
        <div className="relative min-w-0 flex-1">
          <i className="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, role or store"
            aria-label="Search staff"
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#5b44d6] focus:ring-2 focus:ring-[#5b44d6]/20"
          />
        </div>
        <div className="w-36 shrink-0"><Select options={ROLE_FILTER} value={role} onChange={setRole} /></div>
        <div className="w-44 shrink-0"><Select options={storeFilter} value={store} onChange={setStore} /></div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-6 py-3 font-medium" aria-sort={sortDir === "asc" ? "ascending" : sortDir === "desc" ? "descending" : "none"}>
                <button type="button" onClick={cycleSort} className="inline-flex items-center gap-1 uppercase tracking-wide hover:text-slate-800">
                  Name <i className={sortIcon} aria-hidden="true" />
                </button>
              </th>
              <th className="px-6 py-3 font-medium">Role</th>
              <th className="px-6 py-3 font-medium">Store</th>
              <th className="px-6 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium">Added</th>
              <th className="px-6 py-3 text-right font-medium">Access</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                  {members.length === 0 ? "No accounts yet." : "No accounts match your search or filters."}
                </td>
              </tr>
            ) : (
              rows.map((m) => (
                <tr key={m.id}>
                  <td className="px-6 py-4">
                    <p className="font-medium">{m.isFirstLogin ? "—" : m.fullName}</p>
                    <p className="text-slate-500">{m.email}</p>
                  </td>
                  <td className="px-6 py-4">{ROLE_LABEL[m.role]}</td>
                  <td className="px-6 py-4">{m.storeName ?? "All stores"}</td>
                  <td className="px-6 py-4"><StatusBadge member={m} /></td>
                  <td className="px-6 py-4 text-slate-500">
                    {new Date(m.createdAt).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" })}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {m.role === "Owner" ? (
                      <span className="text-slate-400">—</span>
                    ) : m.isActive ? (
                      <Button variant="outline" icon="ri-user-forbid-line" fullWidth={false} loading={busyId === m.id} onClick={() => setDeactivating(m)}>
                        Deactivate
                      </Button>
                    ) : (
                      <Button variant="add" icon="ri-user-follow-line" fullWidth={false} loading={busyId === m.id} onClick={() => void onSetActive(m, true)}>
                        Reactivate
                      </Button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {deactivating && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold">Deactivate this account?</h3>
            <p className="mt-2 text-sm text-slate-600">
              {deactivating.email} won't be able to sign in until you reactivate the account.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="cancel" fullWidth={false} onClick={() => setDeactivating(null)}>Cancel</Button>
              <Button variant="delete" icon="ri-user-forbid-line" fullWidth={false} onClick={() => void confirmDeactivate()}>
                Deactivate
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}