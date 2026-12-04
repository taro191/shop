import "server-only";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { ADMIN_COOKIE_NAME, ADMIN_SESSION_MAX_AGE_SECONDS, signAdminToken, verifyAdminToken } from "@/lib/session-token";
import type { AdminRole } from "@/generated/prisma/client";

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  SUPER: "ผู้ดูแลสูงสุด",
  EDITOR: "แก้ไขข้อมูลได้",
  VIEWER: "ดูได้อย่างเดียว",
};

/** What a role may do: "view" is everyone, "edit" changes stores and the catalog,
 * "super" also manages admin accounts. */
export type AdminLevel = "view" | "edit" | "super";

export function adminCan(role: AdminRole, level: AdminLevel) {
  if (level === "view") return true;
  if (level === "edit") return role === "SUPER" || role === "EDITOR";
  return role === "SUPER";
}

export async function createAdminSession(adminId: string) {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, await signAdminToken(adminId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  });
}

export async function destroyAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete({ name: ADMIN_COOKIE_NAME, path: "/admin" });
}

/** The signed-in, still-active admin, or null. */
export async function getAdmin() {
  const cookieStore = await cookies();
  const adminId = await verifyAdminToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
  if (!adminId) return null;
  const admin = await prisma.adminUser.findUnique({ where: { id: adminId } });
  return admin?.active ? admin : null;
}

/** The signed-in admin if their role allows `level`, for Server Actions. */
export async function requireAdmin(level: AdminLevel) {
  const admin = await getAdmin();
  return admin && adminCan(admin.role, level) ? admin : null;
}
