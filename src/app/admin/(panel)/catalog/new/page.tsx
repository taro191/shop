import Link from "next/link";
import { redirect } from "next/navigation";
import { adminCan, getAdmin } from "@/lib/admin-auth";
import { CatalogItemForm } from "@/components/admin/CatalogItemForm";
import { PageHeader } from "@/components/ui/PageHeader";

export default async function AdminNewCatalogItemPage() {
  const admin = await getAdmin();
  if (!admin || !adminCan(admin.role, "edit")) redirect("/admin/catalog");

  return (
    <>
      <div className="px-5 pt-5 text-[12.5px] sm:px-8">
        <Link href="/admin/catalog" className="text-brand">
          ← คลังสินค้ากลาง
        </Link>
      </div>
      <PageHeader title="เพิ่มสินค้าในคลังกลาง" />
      <section className="mx-5 mt-5 max-w-[720px] rounded-2xl border border-border bg-white p-5 sm:mx-8">
        <CatalogItemForm readOnly={false} />
      </section>
    </>
  );
}
