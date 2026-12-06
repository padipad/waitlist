import type { Metadata } from "next";
import { JoinFlow } from "@/components/JoinFlow";
import { Footer, Nav } from "@/components/SiteChrome";

export const metadata: Metadata = { title: "Join the waitlist", description: "Join the Padi Pad waitlist as a reader, a writer, or both." };

export default function JoinPage() {
  return (
    <>
      <Nav />
      <main id="main" className="px-4 py-10 sm:py-16"><JoinFlow /></main>
      <Footer />
    </>
  );
}
