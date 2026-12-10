import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MessageDetailView } from "@/components/modules/messages";

export const metadata: Metadata = { title: "Message" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  return <MessageDetailView id={id} />;
}
