import { Bone } from "@/components/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading post" className="mx-auto max-w-3xl space-y-5">
      <Bone className="h-5 w-24" />
      <Bone className="h-10 w-3/4" />
      <Bone className="h-4 w-40" />
      <Bone className="aspect-[16/9] w-full rounded-xl" />
      <Bone className="h-4 w-full" />
      <Bone className="h-4 w-full" />
      <Bone className="h-4 w-2/3" />
    </div>
  );
}