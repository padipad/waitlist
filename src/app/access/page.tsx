import type { Metadata } from "next";
import { AccessClient } from "@/components/AccessClient";
import { Footer, Nav } from "@/components/SiteChrome";
import { ProfileLinkRequest } from "@/components/ProfileLinkRequest";

export const metadata: Metadata = { title: "Open your profile", robots: { index: false } };
export const dynamic = "force-dynamic";

// The emailed link lands here; the token is only spent when the person taps the button
// (a POST), so email link-scanners that merely GET the page can't burn the one-time token.
export default async function AccessPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <>
      <Nav />
      <main id="main" className="mx-auto max-w-xl px-4 py-10 sm:py-16">
        {token ? <AccessClient token={token} /> : (
          <div className="space-y-5"><h1 className="text-3xl font-bold">Link missing</h1><ProfileLinkRequest /></div>
        )}
      </main>
      <Footer />
    </>
  );
}
