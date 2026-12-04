import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { ADMIN_ROLE_LABELS, adminCan, getAdmin } from "@/lib/admin-auth";
import { createAdminUserAction, updateAdminUserAction } from "@/app/admin/actions";
import { AdminForm, adminInputClass, adminLabelClass } from "@/components/admin/AdminForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { formatThaiDate, formatThaiTime } from "@/lib/format";

const ROLES = ["VIEWER", "EDITOR", "SUPER"] as const;

const ROLE_HELP = {
  VIEWER: "ดูข้อมูลร้านค้าและคลังกลางได้ แก้ไขไม่ได้",
  EDITOR: "แก้แพ็กเกจ/ระงับร้าน และแก้คลังสินค้ากลางได้",
  SUPER: "ทำได้ทุกอย่าง รวมถึงเพิ่มและกำหนดสิทธิ์ผู้ดูแล",
};

/** Platform admin accounts — SUPER admins only. */
export default async function AdminUsersPage() {
  const me = await getAdmin();
  if (!me || !adminCan(me.role, "super")) redirect("/admin");

  const admins = await prisma.adminUser.findMany({ orderBy: [{ active: "desc" }, { createdAt: "asc" }] });

  return (
    <>
      <PageHeader title="ผู้ดูแลระบบ" subtitle="บัญชีสำหรับเข้า /admin แยกจากบัญชีร้านค้า" />

      <div className="grid gap-4 px-5 pt-5 sm:px-8 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-3">
          {admins.map((a) => (
            <section key={a.id} className="rounded-2xl border border-border bg-white p-5">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-display text-[15px] font-semibold text-foreground">
                  {a.username} {a.id === me.id && <span className="text-[12px] font-normal text-muted">(คุณ)</span>}
                </span>
                <span className="text-[12px] text-muted">
                  เข้าล่าสุด {a.lastLoginAt ? `${formatThaiDate(a.lastLoginAt)} ${formatThaiTime(a.lastLoginAt)}` : "-"}
                </span>
              </div>
              <AdminForm action={updateAdminUserAction} className="grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="id" value={a.id} />
                <div>
                  <label className={adminLabelClass}>ชื่อที่แสดง</label>
                  <input name="name" defaultValue={a.name} required className={adminInputClass} />
                </div>
                <div>
                  <label className={adminLabelClass}>สิทธิ์</label>
                  <select name="role" defaultValue={a.role} className={adminInputClass}>
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ADMIN_ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={adminLabelClass}>ตั้งรหัสผ่านใหม่ (เว้นว่างถ้าไม่เปลี่ยน)</label>
                  <PasswordInput name="password" autoComplete="new-password" className={adminInputClass} />
                </div>
                <label className="flex items-center gap-2.5 self-end pb-2.5 text-[13px] text-foreground">
                  <input type="checkbox" name="active" defaultChecked={a.active} className="h-4 w-4 accent-brand" />
                  เปิดใช้งานบัญชี
                </label>
              </AdminForm>
            </section>
          ))}
        </div>

        <section className="self-start rounded-2xl border border-border bg-white p-5">
          <h2 className="mb-4 font-display text-[15px] font-semibold text-foreground">เพิ่มผู้ดูแล</h2>
          <AdminForm action={createAdminUserAction} resetOnSuccess submitLabel="เพิ่มผู้ใช้">
            <div>
              <label className={adminLabelClass}>ชื่อผู้ใช้ (a-z 0-9 . _ -)</label>
              <input name="username" autoComplete="off" required className={adminInputClass} />
            </div>
            <div>
              <label className={adminLabelClass}>ชื่อที่แสดง</label>
              <input name="name" required className={adminInputClass} />
            </div>
            <div>
              <label className={adminLabelClass}>รหัสผ่าน (อย่างน้อย 8 ตัว)</label>
              <PasswordInput name="password" autoComplete="new-password" required className={adminInputClass} />
            </div>
            <div>
              <label className={adminLabelClass}>สิทธิ์</label>
              <select name="role" defaultValue="VIEWER" className={adminInputClass}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ADMIN_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <ul className="flex flex-col gap-1 text-[11.5px] text-muted">
              {ROLES.map((r) => (
                <li key={r}>
                  <b className="text-foreground/75">{ADMIN_ROLE_LABELS[r]}:</b> {ROLE_HELP[r]}
                </li>
              ))}
            </ul>
          </AdminForm>
        </section>
      </div>
    </>
  );
}
