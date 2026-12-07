import { Bone } from "@/components/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading homestay" className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Bone className="aspect-[16/9] w-full rounded-xl" />
        <Bone className="h-9 w-2/3" />
        <Bone className="h-4 w-1/3" />
        <Bone className="h-28 w-full" />
        <Bone className="h-48 w-full max-w-sm" />
      </div>
      <Bone className="h-96 w-full rounded-xl" />
    </div>
  );
}