"use client";

import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "./cn";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** "modal" = centred; "drawer" = slides in from the right */
  variant?: "modal" | "drawer";
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
  /** false = backdrop click does not close (use for dirty forms) */
  dismissible?: boolean;
  /** raise above other dialogs (confirm dialogs) */
  layer?: number;
  /** drawer only: which edge it slides from */
  side?: "left" | "right";
  /** no header/body chrome; children render the whole panel (used for the mobile navigation) */
  bare?: boolean;
  panelClassName?: string;
}

const sizeClass = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl", "2xl": "max-w-6xl" } as const;
const drawerSize = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-2xl", xl: "max-w-4xl", "2xl": "max-w-5xl" } as const;

let openCount = 0;
/** Open dialogs, innermost last. Only the innermost reacts to Escape or traps focus. */
const stack: symbol[] = [];

export function Dialog({ open, onClose, title, description, children, footer, variant = "modal", size = "md", dismissible = true, layer = 0, side = "right", bare = false, panelClassName }: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const me = Symbol("dialog");
    stack.push(me);
    const onDocKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== me) return;
      if (e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); onCloseRef.current(); return; }
      // Focus fell out of the dialog (for example the control that had it was removed): pull it back in.
      if (e.key === "Tab" && panelRef.current && !panelRef.current.contains(document.activeElement)) {
        e.preventDefault();
        panelRef.current.querySelector<HTMLElement>(FOCUSABLE)?.focus();
      }
    };
    document.addEventListener("keydown", onDocKey);
    openCount += 1;
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;
    const t = setTimeout(() => {
      const auto = panel?.querySelector<HTMLElement>("[data-autofocus]");
      const first = auto ?? panel?.querySelector<HTMLElement>(FOCUSABLE.replace("a[href], ", "")) ?? panel;
      first?.focus();
    }, 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onDocKey);
      stack.splice(stack.indexOf(me), 1);
      openCount -= 1;
      if (openCount <= 0) { openCount = 0; document.body.style.overflow = ""; }
      previous?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const nodes = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter((n) => n.offsetParent !== null || n === document.activeElement);
    if (nodes.length === 0) { e.preventDefault(); return; }
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === panelRef.current)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  };

  const isDrawer = variant === "drawer";
  return createPortal(
    <div className={cn("fixed inset-0 flex", isDrawer ? (side === "left" ? "justify-start" : "justify-end") : "items-center justify-center p-3 sm:p-6")} style={{ zIndex: 60 + layer * 10 }}>
      <div className="absolute inset-0 bg-navy-950/50 [animation:eg-fade_.15s_ease-out]" onMouseDown={dismissible ? onClose : undefined} aria-hidden="true" />
      <div
        ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descId : undefined} tabIndex={-1}
        onKeyDown={onKeyDown}
        className={cn(
          "relative flex w-full flex-col shadow-2xl outline-none", bare ? undefined : "bg-white",
          isDrawer ? cn("h-full", side === "left" ? "[animation:eg-slide-in-left_.2s_ease-out]" : "[animation:eg-slide-in_.2s_ease-out]", drawerSize[size]) : cn("max-h-full rounded-xl [animation:eg-pop_.18s_ease-out]", sizeClass[size]),
          panelClassName,
        )}
      >
        {bare ? children : (<>
        <header className="flex items-start justify-between gap-4 border-b border-navy-100 px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-navy-900">{title}</h2>
            {description && <p id={descId} className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="-mr-1.5 rounded-md p-1.5 text-slate-500 hover:bg-navy-50 hover:text-navy-900">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-navy-100 bg-mist/60 px-5 py-3 sm:rounded-b-xl">{footer}</footer>}
        </>)}
      </div>
    </div>,
    document.body,
  );
}

export function Modal(props: Omit<DialogProps, "variant">) { return <Dialog {...props} variant="modal" />; }
export function Drawer(props: Omit<DialogProps, "variant">) { return <Dialog {...props} variant="drawer" />; }
