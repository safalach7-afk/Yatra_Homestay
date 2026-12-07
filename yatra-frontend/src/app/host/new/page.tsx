import { requireRole } from "@/lib/session";
import { HomestayForm } from "../homestay-form";

export const metadata = { title: "New listing" };

export default async function NewListing() {
  await requireRole("host");

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold">New listing</h1>
      <p className="mt-1 text-stone-600">You can add photos right after saving.</p>
      <div className="mt-6">
        <HomestayForm />
      </div>
    </div>
  );
}