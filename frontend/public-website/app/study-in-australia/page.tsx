import type { Metadata } from "next";
import { DestinationPage, destinationMetadata } from "@/components/destination/DestinationPage";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return destinationMetadata("study-in-australia");
}

export default function Page() {
  return <DestinationPage slug="study-in-australia" />;
}
