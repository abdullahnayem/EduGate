import type { Metadata } from "next";
import { UsersView } from "@/components/modules/users";

export const metadata: Metadata = { title: "Users" };
export default function Page() { return <UsersView />; }
