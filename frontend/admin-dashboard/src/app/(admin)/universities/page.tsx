import type { Metadata } from "next";
import { UniversitiesList } from "@/components/modules/universities";

export const metadata: Metadata = { title: "Universities" };
export default function Page() { return <UniversitiesList />; }
