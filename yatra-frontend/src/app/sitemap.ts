import type { MetadataRoute } from "next";
import { api } from "@/lib/api";
import { siteUrl } from "@/lib/site";
import type { Paginated } from "@/lib/types";

type Item = { slug: string; published_at?: string };

async function allItems(path: string): Promise<Item[]> {
  const out: Item[] = [];
  for (let page = 1; page <= 50; page++) {
    const data = await api<Paginated<Item>>(path, { query: { page }, revalidate: 3600 });
    out.push(...data.results);
    if (!data.next) break;
  }
  return out;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages: MetadataRoute.Sitemap = [
    { url: base, priority: 1 },
    { url: `${base}/homestays`, priority: 0.9 },
    { url: `${base}/blog`, priority: 0.7 },
  ];

  try {
    const [stays, posts] = await Promise.all([allItems("/homestays/"), allItems("/posts/")]);
    return [
      ...pages,
      ...stays.map((s) => ({ url: `${base}/homestays/${s.slug}`, priority: 0.8 })),
      ...posts.map((p) => ({
        url: `${base}/blog/${p.slug}`,
        lastModified: p.published_at,
        priority: 0.6,
      })),
    ];
  } catch {
    return pages;
  }
}