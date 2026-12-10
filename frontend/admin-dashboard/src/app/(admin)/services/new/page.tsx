import type { Metadata } from "next";
import { ServiceEditor } from "@/components/modules/services";

export const metadata: Metadata = { title: "New service" };
export default function Page() { return <ServiceEditor id={null} />; }
