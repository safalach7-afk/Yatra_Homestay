export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse space-y-6">
      <div className="h-9 w-64 rounded bg-stone-200" />
      <div className="h-4 w-96 max-w-full rounded bg-stone-200" />
      <div className="grid gap-6 pt-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-64 rounded-xl bg-stone-200" />
        ))}
      </div>
    </div>
  );
}