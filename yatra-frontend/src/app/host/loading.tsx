import { Bone, ListSkeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <Bone className="h-9 w-56" />
      <div className="mt-6">
        <ListSkeleton />
      </div>
    </div>
  );
}