import type { Metadata } from "next";
import { PagesList } from "@/components/modules/pages";

export const metadata: Metadata = { title: "Pages" };
export default function Page() { return <PagesList />; }
