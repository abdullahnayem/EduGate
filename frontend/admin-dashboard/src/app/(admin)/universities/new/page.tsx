import type { Metadata } from "next";
import { UniversityEditor } from "@/components/modules/universities";

export const metadata: Metadata = { title: "New university" };
export default function Page() { return <UniversityEditor id={null} />; }
