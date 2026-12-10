import type { Metadata } from "next";
import { SettingsView } from "@/components/modules/settings";

export const metadata: Metadata = { title: "Site settings" };
export default function Page() { return <SettingsView />; }
