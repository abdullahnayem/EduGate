import type { Metadata } from "next";
import { FaqsView } from "@/components/modules/faqs";

export const metadata: Metadata = { title: "FAQs" };
export default function Page() { return <FaqsView />; }
