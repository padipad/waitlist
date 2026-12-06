import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Footer, Nav } from "@/components/SiteChrome";
import { prisma } from "@/lib/prisma";

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };

async function getPost(slug: string) {
  try { return await prisma.updatePost.findFirst({ where: { slug, status: "PUBLISHED" } }); } catch { return null; }
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPost((await params).slug);
  return p ? { title: p.title, description: p.excerpt ?? undefined } : {};
}

export default async function UpdatePage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  return (
    <>
      <Nav />
      <main id="main" className="mx-auto max-w-2xl px-4 py-12">
        <Link href="/#updates" className="text-sm underline">← All updates</Link>
        <p className="hint mt-6">{post.publishedAt?.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>
        <h1 className="mt-1 text-4xl font-bold">{post.title}</h1>
        {/* Plain text rendered as paragraphs: no raw HTML is ever injected. */}
        <div className="mt-6 space-y-4 text-lg leading-relaxed">
          {post.body.split(/\n{2,}/).map((para, i) => <p key={i} className="whitespace-pre-line">{para}</p>)}
        </div>
      </main>
      <Footer />
    </>
  );
}
