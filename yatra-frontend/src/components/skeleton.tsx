export function Bone({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-stone-200 ${className}`} />;
}

export function CardGridSkeleton({ count = 6, tall = false }: { count?: number; tall?: boolean }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-stone-200 bg-white">
          <Bone className={`${tall ? "aspect-[16/9]" : "aspect-[4/3]"} rounded-none`} />
          <div className="space-y-3 p-4">
            <Bone className="h-5 w-3/4" />
            <Bone className="h-4 w-1/2" />
            <Bone className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
          <Bone className="h-5 w-1/3" />
          <Bone className="h-4 w-2/3" />
          <Bone className="h-4 w-1/4" />
        </div>
      ))}
    </div>
  );
}