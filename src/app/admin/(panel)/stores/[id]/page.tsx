import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { adminCan, getAdmin } from "@/lib/admin-auth";
import { updateStoreAction } from "@/app/admin/actions";
import { AdminForm, adminInputClass, adminLabelClass } from "@/components/admin/AdminForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatTile } from "@/components/ui/StatTile";
import { addDays } from "@/lib/date";
import { formatBaht, formatThaiDate, formatThaiTime } from "@/lib/format";
import { PLAN_INFO, PLAN_ORDER } from "@/lib/plan";

export default async function AdminStorePage({ params }: PageProps<"/admin/stores/[id]">) {
  const { id } = await params;
  const admin = await getAdmin();
  if (!admin) return null;
  const canEdit = adminCan(admin.role, "edit");

  const store = await prisma.store.findUnique({
    where: { id },
    include: {
      users: { orderBy: [{ role: "asc" }, { createdAt: "asc" }], include: { branch: { select: { name: true } } } },
      branches: { select: { id: true, name: true } },
      _count: { select: { products: true, customers: true } },
    },
  });
  if (!store) notFound();

  const monthAgo = addDays(new Date(), -30);
  const [sales, recentLogs] = await Promise.all([
    prisma.incomeTransaction.aggregate({ where: { storeId: id, soldAt: { gte: monthAgo } }, _sum: { amount: true }, _count: true }),
    prisma.auditLog.findMany({ where: { storeId: id }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);

  return (
    <>
      <div className="px-5 pt-5 text-[12.5px] sm:px-8">
        <Link href="/admin/stores" className="text-brand">
          ← ร้านค้าทั้งหมด
        </Link>
      </div>
      <PageHeader title={store.name} subtitle={`สมัครเมื่อ ${formatThaiDate(store.createdAt)} · ${store.branches.length} สาขา`} />

      <div className="grid grid-cols-2 gap-3 px-5 pt-5 sm:grid-cols-4 sm:px-8">
        <StatTile label="ยอดขาย 30 วัน" value={`฿${formatBaht(sales._sum.amount ?? 0)}`} hint={`${sales._count} บิล`} />
        <StatTile label="สินค้า" value={String(store._count.products)} />
        <StatTile label="ลูกค้าสมาชิก" value={String(store._count.customers)} />
        <StatTile label="ผู้ใช้" value={String(store.users.length)} />
      </div>

      <div className="grid gap-4 px-5 pt-5 sm:px-8 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="mb-4 font-display text-[15px] font-semibold text-foreground">แพ็กเกจและสถานะ</h2>
          <AdminForm action={updateStoreAction} readOnly={!canEdit}>
            <input type="hidden" name="storeId" value={store.id} />
            <div>
              <label className={adminLabelClass}>แพ็กเกจ</label>
              <select name="plan" defaultValue={store.plan} className={adminInputClass}>
                {PLAN_ORDER.map((p) => (
                  <option key={p} value={p}>
                    {PLAN_INFO[p].label} (฿{PLAN_INFO[p].price}/เดือน)
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2.5 text-[13px] text-foreground">
              <input type="checkbox" name="suspended" defaultChecked={!!store.suspendedAt} className="h-4 w-4 accent-danger" />
              ระงับการใช้งานร้านนี้ (ผู้ใช้ทุกคนของร้านเข้าระบบไม่ได้)
            </label>
            {store.suspendedAt && <p className="text-[12px] text-danger">ระงับตั้งแต่ {formatThaiDate(store.suspendedAt)}</p>}
          </AdminForm>
        </section>

        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="mb-3 font-display text-[15px] font-semibold text-foreground">ผู้ใช้ของร้าน</h2>
          {store.users.map((u) => (
            <div key={u.id} className="flex items-center justify-between gap-3 border-t border-border py-2.5 text-[13px] first:border-none">
              <div>
                <div className="font-medium text-foreground">
                  {u.name} {!u.active && <span className="text-[11px] text-danger">(ปิดใช้งาน)</span>}
                </div>
                <div className="text-[12px] text-muted">
                  {u.phone}
                  {u.branch && ` · ${u.branch.name}`}
                </div>
              </div>
              <span className="text-[12px] text-muted">{u.role === "OWNER" ? "เจ้าของร้าน" : "พนักงาน"}</span>
            </div>
          ))}
        </section>
      </div>

      <section className="mx-5 mt-4 rounded-2xl border border-border bg-white p-5 sm:mx-8">
        <h2 className="mb-3 font-display text-[15px] font-semibold text-foreground">กิจกรรมล่าสุด</h2>
        {recentLogs.length === 0 ? (
          <p className="text-[13px] text-muted">ยังไม่มีกิจกรรม</p>
        ) : (
          recentLogs.map((log) => (
            <div key={log.id} className="flex flex-wrap justify-between gap-2 border-t border-border py-2 text-[12.5px] first:border-none">
              <span className="text-foreground">
                {log.userName}: {log.summary}
              </span>
              <span className="text-muted">
                {formatThaiDate(log.createdAt)} {formatThaiTime(log.createdAt)}
              </span>
            </div>
          ))
        )}
      </section>
    </>
  );
}
