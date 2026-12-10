import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EnquiryDetailView } from "@/components/modules/enquiries";

export const metadata: Metadata = { title: "Enquiry" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  return <EnquiryDetailView id={id} />;
}
