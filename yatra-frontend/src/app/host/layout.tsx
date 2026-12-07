import { getPendingCount } from "@/lib/host";
import { getSession } from "@/lib/session";
import { HostNav } from "./host-nav";

export default async function HostLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (session?.role !== "host") return <>{children}</>; // the page redirects

  const pendingCount = await getPendingCount();

  return (
    <div>
      <HostNav pendingCount={pendingCount} />
      {children}
    </div>
  );
}