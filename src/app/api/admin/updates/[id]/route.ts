import { revalidatePath } from "next/cache";
import { audit, requireAdminApi } from "@/lib/admin";
import { fail, ok, readJson, sameOrigin, zodMessage } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { updateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const [admin, denied] = await requireAdminApi();
  if (denied) return denied;
  const { id } = await ctx.params;
  const parsed = updateSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const d = parsed.data;
  const existing = await prisma.updatePost.findUnique({ where: { id } });
  if (!existing) return fail("Update not found.", 404);
  const post = await prisma.updatePost.update({
    where: { id },
    data: {
      title: d.title, excerpt: d.excerpt || null, body: d.body, status: d.status,
      publishedAt: d.status === "PUBLISHED" ? existing.publishedAt ?? new Date() : null,
    },
  });
  await audit(admin!.user.id, "update.edit", "UpdatePost", id, { status: d.status });
  revalidatePath("/"); revalidatePath("/updates/[slug]", "page");
  return ok({ post });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const [admin, denied] = await requireAdminApi();
  if (denied) return denied;
  const { id } = await ctx.params;
  await prisma.updatePost.deleteMany({ where: { id } });
  await audit(admin!.user.id, "update.delete", "UpdatePost", id);
  revalidatePath("/"); revalidatePath("/updates/[slug]", "page");
  return ok();
}
