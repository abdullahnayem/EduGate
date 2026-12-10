import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageEditor } from "@/components/modules/pages";

export const metadata: Metadata = { title: "Edit page" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  return <PageEditor id={id} />;
}
