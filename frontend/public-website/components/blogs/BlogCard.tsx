import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { MediaImage } from "@/components/ui/MediaImage";
import type { BlogListItem } from "@/lib/api/types";
import { formatDate } from "@/lib/utils";

export function BlogCard({ post, priority = false }: { post: BlogListItem; priority?: boolean }) {
  const date = formatDate(post.publishedAt);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
      <div className="relative aspect-[3/2] overflow-hidden bg-navy-900">
        {post.featuredImage ? (
          <MediaImage media={post.featuredImage} fill priority={priority} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div aria-hidden className="flex h-full items-center justify-center font-display text-5xl text-gold-400/80">E</div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          {post.categoryName && <Badge tone="gold">{post.categoryName}</Badge>}
          {date && <time dateTime={post.publishedAt ?? undefined}>{date}</time>}
        </div>
        <h3 className="mt-3 text-xl leading-snug">
          <Link href={`/blogs/${post.slug}`} className="after:absolute after:inset-0 hover:text-navy-700">
            {post.title}
          </Link>
        </h3>
        {post.excerpt && <p className="mt-2 line-clamp-3 leading-7 text-slate-600">{post.excerpt}</p>}
        <span aria-hidden className="mt-auto pt-4 text-sm font-semibold text-navy-800">Read article →</span>
      </div>
    </article>
  );
}
