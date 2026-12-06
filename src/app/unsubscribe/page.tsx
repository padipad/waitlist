import type { Metadata } from "next";
import { Footer, Nav } from "@/components/SiteChrome";
import { UnsubscribeClient } from "@/components/UnsubscribeClient";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <>
      <Nav />
      <main id="main" className="mx-auto max-w-xl px-4 py-10 sm:py-16">
        <h1 className="mb-4 text-3xl font-bold sm:text-4xl">Unsubscribe</h1>
        {token ? <UnsubscribeClient token={token} /> : <p>This unsubscribe link is missing its token.</p>}
      </main>
      <Footer />
    </>
  );
}
