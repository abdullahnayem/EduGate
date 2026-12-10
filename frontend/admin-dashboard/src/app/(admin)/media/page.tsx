import type { Metadata } from "next";
import { MediaLibrary } from "@/components/modules/media";

export const metadata: Metadata = { title: "Media library" };
export default function Page() { return <MediaLibrary />; }
