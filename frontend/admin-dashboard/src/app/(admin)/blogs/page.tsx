import type { Metadata } from "next";
import { BlogsList } from "@/components/modules/blogs";

export const metadata: Metadata = { title: "Blog posts" };
export default function Page() { return <BlogsList />; }
