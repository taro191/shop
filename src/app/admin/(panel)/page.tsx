import Link from "next/link";
import { prisma } from "@/lib/db";
import { addDays } from "@/lib/date";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatTile } from "@/components/ui/StatTile";

export default async function AdminOverviewPage() {
  const weekAgo = addDays(new Date(), -7);
  const [stores, suspended, newStores, activeStores, users, catalogItems] = await Promise.all([
    prisma.store.count(),
    prisma.store.count({ where: { suspendedAt: { not: null } } }),
    prisma.store.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.store.count({ where: { auditLogs: { some: { createdAt: { gte: weekAgo } } } } }),
    prisma.user.count(),
    prisma.catalogProduct.count(),
  ]);

  return (
    <>
      <PageHeader title="ภาพรวมระบบ" subtitle="ร้านค้าทั้งหมดและคลังสินค้ากลาง" />
      <div className="grid grid-cols-2 gap-3 px-5 pt-5 sm:grid-cols-3 sm:px-8">
        <StatTile label="ร้านค้าทั้งหมด" value={String(stores)} />
        <StatTile label="ใช้งานใน 7 วัน" value={String(activeStores)} />
        <StatTile label="สมัครใหม่ใน 7 วัน" value={String(newStores)} />
        <StatTile label="ร้านที่ถูกระงับ" value={String(suspended)} />
        <StatTile label="ผู้ใช้ร้านค้าทั้งหมด" value={String(users)} />
        <StatTile label="สินค้าในคลังกลาง" value={String(catalogItems)} />
      </div>
      <div className="flex flex-wrap gap-2.5 px-5 pt-5 sm:px-8">
        <Link href="/admin/stores" className="rounded-[10px] bg-brand px-4 py-2.5 text-[13px] font-semibold text-white">
          จัดการร้านค้า
        </Link>
        <Link href="/admin/catalog" className="rounded-[10px] border border-brand px-4 py-2.5 text-[13px] font-semibold text-brand">
          จัดการคลังสินค้ากลาง
        </Link>
      </div>
    </>
  );
}
