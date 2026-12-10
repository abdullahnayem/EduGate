import type { LucideIcon } from "lucide-react";
import { BarChart3, Briefcase, CalendarClock, CircleHelp, FileText, GraduationCap, Globe, ImageIcon, Inbox, LayoutDashboard, MessageSquare, Newspaper, Quote, Settings, Signpost, Users } from "lucide-react";
import type { Role } from "./types";

export type Permission = "any" | "content" | "leads" | "settings" | "users" | "approve";

const PERMISSION_ROLES: Record<Permission, readonly Role[]> = {
  any: ["SuperAdmin", "Admin", "ContentEditor", "Counselor"],
  content: ["SuperAdmin", "Admin", "ContentEditor"],
  leads: ["SuperAdmin", "Admin", "Counselor"],
  settings: ["SuperAdmin", "Admin"],
  users: ["SuperAdmin"],
  approve: ["SuperAdmin", "Admin"],
};

export function hasPermission(roles: readonly string[] | undefined, perm: Permission): boolean {
  return !!roles?.some((r) => (PERMISSION_ROLES[perm] as readonly string[]).includes(r));
}

export interface NavItem { href: string; label: string; icon: LucideIcon; perm: Permission }
export interface NavGroup { label: string; items: NavItem[] }

export const NAV: NavGroup[] = [
  { label: "Overview", items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard, perm: "any" }] },
  {
    label: "Leads",
    items: [
      { href: "/enquiries", label: "Enquiries", icon: Inbox, perm: "leads" },
      { href: "/consultations", label: "Consultations", icon: CalendarClock, perm: "leads" },
      { href: "/messages", label: "Contact messages", icon: MessageSquare, perm: "leads" },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/universities", label: "Universities", icon: GraduationCap, perm: "content" },
      { href: "/destinations", label: "Destinations", icon: Globe, perm: "content" },
      { href: "/pages", label: "Pages", icon: FileText, perm: "content" },
      { href: "/services", label: "Services", icon: Briefcase, perm: "content" },
      { href: "/faqs", label: "FAQs", icon: CircleHelp, perm: "content" },
      { href: "/blogs", label: "Blog posts", icon: Newspaper, perm: "content" },
      { href: "/testimonials", label: "Testimonials", icon: Quote, perm: "content" },
      { href: "/statistics", label: "Statistics", icon: BarChart3, perm: "content" },
      { href: "/media", label: "Media library", icon: ImageIcon, perm: "content" },
    ],
  },
  {
    label: "Site",
    items: [
      { href: "/settings", label: "Site settings", icon: Settings, perm: "settings" },
      { href: "/redirects", label: "Redirects", icon: Signpost, perm: "settings" },
    ],
  },
  { label: "Administration", items: [{ href: "/users", label: "Users", icon: Users, perm: "users" }] },
];

/** Permission required for a pathname (longest matching nav item wins). */
export function permissionForPath(pathname: string): Permission {
  let best: NavItem | null = null;
  for (const g of NAV) for (const i of g.items) {
    if (i.href === "/") continue;
    if ((pathname === i.href || pathname.startsWith(`${i.href}/`)) && (!best || i.href.length > best.href.length)) best = i;
  }
  return best?.perm ?? "any";
}

export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (next.startsWith("/login") || next.startsWith("/forgot-password") || next.startsWith("/reset-password")) return "/";
  return next;
}
