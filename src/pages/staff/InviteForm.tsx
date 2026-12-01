import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Alert, Button, Input, Select } from "../../components";
import type { SelectOption } from "../../components";
import { usersApi } from "../../api/usersApi";
import { INVITABLE_ROLES, ROLE_LABEL } from "../../auth/roles";
import type { Role, StaffMember } from "../../auth/types";
import { useStores } from "../../stores/StoreContext";
import { canonicalEmail, emailProblem } from "./staffUtils";

const ROLE_OPTIONS: SelectOption[] = INVITABLE_ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }));

interface Props {
  members: StaffMember[] | null;
  onInvited: () => Promise<void>;
}

export default function InviteForm({ members, onInvited }: Props) {
  const { stores } = useStores();
  const storeOptions: SelectOption[] = useMemo(
    () => stores.map((s) => ({ value: String(s.id), label: s.name })),
    [stores],
  );

  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [storeId, setStoreId] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [roleError, setRoleError] = useState<string>();
  const [storeError, setStoreError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const existing = useMemo(() => {
    if (!email.trim() || !members) return undefined;
    const key = canonicalEmail(email);
    return members.find((m) => canonicalEmail(m.email) === key);
  }, [email, members]);

  const duplicateError = existing
    ? existing.isActive
      ? "An account with this email already exists."
      : "This account exists but is deactivated. Reactivate it from the table below."
    : undefined;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || existing) return;
    setFormError(null);
    setSuccess(null);

    const emailProblemText = emailProblem(email);
    const roleProblem = role ? undefined : "Choose a role.";
    const storeProblem = storeId ? undefined : "Choose a store.";
    setEmailError(emailProblemText);
    setRoleError(roleProblem);
    setStoreError(storeProblem);
    if (emailProblemText || roleProblem || storeProblem) return;

    setSubmitting(true);
    try {
      const created = await usersApi.invite(email.trim(), role as Role, Number(storeId));
      setSuccess(`Invitation sent to ${created.email}. They can sign in with the emailed temporary password, or with Google using this email address.`);
      setEmail("");
      setRole("");
      await onInvited();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Couldn't create the account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold">Add an account</h2>
      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-5">
        {formError && <Alert variant="error">{formError}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        <div className="grid gap-5 sm:grid-cols-[1fr_14rem_14rem]">
          <Input
            label="Employee Gmail"
            type="email"
            autoComplete="off"
            placeholder="name@gmail.com"
            value={email}
            onChange={(v) => { setEmail(v); setEmailError(undefined); }}
            error={duplicateError ?? emailError}
          />
          <Select
            label="Role"
            options={ROLE_OPTIONS}
            value={role}
            onChange={(v) => { setRole(v); setRoleError(undefined); }}
            error={roleError}
          />
          <Select
            label="Store"
            options={storeOptions}
            value={storeId}
            onChange={(v) => { setStoreId(v); setStoreError(undefined); }}
            error={storeError}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-md text-xs text-slate-500">
            The employee must use this exact Gmail address, whether they sign in with a password or with Google.
          </p>
          <Button
            type="submit"
            variant="add"
            icon="ri-send-plane-line"
            fullWidth={false}
            loading={submitting}
            loadingText="Sending…"
            disabled={submitting || !!existing}
          >
            Send invitation
          </Button>
        </div>
      </form>
    </section>
  );
}