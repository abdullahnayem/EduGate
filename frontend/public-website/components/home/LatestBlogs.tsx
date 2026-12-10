import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BlogCard } from "@/components/blogs/BlogCard";
import { Section, SectionHeading } from "@/components/ui/Section";
import type { BlogListItem } from "@/lib/api/types";

export function LatestBlogs({ posts }: { posts: BlogListItem[] }) {
  if (posts.length === 0) return null;
  return (
    <Section tone="mist" labelledBy="blogs-title">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading id="blogs-title" eyebrow="Latest from the blog" title="Guides and updates" />
        <Link href="/blogs" className="inline-flex items-center gap-2 font-semibold text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-4">
          All articles <ArrowRight aria-hidden className="h-4 w-4" />
        </Link>
      </div>
      <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <li key={p.id}>
            <BlogCard post={p} />
          </li>
        ))}
      </ul>
    </Section>
  );
}
