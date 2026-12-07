import { Bone, CardGridSkeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading blog">
      <Bone className="h-9 w-48" />
      <Bone className="mt-3 h-4 w-80 max-w-full" />
      <Bone className="mt-6 h-10 w-full max-w-xl" />
      <div className="mt-8">
        <CardGridSkeleton count={3} tall />
      </div>
    </div>
  );
}