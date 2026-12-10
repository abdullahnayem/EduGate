"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/data";
import { Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { apiSend, errorMessage } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import type { Note, StaffMember } from "@/lib/types";

export function NotesPanel({ notes, endpoint, onAdded, title = "Internal notes" }: { notes: Note[]; endpoint: string; onAdded: (n: Note) => void; title?: string }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const note = text.trim();
    if (!note) { setError("Write a note first."); return; }
    if (note.length > 4000) { setError("Notes are limited to 4000 characters."); return; }
    setBusy(true); setError(undefined);
    try {
      const created = await apiSend<Note>("POST", endpoint, { note });
      onAdded(created); setText(""); toast.success("Note added.");
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <Card>
      <h2 className="text-sm font-semibold text-navy-900">{title}</h2>
      <p className="mt-0.5 text-xs text-slate-500">Only staff can see notes. They are never shown to the student.</p>
      <form onSubmit={submit} className="mt-3 grid gap-2">
        <Textarea aria-label="New note" rows={3} placeholder="Add a note…" value={text} onChange={(e) => setText(e.target.value)} error={error} />
        <div className="flex justify-end"><Button type="submit" size="sm" loading={busy}>Add note</Button></div>
      </form>
      {notes.length === 0 ? <EmptyState title="No notes yet" /> : (
        <ul className="mt-3 space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="rounded-md border border-navy-100 bg-mist/60 px-3 py-2.5">
              <p className="whitespace-pre-wrap break-words text-sm text-ink">{n.note}</p>
              <p className="mt-1 text-xs text-slate-500">{n.authorName ?? "System"} · {fmtDateTime(n.createdAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function AssignCard({ assignedToUserId, assignedToName, staff, endpoint, onAssigned }: {
  assignedToUserId: string | null; assignedToName: string | null; staff: StaffMember[]; endpoint: string; onAssigned: (res: unknown) => void;
}) {
  const toast = useToast();
  const [value, setValue] = useState(assignedToUserId ?? "");
  const [busy, setBusy] = useState(false);
  const dirty = value !== (assignedToUserId ?? "");
  const save = async () => {
    setBusy(true);
    try {
      const res = await apiSend<unknown>("PUT", endpoint, { userId: value || null });
      onAssigned(res); toast.success(value ? "Assigned." : "Unassigned.");
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  return (
    <Card>
      <h2 className="text-sm font-semibold text-navy-900">Assigned to</h2>
      <p className="mt-0.5 text-xs text-slate-500">Currently: <strong className="text-ink">{assignedToName ?? "Nobody"}</strong></p>
      <div className="mt-3 grid gap-2">
        <Select aria-label="Assign to staff member" value={value} onChange={(e) => setValue(e.target.value)}>
          <option value="">Unassigned</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
        </Select>
        <Button size="sm" variant="secondary" disabled={!dirty} loading={busy} onClick={save}>Save assignment</Button>
      </div>
    </Card>
  );
}
