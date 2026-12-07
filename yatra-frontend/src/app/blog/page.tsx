import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pagination } from "@/components/pagination";
import { inputClass, labelClass } from "@/components/styles";
import { ApiError } from "@/lib/api";
import { getCategories, getPosts } from "@/lib/blog";
import { first, toRecord, type SP } from "@/lib/search-params";
import { PAGE_SIZE } from "@/lib/stays";
import { PostCard } from "./post-card";

type Props = { searchParams: Promise<SP> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const category = first(await searchParams, "category");
  return {
    title: category ? `${category} stories` : "Travel blog",
    description: "Stories, tips and food from the villages of Nepal.",
  };
}

export default async function BlogPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = first(sp, "q");
  const category = first(sp, "category");
  const page = Math.max(1, Number(first(sp, "page")) || 1);

  let data;
  let categories: string[];
  try {
    [data, categories] = await Promise.all([
      getPosts({ search: q, category, page }),
      getCategories().catch(() => [] as string[]), // chips are optional; never break the page
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound(); // page number too high
    throw error;
  }

  function chipHref(value: string) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (value) params.set("category", value);
    const qs = params.toString();
    return `/blog${qs ? `?${qs}` : ""}`;
  }

  const chip = "rounded-full px-4 py-1.5 text-sm";

  return (
    <div>
      <h1 className="text-3xl font-bold">Travel blog</h1>
      <p className="mt-1 text-stone-600">Stories, tips and food from the villages of Nepal.</p>

      <form action="/blog" method="get" className="mt-6 flex flex-wrap items-end gap-3">
        {category && <input type="hidden" name="category" value={category} />}
        <div className="min-w-60 flex-1">
          <label htmlFor="blog-q" className={labelClass}>Search posts</label>
          <input id="blog-q" name="q" defaultValue={q} placeholder="Try “dal bhat” or “Bandipur”" className={inputClass} />
        </div>
        <button type="submit" className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800">
          Search
        </button>
        {(q || category) && (
          <Link href="/blog" className="rounded-lg px-4 py-2 text-sm text-stone-600 hover:bg-stone-100">Reset</Link>
        )}
      </form>

      {categories.length > 0 && (
        <nav aria-label="Categories" className="mt-5 flex flex-wrap gap-2">
          <Link
            href={chipHref("")}
            aria-current={!category ? "page" : undefined}
            className={`${chip} ${!category ? "bg-emerald-700 text-white" : "border border-stone-300 hover:bg-stone-100"}`}
          >
            All
          </Link>
          {categories.map((c) => {
            const active = c.toLowerCase() === category.toLowerCase();
            return (
              <Link
                key={c}
                href={chipHref(c)}
                aria-current={active ? "page" : undefined}
                className={`${chip} ${active ? "bg-emerald-700 text-white" : "border border-stone-300 hover:bg-stone-100"}`}
              >
                {c}
              </Link>
            );
          })}
        </nav>
      )}

      <p className="mt-6 text-sm text-stone-600">
        {data.count} {data.count === 1 ? "post" : "posts"}
        {q && ` matching “${q}”`}
      </p>

      {data.results.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-stone-300 p-10 text-center text-stone-600">
          No posts found. Try another search or category.
        </p>
      ) : (
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.results.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}

      <Pagination
        basePath="/blog"
        params={toRecord(sp, ["page"])}
        page={page}
        totalPages={Math.ceil(data.count / PAGE_SIZE)}
      />
    </div>
  );
}