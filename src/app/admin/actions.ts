"use server";

import { randomUUID, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { createAdminSession, destroyAdminSession, requireAdmin } from "@/lib/admin-auth";
import { PLAN_ORDER } from "@/lib/plan";
import { PRODUCT_CATEGORIES } from "@/lib/constants";

export type AdminFormState = { error?: string; ok?: string } | null;

const NO_PERMISSION = { error: "บัญชีของคุณไม่มีสิทธิ์แก้ไขส่วนนี้" };

function firstIssue(error: z.ZodError) {
  return { error: error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง" };
}

// ---------- Sign-in ----------

const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, "กรุณากรอกชื่อผู้ใช้"),
  password: z.string().min(1, "กรุณากรอกรหัสผ่าน"),
});

export async function adminLoginAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const parsed = loginSchema.safeParse({ username: formData.get("username"), password: formData.get("password") });
  if (!parsed.success) return firstIssue(parsed.error);

  const admin = await prisma.adminUser.findUnique({ where: { username: parsed.data.username } });
  if (!admin || !(await verifyPassword(parsed.data.password, admin.passwordHash))) {
    return { error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" };
  }
  if (!admin.active) return { error: "บัญชีนี้ถูกปิดใช้งานแล้ว" };

  await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await createAdminSession(admin.id);
  redirect("/admin");
}

export async function adminLogoutAction() {
  await destroyAdminSession();
  redirect("/admin/login");
}

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,30}$/, "ชื่อผู้ใช้ใช้ได้เฉพาะ a-z 0-9 . _ - ยาว 3–30 ตัว");
const passwordSchema = z.string().min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");

const setupSchema = z.object({
  token: z.string().min(1, "กรุณากรอกรหัสตั้งค่า"),
  username: usernameSchema,
  name: z.string().trim().min(1, "กรุณากรอกชื่อ"),
  password: passwordSchema,
});

/** Creates the first SUPER admin. Only works while there are no admins at all, and
 * only with the one-time code set in the ADMIN_SETUP_TOKEN environment variable. */
export async function adminSetupAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const expected = process.env.ADMIN_SETUP_TOKEN;
  if (!expected) return { error: "ยังไม่ได้ตั้งค่า ADMIN_SETUP_TOKEN บนเซิร์ฟเวอร์" };
  if ((await prisma.adminUser.count()) > 0) return { error: "ตั้งค่าผู้ดูแลระบบไปแล้ว กรุณาเข้าสู่ระบบ" };

  const parsed = setupSchema.safeParse({
    token: formData.get("token"),
    username: formData.get("username"),
    name: formData.get("name"),
    password: formData.get("password"),
  });
  if (!parsed.success) return firstIssue(parsed.error);

  const given = Buffer.from(parsed.data.token);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return { error: "รหัสตั้งค่าไม่ถูกต้อง" };

  const admin = await prisma.adminUser.create({
    data: {
      username: parsed.data.username,
      name: parsed.data.name,
      passwordHash: await hashPassword(parsed.data.password),
      role: "SUPER",
      lastLoginAt: new Date(),
    },
  });
  await createAdminSession(admin.id);
  redirect("/admin");
}

// ---------- Stores ----------

const storeSchema = z.object({
  storeId: z.string().min(1),
  plan: z.enum(PLAN_ORDER as [string, ...string[]], { message: "แพ็กเกจไม่ถูกต้อง" }),
  suspended: z.boolean(),
});

export async function updateStoreAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  if (!(await requireAdmin("edit"))) return NO_PERMISSION;
  const parsed = storeSchema.safeParse({
    storeId: formData.get("storeId"),
    plan: formData.get("plan"),
    suspended: formData.get("suspended") === "on",
  });
  if (!parsed.success) return firstIssue(parsed.error);

  const store = await prisma.store.findUnique({ where: { id: parsed.data.storeId } });
  if (!store) return { error: "ไม่พบร้านนี้" };
  await prisma.store.update({
    where: { id: store.id },
    data: {
      plan: parsed.data.plan,
      // Keep the original suspension date while it stays suspended.
      suspendedAt: parsed.data.suspended ? (store.suspendedAt ?? new Date()) : null,
    },
  });
  revalidatePath("/admin/stores");
  revalidatePath(`/admin/stores/${store.id}`);
  return { ok: "บันทึกแล้ว" };
}

// ---------- Shared catalog ----------

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

const catalogSchema = z.object({
  id: z.string().trim(),
  barcode: z
    .string()
    .trim()
    .regex(/^(\d{8,14})?$/, "บาร์โค้ดต้องเป็นตัวเลข 8–14 หลัก")
    .transform((v) => v || null),
  name: z.string().trim().min(1, "กรุณากรอกชื่อสินค้า").max(191),
  brand: optional(191),
  category: z.enum(PRODUCT_CATEGORIES as [string, ...string[]], { message: "หมวดหมู่ไม่ถูกต้อง" }),
  unit: z.string().trim().min(1, "กรุณากรอกหน่วย").max(30),
  size: optional(50),
  imageUrl: optional(500).refine((v) => !v || v.startsWith("https://"), "ลิงก์รูปต้องขึ้นต้นด้วย https://"),
  groupKey: optional(191),
});

/** Creates (no id) or updates a shared-catalog item. */
export async function saveCatalogItemAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  if (!(await requireAdmin("edit"))) return NO_PERMISSION;
  const parsed = catalogSchema.safeParse(Object.fromEntries(
    ["id", "barcode", "name", "brand", "category", "unit", "size", "imageUrl", "groupKey"].map((k) => [k, formData.get(k) ?? ""]),
  ));
  if (!parsed.success) return firstIssue(parsed.error);
  const { id, ...data } = parsed.data;

  if (data.barcode) {
    const clash = await prisma.catalogProduct.findUnique({ where: { barcode: data.barcode }, select: { id: true, name: true } });
    if (clash && clash.id !== id) return { error: `บาร์โค้ดนี้เป็นของ "${clash.name}" อยู่แล้ว` };
  }

  if (id) {
    await prisma.catalogProduct.update({ where: { id }, data });
    revalidatePath("/admin/catalog");
    revalidatePath(`/admin/catalog/${id}`);
    return { ok: "บันทึกแล้ว" };
  }
  const created = await prisma.catalogProduct.create({ data: { id: `admin-${randomUUID()}`, source: "admin", ...data } });
  revalidatePath("/admin/catalog");
  redirect(`/admin/catalog/${created.id}`);
}

export async function deleteCatalogItemAction(formData: FormData) {
  if (!(await requireAdmin("edit"))) return;
  const id = String(formData.get("id") ?? "");
  await prisma.catalogProduct.deleteMany({ where: { id } });
  revalidatePath("/admin/catalog");
  redirect("/admin/catalog");
}

// ---------- Admin accounts ----------

const roleSchema = z.enum(["SUPER", "EDITOR", "VIEWER"], { message: "สิทธิ์ไม่ถูกต้อง" });

const newAdminSchema = z.object({
  username: usernameSchema,
  name: z.string().trim().min(1, "กรุณากรอกชื่อ").max(100),
  password: passwordSchema,
  role: roleSchema,
});

export async function createAdminUserAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  if (!(await requireAdmin("super"))) return NO_PERMISSION;
  const parsed = newAdminSchema.safeParse({
    username: formData.get("username"),
    name: formData.get("name"),
    password: formData.get("password"),
    role: formData.get("role"),
  });
  if (!parsed.success) return firstIssue(parsed.error);
  if (await prisma.adminUser.findUnique({ where: { username: parsed.data.username } })) {
    return { error: "ชื่อผู้ใช้นี้มีอยู่แล้ว" };
  }
  await prisma.adminUser.create({
    data: {
      username: parsed.data.username,
      name: parsed.data.name,
      role: parsed.data.role,
      passwordHash: await hashPassword(parsed.data.password),
    },
  });
  revalidatePath("/admin/users");
  return { ok: `เพิ่มผู้ใช้ ${parsed.data.username} แล้ว` };
}

const editAdminSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "กรุณากรอกชื่อ").max(100),
  role: roleSchema,
  active: z.boolean(),
  password: z.union([z.literal(""), passwordSchema]),
});

export async function updateAdminUserAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const me = await requireAdmin("super");
  if (!me) return NO_PERMISSION;
  const parsed = editAdminSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    role: formData.get("role"),
    active: formData.get("active") === "on",
    password: formData.get("password") ?? "",
  });
  if (!parsed.success) return firstIssue(parsed.error);
  const { id, name, role, active, password } = parsed.data;

  // Don't let the last way in be locked out: you can't demote or disable yourself.
  if (id === me.id && (role !== "SUPER" || !active)) {
    return { error: "เปลี่ยนสิทธิ์หรือปิดบัญชีของตัวเองไม่ได้ ให้ผู้ดูแลสูงสุดคนอื่นทำแทน" };
  }

  await prisma.adminUser.update({
    where: { id },
    data: { name, role, active, ...(password ? { passwordHash: await hashPassword(password) } : {}) },
  });
  revalidatePath("/admin/users");
  return { ok: "บันทึกแล้ว" };
}
