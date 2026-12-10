import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DestinationEditor } from "@/components/modules/destinations";

export const metadata: Metadata = { title: "Edit destination" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  return <DestinationEditor id={id} />;
}
