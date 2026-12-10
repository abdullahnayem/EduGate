import type { Metadata } from "next";
import { MessagesList } from "@/components/modules/messages";

export const metadata: Metadata = { title: "Contact messages" };
export default function Page() { return <MessagesList />; }
