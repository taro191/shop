import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatThaiDate } from "@/lib/format";
import { planName } from "@/lib/plan";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchBox } from "@/components/ui/SearchBox";

const PAGE_SIZE = 50;

export default async function AdminStoresPage({ searchParams }: PageProps<"/admin/stores">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const page = Math.max(1, Number(params.page) || 1);

  // A store matches by its name or any of its users' name or phone.
  const where = q
    ? { OR: [{ name: { contains: q } }, { users: { some: { OR: [{ phone: { contains: q } }, { name: { contains: q } }] } } }] }
    : {};
  const [total, stores] = await Promise.all([
    prisma.store.count({ where }),
    prisma.store.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        users: { where: { role: "OWNER" }, select: { name: true, phone: true }, take: 1 },
        _count: { select: { users: true, products: true } },
      },
    }),
  ]);
  const lastActivity = await prisma.auditLog.groupBy({
    by: ["storeId"],
    where: { storeId: { in: stores.map((s) => s.id) } },
    _max: { createdAt: true },
  });
  const lastActive = new Map(lastActivity.map((a) => [a.storeId, a._max.createdAt]));
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader title="ร้านค้า" subtitle={`ทั้งหมด ${total} ร้าน`} />
      <div className="px-5 pt-5 sm:px-8">
        <SearchBox action="/admin/stores" placeholder="ชื่อร้าน ชื่อหรือเบอร์เจ้าของ..." defaultValue={q} />
      </div>

      <div className="mx-5 mt-4 overflow-hidden rounded-2xl border border-border bg-white sm:mx-8">
        <div className="hidden grid-cols-[2fr_1.6fr_1fr_0.8fr_0.8fr_1fr] gap-3 border-b border-border px-5 py-3 text-[11.5px] text-muted md:grid">
          <span>ร้าน</span>
          <span>เจ้าของ</span>
          <span>แพ็กเกจ</span>
          <span>ผู้ใช้</span>
          <span>สินค้า</span>
          <span>ใช้งานล่าสุด</span>
        </div>
        {stores.length === 0 ? (
          <div className="px-5 py-10 text-center text-[13px] text-muted">ไม่พบร้านค้า</div>
        ) : (
          stores.map((s) => {
            const owner = s.users[0];
            const active = lastActive.get(s.id);
            return (
              <Link
                key={s.id}
                href={`/admin/stores/${s.id}`}
                className="flex flex-col gap-1 border-t border-border px-5 py-3 first:border-none hover:bg-background md:grid md:grid-cols-[2fr_1.6fr_1fr_0.8fr_0.8fr_1fr] md:items-center md:gap-3"
              >
                <span className="flex flex-wrap items-center gap-2 text-[13.5px] font-medium text-foreground">
                  {s.name}
                  {s.suspendedAt && <span className="rounded bg-danger-light px-1.5 py-0.5 text-[10.5px] font-semibold text-danger">ระงับ</span>}
                </span>
                <span className="text-[12.5px] text-muted">{owner ? `${owner.name} · ${owner.phone}` : "-"}</span>
                <span className="text-[12.5px] text-foreground/80">{planName(s.plan)}</span>
                <span className="text-[12.5px] text-muted">{s._count.users} คน</span>
                <span className="text-[12.5px] text-muted">{s._count.products} รายการ</span>
                <span className="text-[12.5px] text-muted">{active ? formatThaiDate(active) : "-"}</span>
              </Link>
            );
          })
        )}
      </div>

      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4 text-[13px]">
          {page > 1 && <Link href={`/admin/stores?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page - 1) })}`} className="font-semibold text-brand">ก่อนหน้า</Link>}
          <span className="text-muted">
            หน้า {page} / {pageCount}
          </span>
          {page < pageCount && <Link href={`/admin/stores?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page + 1) })}`} className="font-semibold text-brand">ถัดไป</Link>}
        </div>
      )}
    </>
  );
}
