import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { api, ApiError } from "./api";
import type { Paginated, PostComment, PostDetail, PostSummary } from "./types";

export function getPosts(query: { search?: string; category?: string; page: number }) {
  return api<Paginated<PostSummary>>("/posts/", { query, revalidate: 60, tags: ["posts"] });
}

export function getCategories() {
  return api<string[]>("/post-categories/", { revalidate: 300 });
}

/** cache() lets generateMetadata and the page share one request. */
export const getPost = cache(async (slug: string): Promise<PostDetail> => {
  try {
    return await api<PostDetail>(`/posts/${encodeURIComponent(slug)}/`, {
      revalidate: 60,
      tags: [`post:${slug}`],
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
});

/** Approved comments only; Django hides the rest. */
export function getComments(slug: string, page: number) {
  return api<Paginated<PostComment>>(`/posts/${encodeURIComponent(slug)}/comments/`, {
    query: { page },
    revalidate: 30,
  });
}