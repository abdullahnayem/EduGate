import type { Metadata } from "next";
import { DestinationsList } from "@/components/modules/destinations";

export const metadata: Metadata = { title: "Destinations" };
export default function Page() { return <DestinationsList />; }
