import { prisma } from "@/lib/prisma";
import { UpdatesManager } from "@/components/AdminClient";

export default async function UpdatesAdmin() {
  const posts = await prisma.updatePost.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-6"><h1 className="text-3xl font-bold">Development updates</h1>
      <UpdatesManager posts={posts.map((p) => ({ id: p.id, title: p.title, excerpt: p.excerpt, body: p.body, status: p.status }))} /></div>
  );
}
