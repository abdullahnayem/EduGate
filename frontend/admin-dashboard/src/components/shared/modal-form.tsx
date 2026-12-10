"use client";

import { useId } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Dialog } from "@/components/ui/dialog";
import { FormErrorBanner } from "./form-bits";

/** Dialog wrapping a form: Esc / backdrop / Cancel ask before discarding unsaved edits. */
export function ModalForm({ open, title, description, onClose, onSubmit, saving, dirty, summary = [], general = null, saveLabel = "Save", size = "md", variant = "modal", children, extraFooter }: {
  open: boolean; title: string; description?: string; onClose: () => void; onSubmit: (e?: React.BaseSyntheticEvent) => void; saving: boolean; dirty: boolean;
  summary?: string[]; general?: string | null; saveLabel?: string; size?: "sm" | "md" | "lg" | "xl"; variant?: "modal" | "drawer"; children: ReactNode; extraFooter?: ReactNode;
}) {
  const formId = useId();
  const confirm = useConfirm();
  const requestClose = async () => {
    if (saving) return;
    if (dirty && !(await confirm({ title: "Discard unsaved changes?", message: "Your edits have not been saved.", confirmLabel: "Discard", danger: true }))) return;
    onClose();
  };
  return (
    <Dialog open={open} onClose={requestClose} title={title} description={description} size={size} variant={variant} dismissible={!dirty}
      footer={<>{extraFooter}<Button variant="secondary" onClick={requestClose} disabled={saving}>Cancel</Button><Button type="submit" form={formId} loading={saving}>{saveLabel}</Button></>}>
      <form id={formId} onSubmit={onSubmit} noValidate className="grid gap-4">
        <FormErrorBanner summary={summary} general={general} />
        {children}
      </form>
    </Dialog>
  );
}
