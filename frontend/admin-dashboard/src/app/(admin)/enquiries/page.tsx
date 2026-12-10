import type { Metadata } from "next";
import { EnquiriesList } from "@/components/modules/enquiries";

export const metadata: Metadata = { title: "Enquiries" };
export default function Page() { return <EnquiriesList />; }
