import type { Metadata } from "next";
import { RedirectsView } from "@/components/modules/redirects";

export const metadata: Metadata = { title: "Redirects" };
export default function Page() { return <RedirectsView />; }
