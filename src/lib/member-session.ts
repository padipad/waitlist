import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { hashToken, newOpaqueToken } from "@/lib/crypto";
import { MEMBER_COOKIE, SESSION_TTL_MS } from "@/lib/constants";

const cookieBase = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
});

export async function createMemberSession(memberId: string) {
  const token = newOpaqueToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await prisma.waitlistMemberSession.create({ data: { memberId, tokenHash: hashToken(token), expiresAt } });
  const jar = await cookies();
  jar.set(MEMBER_COOKIE, token, { ...cookieBase(), expires: expiresAt });
}

export async function getMemberSession() {
  const jar = await cookies();
  const token = jar.get(MEMBER_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.waitlistMemberSession.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!session || session.expiresAt < new Date()) return null;
  await prisma.waitlistMemberSession.update({ where: { id: session.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
  return session;
}

export async function clearMemberSession() {
  const jar = await cookies();
  const token = jar.get(MEMBER_COOKIE)?.value;
  if (token) await prisma.waitlistMemberSession.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.set(MEMBER_COOKIE, "", { ...cookieBase(), maxAge: 0 });
}
