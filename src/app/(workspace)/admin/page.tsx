import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin-dashboard";
export default async function Admin() { const result = await requireRole(["SUPER_ADMIN"]); if (!result.session) redirect("/dashboard"); return <AdminDashboard />; }
