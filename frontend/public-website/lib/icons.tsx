import {
  Award, BookOpen, Briefcase, Compass, FileCheck, GraduationCap, Globe2, HeartHandshake, Home, Landmark, Languages,
  Plane, Search, ShieldCheck, Sparkles, Users, Wallet, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  compass: Compass,
  "book-open": BookOpen,
  "file-check": FileCheck,
  plane: Plane,
  award: Award,
  briefcase: Briefcase,
  "graduation-cap": GraduationCap,
  globe: Globe2,
  users: Users,
  home: Home,
  wallet: Wallet,
  languages: Languages,
  search: Search,
  shield: ShieldCheck,
  handshake: HeartHandshake,
  landmark: Landmark,
  sparkles: Sparkles,
};

/** Renders the Lucide icon for an API icon name (e.g. "compass"), with a sensible default. */
export function ServiceIcon({ name, className }: { name: string | null | undefined; className?: string }) {
  const Icon: LucideIcon = (name && ICONS[name.toLowerCase()]) || GraduationCap;
  return <Icon aria-hidden className={className} />;
}
