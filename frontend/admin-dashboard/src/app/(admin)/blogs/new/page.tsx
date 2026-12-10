import type { Metadata } from "next";
import { BlogEditor } from "@/components/modules/blogs";

export const metadata: Metadata = { title: "New post" };
export default function Page() { return <BlogEditor id={null} />; }
