import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getAdmin } from "@/lib/admin-auth";
import { adminLoginAction } from "@/app/admin/actions";
import { AdminForm, adminInputClass, adminLabelClass } from "@/components/admin/AdminForm";
import { AdminAuthCard } from "@/components/admin/AdminAuthCard";
import { PasswordInput } from "@/components/ui/PasswordInput";

export default async function AdminLoginPage() {
  if (await getAdmin()) redirect("/admin");
  const noAdmins = (await prisma.adminUser.count()) === 0;

  return (
    <AdminAuthCard title="เข้าสู่ระบบผู้ดูแล" subtitle="สำหรับผู้ดูแลระบบร้านชำครบวงจร (แยกจากบัญชีร้านค้า)">
      <AdminForm action={adminLoginAction} submitLabel="เข้าสู่ระบบ">
        <div>
          <label className={adminLabelClass}>ชื่อผู้ใช้</label>
          <input name="username" autoComplete="username" required className={adminInputClass} />
        </div>
        <div>
          <label className={adminLabelClass}>รหัสผ่าน</label>
          <PasswordInput name="password" autoComplete="current-password" required className={adminInputClass} />
        </div>
      </AdminForm>
      {noAdmins && (
        <p className="mt-5 text-center text-[12.5px] text-muted">
          ยังไม่มีผู้ดูแลระบบ —{" "}
          <Link href="/admin/setup" className="font-semibold text-brand underline">
            ตั้งค่าผู้ดูแลคนแรก
          </Link>
        </p>
      )}
    </AdminAuthCard>
  );
}
