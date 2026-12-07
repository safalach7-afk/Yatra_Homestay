import { Bone, CardGridSkeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading homestays">
      <Bone className="h-9 w-64" />
      <Bone className="mt-6 h-44 w-full rounded-xl" />
      <Bone className="mt-6 h-4 w-32" />
      <div className="mt-4">
        <CardGridSkeleton />
      </div>
    </div>
  );
}