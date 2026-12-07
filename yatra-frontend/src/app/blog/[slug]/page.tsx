import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Pagination } from "@/components/pagination";
import { getComments, getPost } from "@/lib/blog";
import { formatDate } from "@/lib/format";
import { first, toRecord, type SP } from "@/lib/search-params";
import { getSession } from "@/lib/session";
import { PAGE_SIZE } from "@/lib/stays";
import { CommentForm } from "./comment-form";
import { FeaturedStayCard } from "./featured-stay";
import { cleanPostHtml } from "@/lib/html";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug); // shares the request with the page below
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.published_at,
      images: post.cover_image ? [post.cover_image] : undefined,
    },
  };
}

export default async function PostPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const post = await getPost(slug);
  const commentPage = Math.max(1, Number(first(sp, "cpage")) || 1);

  const [session, comments] = await Promise.all([
    getSession(),
    getComments(slug, commentPage).catch(() => null), // a bad ?cpage= or an outage hides comments only
  ]);
  

  return (
    <article className="mx-auto max-w-3xl">
      <header>
        <Link
          href={`/blog?category=${encodeURIComponent(post.category)}`}
          className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
        >
          {post.category}
        </Link>
        <h1 className="mt-3 text-4xl font-bold leading-tight">{post.title}</h1>
        <p className="mt-2 text-sm text-stone-500">
          By {post.author_name} · {formatDate(post.published_at)}
        </p>
      </header>

      {post.cover_image && (
        <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-xl bg-stone-200">
          <Image
            src={post.cover_image}
            alt=""
            fill
            priority
            sizes="(min-width: 768px) 768px, 100vw"
            className="object-cover"
          />
        </div>
      )}

      <div
        className="post-body mt-8 text-lg leading-relaxed text-stone-800"
        dangerouslySetInnerHTML={{ __html: cleanPostHtml(post.body) }}
      />

      {post.featured_stay && (
        <div className="mt-10">
          <FeaturedStayCard stay={post.featured_stay} />
        </div>
      )}

      <section id="comments" className="mt-12 border-t border-stone-200 pt-8">
        <h2 className="text-2xl font-semibold">
          Comments{comments && comments.count > 0 && ` (${comments.count})`}
        </h2>

        {!comments ? (
          <p className="mt-4 text-stone-600">Comments could not be loaded right now.</p>
        ) : comments.results.length === 0 ? (
          <p className="mt-4 text-stone-600">No comments yet. Be the first to share your thoughts.</p>
        ) : (
          <>
            <ul className="mt-5 space-y-5">
              {comments.results.map((c) => (
                <li key={c.id} className="border-b border-stone-200 pb-5 last:border-0">
                  <p className="text-sm">
                    <span className="font-medium">{c.user_name}</span>
                    <span className="text-stone-500"> · {formatDate(c.created_at)}</span>
                  </p>
                  <p className="mt-1 whitespace-pre-line text-stone-700">{c.body}</p>
                </li>
              ))}
            </ul>
            <Pagination
              basePath={`/blog/${post.slug}`}
              params={toRecord(sp, ["cpage"])}
              page={commentPage}
              totalPages={Math.ceil(comments.count / PAGE_SIZE)}
              pageParam="cpage"
              hash="comments"
            />
          </>
        )}

        <div className="mt-8">
          {session ? (
            <CommentForm slug={post.slug} />
          ) : (
            <p className="rounded-lg bg-stone-100 p-4 text-stone-700">
              <Link
                href={`/login?next=${encodeURIComponent(`/blog/${post.slug}#comments`)}`}
                className="font-medium text-emerald-700 hover:underline"
              >
                Log in
              </Link>{" "}
              to join the conversation.
            </p>
          )}
        </div>
      </section>
    </article>
  );
}