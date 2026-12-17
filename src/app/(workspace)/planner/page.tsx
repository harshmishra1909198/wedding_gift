import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Dashboard from "../dashboard/page";
export default async function Planner() { const session = await auth(); if (!["PLANNER", "SUPER_ADMIN"].includes(session?.user?.role || "")) redirect("/dashboard"); return <Dashboard />; }
