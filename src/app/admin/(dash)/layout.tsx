import Link from "next/link";
import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/admin";
import { Logo } from "@/components/Logo";
import { AdminSignOut } from "@/components/AdminClient";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const LINKS = [["/admin", "Overview"], ["/admin/members", "Members"], ["/admin/updates", "Updates"], ["/admin/campaigns", "Campaigns"], ["/admin/audit", "Audit log"]];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdminPage();
  return (
    <div className="min-h-screen bg-cream/40">
      <header className="border-b border-line bg-ivory">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <nav aria-label="Admin" className="flex flex-wrap gap-1 text-sm font-semibold">
            {LINKS.map(([href, label]) => <Link key={href} href={href} className="rounded-full px-3 py-2 hover:bg-cream">{label}</Link>)}
          </nav>
          <div className="flex items-center gap-3 text-sm"><span className="hidden text-muted sm:inline">{user.email}</span><AdminSignOut /></div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
