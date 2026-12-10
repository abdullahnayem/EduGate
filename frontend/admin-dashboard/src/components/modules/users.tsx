"use client";

import { useState } from "react";
import { KeyRound, Lock, LockOpen, Pencil, Plus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Badge, Callout, DataTable, EmptyState, PageHeader, Pagination, SearchInput, Toolbar } from "@/components/ui/data";
import type { Column } from "@/components/ui/data";
import { Checkbox, Input, Select } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useSearchField } from "@/hooks/use-search-field";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { apiList, apiSend, errorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/forms";
import type { ServerErrorResult } from "@/lib/forms";
import { fmtDateTime } from "@/lib/format";
import { ROLES } from "@/lib/types";
import type { AdminUser } from "@/lib/types";
import { ModalForm } from "@/components/shared/modal-form";

const ROLE_HELP: Record<string, string> = {
  SuperAdmin: "Everything, including user management.",
  Admin: "Content, leads and settings; can approve testimonials and verify statistics.",
  ContentEditor: "Edit website content and media. Cannot see leads or approve testimonials.",
  Counselor: "Work with enquiries, consultations and contact messages only.",
};

const createSchema = z.object({
  email: z.string().trim().min(1, "Enter an email address.").pipe(z.email("Enter a valid email address.")),
  fullName: z.string().trim().min(1, "Enter the full name.").max(120, "Use at most 120 characters."),
  role: z.enum(ROLES),
});
const editSchema = z.object({ fullName: z.string().trim().min(1, "Enter the full name.").max(120, "Use at most 120 characters."), role: z.enum(ROLES), isActive: z.boolean() });
type CreateValues = z.infer<typeof createSchema>;
type EditValues = z.infer<typeof editSchema>;

function CreateUserForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const { register, handleSubmit, watch, setError, formState: { errors, isDirty, isSubmitting } } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { email: "", fullName: "", role: "Counselor" } });
  const role = watch("role");
  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    try { await apiSend("POST", "/admin/users", { ...v, password: null }); toast.success("User created. An email with a link to set their password was queued."); onSaved(); } catch (e) { setErr(applyServerErrors(e, setError)); }
  });
  return (
    <ModalForm open title="New staff user" onClose={onClose} onSubmit={submit} saving={isSubmitting} dirty={isDirty} summary={err.summary} general={err.general} saveLabel="Create user">
      <Callout>The new user receives an email with a link to choose their own password. You never see or set it.</Callout>
      <Input label="Full name" required error={errors.fullName?.message} {...register("fullName")} />
      <Input label="Email" type="email" required autoComplete="off" error={errors.email?.message} {...register("email")} />
      <Select label="Role" required hint={ROLE_HELP[role]} error={errors.role?.message} {...register("role")}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select>
    </ModalForm>
  );
}

function EditUserForm({ user, isSelf, onClose, onSaved }: { user: AdminUser; isSelf: boolean; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const { register, handleSubmit, watch, control, setError, formState: { errors, isDirty, isSubmitting } } = useForm<EditValues>({ resolver: zodResolver(editSchema), defaultValues: { fullName: user.fullName, role: user.role ?? "Counselor", isActive: user.isActive } });
  const role = watch("role");
  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    try { await apiSend("PUT", `/admin/users/${user.id}`, v); toast.success("User updated."); onSaved(); } catch (e) { setErr(applyServerErrors(e, setError)); }
  });
  return (
    <ModalForm open title="Edit user" description={user.email} onClose={onClose} onSubmit={submit} saving={isSubmitting} dirty={isDirty} summary={err.summary} general={err.general}>
      {isSelf && <Callout tone="info">This is your own account. You cannot deactivate it or remove your SuperAdmin role.</Callout>}
      <Input label="Full name" required error={errors.fullName?.message} {...register("fullName")} />
      <Select label="Role" disabled={isSelf} hint={ROLE_HELP[role]} {...register("role")}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select>
      <Controller control={control} name="isActive" render={({ field }) => <Checkbox label="Active" hint="Inactive users cannot sign in and their sessions are ended." disabled={isSelf} checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />} />
    </ModalForm>
  );
}

export function UsersView() {
  const { user: me } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { values, page, set } = useUrlFilters(["q"] as const);
  const [text, setText] = useSearchField(values.q, (q) => set({ q }));
  const [editing, setEditing] = useState<AdminUser | "new" | null>(null);
  const q = useQuery({ ...values, page }, (signal) => apiList<AdminUser>("/admin/users", { search: values.q, page, pageSize: 20 }, signal));

  const resetAccess = async (u: AdminUser) => {
    if (!(await confirm({ title: "Reset access?", message: <>This ends all of <strong>{u.fullName}</strong>’s sessions and emails them a link to choose a new password.</>, confirmLabel: "Reset access", danger: true }))) return;
    try { await apiSend("POST", `/admin/users/${u.id}/reset-access`); toast.success("Reset link queued and sessions ended."); q.refetch(); } catch (e) { toast.error(errorMessage(e)); }
  };
  const unlock = async (u: AdminUser) => {
    try { await apiSend("POST", `/admin/users/${u.id}/unlock`); toast.success(`${u.fullName} was unlocked.`); q.refetch(); } catch (e) { toast.error(errorMessage(e)); }
  };

  const columns: Column<AdminUser>[] = [
    { key: "name", header: "User", cell: (u) => <span className="block"><span className="block font-medium">{u.fullName}{u.id === me?.id && <span className="ml-1.5 text-xs font-normal text-slate-500">(you)</span>}</span><span className="block text-xs text-slate-500">{u.email}</span></span> },
    { key: "role", header: "Role", cell: (u) => <Badge tone="gold">{u.role ?? "None"}</Badge> },
    { key: "state", header: "State", cell: (u) => <span className="flex flex-wrap gap-1">{u.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Inactive</Badge>}{u.isLockedOut && <Badge tone="red"><Lock className="h-3 w-3" aria-hidden="true" />Locked out</Badge>}</span> },
    { key: "last", header: "Last sign-in", hideOnTablet: true, className: "whitespace-nowrap text-slate-600", cell: (u) => fmtDateTime(u.lastLoginAt) },
    { key: "created", header: "Created", hideOnTablet: true, className: "whitespace-nowrap text-slate-600", cell: (u) => fmtDateTime(u.createdAt) },
    { key: "actions", header: <span className="sr-only">Actions</span>, className: "whitespace-nowrap text-right", cell: (u) => (
      <div className="flex justify-end gap-1">
        {u.isLockedOut && <Button size="sm" variant="secondary" onClick={() => unlock(u)}><LockOpen className="h-3.5 w-3.5" aria-hidden="true" />Unlock</Button>}
        <Button size="sm" variant="ghost" onClick={() => resetAccess(u)} aria-label={`Reset access for ${u.fullName}`}><KeyRound className="h-3.5 w-3.5" aria-hidden="true" />Reset access</Button>
        <Button size="icon" variant="ghost" aria-label={`Edit ${u.fullName}`} onClick={() => setEditing(u)}><Pencil className="h-4 w-4" /></Button>
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Users" description="Staff accounts. There is no public registration: every account is created here by a SuperAdmin."
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" aria-hidden="true" />New user</Button>} />
      <Toolbar><SearchInput value={text} onChange={setText} placeholder="Search name or email…" className="w-full sm:w-72" /></Toolbar>
      <DataTable caption="Staff users" columns={columns} rows={q.data?.items} rowKey={(u) => u.id} loading={q.loading} fetching={q.loading && !!q.data} error={q.error} onRetry={q.refetch} empty={<EmptyState title="No users found" />} />
      <Pagination meta={q.data?.meta} onPage={(p) => set({ page: p })} />
      {editing === "new" && <CreateUserForm onClose={() => setEditing(null)} onSaved={() => { setEditing(null); q.refetch(); }} />}
      {editing && editing !== "new" && <EditUserForm key={editing.id} user={editing} isSelf={editing.id === me?.id} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); q.refetch(); }} />}
    </>
  );
}
