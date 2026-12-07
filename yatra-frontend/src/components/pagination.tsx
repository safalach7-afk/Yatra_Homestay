import Link from "next/link";

type Props = {
  basePath: string;
  params: Record<string, string>; // the other query params to keep
  page: number;
  totalPages: number;
  pageParam?: string;
  hash?: string;
};

export function Pagination({ basePath, params, page, totalPages, pageParam = "page", hash }: Props) {
  if (totalPages <= 1) return null;

  function href(n: number) {
    const query = new URLSearchParams(params);
    if (n > 1) query.set(pageParam, String(n));
    else query.delete(pageParam);
    const qs = query.toString();
    return `${basePath}${qs ? `?${qs}` : ""}${hash ? `#${hash}` : ""}`;
  }

  const linkClass = "rounded-lg border border-stone-300 px-3 py-1.5 text-sm hover:bg-stone-100";
  const offClass = "rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-stone-300";

  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-4">
      {page > 1 ? (
        <Link href={href(page - 1)} className={linkClass}>← Previous</Link>
      ) : (
        <span className={offClass}>← Previous</span>
      )}
      <span className="text-sm text-stone-600">Page {page} of {totalPages}</span>
      {page < totalPages ? (
        <Link href={href(page + 1)} className={linkClass}>Next →</Link>
      ) : (
        <span className={offClass}>Next →</span>
      )}
    </nav>
  );
}