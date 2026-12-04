import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ADMIN_ROLE_LABELS, adminCan, getAdmin } from "@/lib/admin-auth";
import { adminLogoutAction } from "@/app/admin/actions";

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  const links = [
    { href: "/admin", label: "ภาพรวม" },
    { href: "/admin/stores", label: "ร้านค้า" },
    { href: "/admin/catalog", label: "คลังสินค้ากลาง" },
    ...(adminCan(admin.role, "super") ? [{ href: "/admin/users", label: "ผู้ดูแลระบบ" }] : []),
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="font-display text-[15px] font-semibold text-foreground">ผู้ดูแลระบบ</span>
            <nav className="flex flex-wrap gap-1">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-foreground/75 hover:bg-background">
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-[12.5px] text-muted">
            <span>
              {admin.name} · {ADMIN_ROLE_LABELS[admin.role]}
            </span>
            <form action={adminLogoutAction}>
              <button type="submit" className="rounded-lg border border-border px-3 py-1.5 font-semibold text-foreground/70">
                ออกจากระบบ
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1100px] pb-12">{children}</main>
    </div>
  );
}
