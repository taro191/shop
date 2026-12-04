import { redirect } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { adminSetupAction } from "@/app/admin/actions";
import { AdminForm, adminInputClass, adminLabelClass } from "@/components/admin/AdminForm";
import { AdminAuthCard } from "@/components/admin/AdminAuthCard";
import { PasswordInput } from "@/components/ui/PasswordInput";

/** One-time creation of the first SUPER admin, guarded by ADMIN_SETUP_TOKEN. */
export default async function AdminSetupPage() {
  // Check the database on every request, not once at build time.
  await connection();
  if ((await prisma.adminUser.count()) > 0) redirect("/admin/login");

  return (
    <AdminAuthCard title="ตั้งค่าผู้ดูแลคนแรก" subtitle="ใช้ได้ครั้งเดียว ต้องใช้รหัสตั้งค่า (ADMIN_SETUP_TOKEN) ที่ตั้งไว้บนเซิร์ฟเวอร์">
      <AdminForm action={adminSetupAction} submitLabel="สร้างบัญชีผู้ดูแลสูงสุด">
        <div>
          <label className={adminLabelClass}>รหัสตั้งค่า</label>
          <PasswordInput name="token" autoComplete="off" required className={adminInputClass} />
        </div>
        <div>
          <label className={adminLabelClass}>ชื่อผู้ใช้ (a-z 0-9 . _ -)</label>
          <input name="username" autoComplete="username" required className={adminInputClass} />
        </div>
        <div>
          <label className={adminLabelClass}>ชื่อที่แสดง</label>
          <input name="name" required className={adminInputClass} />
        </div>
        <div>
          <label className={adminLabelClass}>รหัสผ่าน (อย่างน้อย 8 ตัว)</label>
          <PasswordInput name="password" autoComplete="new-password" required className={adminInputClass} />
        </div>
      </AdminForm>
    </AdminAuthCard>
  );
}
