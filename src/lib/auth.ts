import "server-only";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "@/lib/session-token";

export type { SessionPayload };

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSession(payload: SessionPayload) {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}

/** Full current user + store, scoped for use in Server Components / Actions. Returns null if not signed in. */
export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { store: true, branch: true },
  });
  if (!user || user.storeId !== session.storeId || !user.active || user.store.suspendedAt) return null;
  return user;
}

/** Session + a role check, for Server Actions restricted to the store owner
 * (staff management, branches, billing, audit log, store settings). */
export async function requireOwnerSession() {
  const session = await getSession();
  if (!session) return { session: null, user: null } as const;
  const user = await prisma.user.findUnique({ where: { id: session.userId }, include: { store: true } });
  if (!user || user.storeId !== session.storeId || !user.active || user.role !== "OWNER" || user.store.suspendedAt) {
    return { session: null, user: null } as const;
  }
  return { session, user } as const;
}
