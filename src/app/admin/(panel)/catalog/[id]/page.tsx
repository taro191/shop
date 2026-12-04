import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { adminCan, getAdmin } from "@/lib/admin-auth";
import { CatalogItemForm } from "@/components/admin/CatalogItemForm";
import { DeleteCatalogItemForm } from "@/components/admin/DeleteCatalogItemForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProductThumb } from "@/components/ui/ProductThumb";
import { catalogSourceInfo } from "@/lib/online-product-lookup";

export default async function AdminCatalogItemPage({ params }: PageProps<"/admin/catalog/[id]">) {
  const { id } = await params;
  const admin = await getAdmin();
  if (!admin) return null;
  const canEdit = adminCan(admin.role, "edit");

  const item = await prisma.catalogProduct.findUnique({ where: { id } });
  if (!item) notFound();
  const [group, stocking] = await Promise.all([
    item.groupKey
      ? prisma.catalogProduct.findMany({ where: { groupKey: item.groupKey, id: { not: item.id } }, orderBy: { name: "asc" } })
      : [],
    // Stores carrying it, matched the same way store pages match catalog rows.
    prisma.product.count({ where: item.barcode ? { barcode: item.barcode } : { name: item.name } }),
  ]);
  const source = catalogSourceInfo(item.source);

  return (
    <>
      <div className="px-5 pt-5 text-[12.5px] sm:px-8">
        <Link href="/admin/catalog" className="text-brand">
          ← คลังสินค้ากลาง
        </Link>
      </div>
      <PageHeader
        title={item.name}
        subtitle={`ที่มา: ${source?.label ?? (item.source === "admin" ? "ผู้ดูแลเพิ่มเอง" : item.source)} · มีในร้านค้า ${stocking} ร้าน`}
      />

      <div className="grid gap-4 px-5 pt-5 sm:px-8 lg:grid-cols-[1fr_320px]">
        <section className="rounded-2xl border border-border bg-white p-5">
          <CatalogItemForm item={item} readOnly={!canEdit} />
        </section>

        <div className="flex flex-col gap-4">
          <section className="flex justify-center rounded-2xl border border-border bg-white p-5">
            <ProductThumb src={item.imageUrl} size="lg" />
          </section>
          <section className="rounded-2xl border border-border bg-white p-5">
            <h2 className="mb-2 font-display text-[14px] font-semibold text-foreground">ขนาดอื่นในกลุ่มเดียวกัน</h2>
            {group.length === 0 ? (
              <p className="text-[12.5px] text-muted">ไม่มี</p>
            ) : (
              group.map((g) => (
                <Link key={g.id} href={`/admin/catalog/${g.id}`} className="block border-t border-border py-2 text-[12.5px] text-brand first:border-none">
                  {g.name}
                </Link>
              ))
            )}
          </section>
          {canEdit && <DeleteCatalogItemForm id={item.id} name={item.name} />}
        </div>
      </div>
    </>
  );
}
