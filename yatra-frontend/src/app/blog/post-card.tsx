import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { PostSummary } from "@/lib/types";

export function PostCard({ post }: { post: PostSummary }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:shadow-md"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-emerald-100 to-stone-200">
        {post.cover_image && (
          <Image
            src={post.cover_image}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <span className="w-fit rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-900">
          {post.category}
        </span>
        <h2 className="mt-3 text-lg font-semibold leading-snug">{post.title}</h2>
        <p className="mt-2 line-clamp-3 flex-1 text-sm text-stone-600">{post.excerpt}</p>
        <p className="mt-4 text-xs text-stone-500">
          {post.author_name} · {formatDate(post.published_at)}
        </p>
      </div>
    </Link>
  );
}