import type { Metadata } from "next";
import { Footer, Nav } from "@/components/SiteChrome";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <>
      <Nav />
      <main id="main" className="mx-auto max-w-2xl px-4 py-12 leading-relaxed">
        <p className="rounded-xl bg-cream p-4 text-sm"><strong>Draft.</strong> Placeholder terms for the waitlist only. Legal review is required before launch.</p>
        <h1 className="mt-6 text-4xl font-bold">Waitlist terms</h1>
        <ul className="mt-6 list-disc space-y-3 pl-6">
          <li>Joining the waitlist is free and does not create a Padi Pad reading or writing account.</li>
          <li>Joining doesn’t guarantee access on any date, and no launch date has been set.</li>
          <li>Founding recognition and early-access opportunities depend on Padi Pad being able to deliver them. For writers, they never guarantee publication, editorial approval or promotional placement.</li>
          <li>Referrals count only when the referred person is new and verifies their email. Self-referrals and duplicate sign-ups aren’t counted.</li>
          <li>We may remove registrations we reasonably believe are fake or abusive.</li>
          <li>Writers keep ownership of their work. Publishing rights and licences will be set out in clear terms before any writer publishes on Padi Pad.</li>
        </ul>
      </main>
      <Footer />
    </>
  );
}
