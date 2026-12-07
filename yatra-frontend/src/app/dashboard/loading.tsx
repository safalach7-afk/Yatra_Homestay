import { Bone, ListSkeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading bookings">
      <Bone className="h-9 w-48" />
      <Bone className="mt-6 h-8 w-full max-w-md rounded-full" />
      <div className="mt-6">
        <ListSkeleton />
      </div>
    </div>
  );
}