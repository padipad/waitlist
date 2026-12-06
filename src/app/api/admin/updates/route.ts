import { revalidatePath } from "next/cache";
import { audit, requireAdminApi } from "@/lib/admin";
import { fail, ok, readJson, sameOrigin, zodMessage } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";
import { updateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const [admin, denied] = await requireAdminApi();
  if (denied) return denied;
  const parsed = updateSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const d = parsed.data;
  let slug = slugify(d.title);
  if (await prisma.updatePost.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
  const post = await prisma.updatePost.create({
    data: { title: d.title, slug, excerpt: d.excerpt || null, body: d.body, status: d.status, publishedAt: d.status === "PUBLISHED" ? new Date() : null, authorId: admin!.user.id },
  });
  await audit(admin!.user.id, "update.create", "UpdatePost", post.id, { status: d.status });
  revalidatePath("/"); revalidatePath("/updates/[slug]", "page");
  return ok({ post });
}
