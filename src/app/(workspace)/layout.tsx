import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"><nav aria-label="Workspace" className="mb-9 flex flex-wrap gap-5 border-b border-ivory-300 pb-4 text-sm"><Link href="/dashboard">My celebrations</Link><Link href="/events/new">Create event</Link><Link href="/settings">Account</Link>{session.user.role === "PLANNER" && <Link href="/planner">Planner workspace</Link>}{session.user.role === "SUPER_ADMIN" && <Link href="/admin">Admin</Link>}</nav>{children}</div>;
}
