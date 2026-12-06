import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fail } from "@/lib/http";

/** Server-side authorization: a valid Better Auth session AND the admin role. */
export async function getAdminSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  const user = session?.user as (typeof session extends infer S ? S extends { user: infer U } ? U : never : never) & { role?: string; banned?: boolean } | undefined;
  if (!session || !user || user.role !== "admin" || user.banned) return null;
  return { session, user };
}

export async function requireAdminPage() {
  const a = await getAdminSession();
  if (!a) redirect("/admin/login");
  return a;
}

/** For route handlers: returns [admin, null] or [null, Response]. */
export async function requireAdminApi() {
  const a = await getAdminSession();
  return a ? ([a, null] as const) : ([null, fail("Unauthorized.", 401)] as const);
}

export async function audit(actorUserId: string, action: string, entityType: string, entityId?: string | null, details?: Record<string, unknown>) {
  await prisma.adminAuditLog.create({
    data: { actorUserId, action, entityType, entityId: entityId ?? null, details: (details ?? undefined) as never },
  });
}
