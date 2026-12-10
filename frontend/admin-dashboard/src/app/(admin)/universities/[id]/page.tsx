import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UniversityEditor } from "@/components/modules/universities";

export const metadata: Metadata = { title: "Edit university" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  return <UniversityEditor id={id} />;
}
