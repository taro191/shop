import Link from "next/link";
import { prisma } from "@/lib/db";
import { adminCan, getAdmin } from "@/lib/admin-auth";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterChips } from "@/components/ui/FilterChips";
import { SearchBox } from "@/components/ui/SearchBox";
import { ProductThumb } from "@/components/ui/ProductThumb";
import { PRODUCT_CATEGORIES } from "@/lib/constants";

const PAGE_SIZE = 50;

export default async function AdminCatalogPage({ searchParams }: PageProps<"/admin/catalog">) {
  const admin = await getAdmin();
  if (!admin) return null;

  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const category = typeof params.category === "string" ? params.category : "ทั้งหมด";
  const page = Math.max(1, Number(params.page) || 1);

  const where = {
    ...(category !== "ทั้งหมด" ? { category } : {}),
    ...(q ? { OR: [{ name: { contains: q } }, { brand: { contains: q } }, { barcode: q }, { groupKey: q }] } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.catalogProduct.count({ where }),
    prisma.catalogProduct.findMany({
      where,
      orderBy: [{ popularity: "desc" }, { name: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (n: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (category !== "ทั้งหมด") sp.set("category", category);
    if (n > 1) sp.set("page", String(n));
    const qs = sp.toString();
    return qs ? `/admin/catalog?${qs}` : "/admin/catalog";
  };

  return (
    <>
      <PageHeader
        title="คลังสินค้ากลาง"
        subtitle={`${total} รายการ`}
        action={
          adminCan(admin.role, "edit") && (
            <Link href="/admin/catalog/new" className="rounded-[10px] bg-brand px-4 py-2.5 text-[13px] font-semibold text-white">
              + เพิ่มสินค้า
            </Link>
          )
        }
      />
      <div className="flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <FilterChips basePath="/admin/catalog" paramName="category" options={["ทั้งหมด", ...PRODUCT_CATEGORIES]} current={category} otherParams={{ q }} />
        <SearchBox action="/admin/catalog" placeholder="ชื่อ ยี่ห้อ หรือบาร์โค้ด..." defaultValue={q} hiddenParams={{ category: category !== "ทั้งหมด" ? category : undefined }} />
      </div>

      <div className="mx-5 mt-4 overflow-hidden rounded-2xl border border-border bg-white sm:mx-8">
        {items.length === 0 ? (
          <div className="px-5 py-10 text-center text-[13px] text-muted">ไม่พบสินค้า</div>
        ) : (
          items.map((item) => (
            <Link
              key={item.id}
              href={`/admin/catalog/${item.id}`}
              className="flex items-center gap-3 border-t border-border px-5 py-2.5 first:border-none hover:bg-background"
            >
              <ProductThumb src={item.imageUrl} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px] font-medium text-foreground">{item.name}</div>
                <div className="text-[11.5px] text-muted">
                  {[item.brand, item.category, `หน่วย${item.unit}`, item.barcode, item.groupKey && "มีกลุ่มขนาด"].filter(Boolean).join(" · ")}
                </div>
              </div>
            </Link>
          ))
        )}
      </div>

      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4 text-[13px]">
          {page > 1 && (
            <Link href={pageHref(page - 1)} className="font-semibold text-brand">
              ก่อนหน้า
            </Link>
          )}
          <span className="text-muted">
            หน้า {page} / {pageCount}
          </span>
          {page < pageCount && (
            <Link href={pageHref(page + 1)} className="font-semibold text-brand">
              ถัดไป
            </Link>
          )}
        </div>
      )}
    </>
  );
}
