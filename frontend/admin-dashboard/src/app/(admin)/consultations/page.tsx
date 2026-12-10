import type { Metadata } from "next";
import { ConsultationsList } from "@/components/modules/consultations";

export const metadata: Metadata = { title: "Consultations" };
export default function Page() { return <ConsultationsList />; }
