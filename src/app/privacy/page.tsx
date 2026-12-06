import type { Metadata } from "next";
import { Footer, Nav } from "@/components/SiteChrome";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = { title: "Privacy notice" };

export default function Privacy() {
  return (
    <>
      <Nav />
      <main id="main" className="mx-auto max-w-2xl px-4 py-12 leading-relaxed">
        <p className="rounded-xl bg-cream p-4 text-sm"><strong>Draft.</strong> This notice describes what the waitlist does today. It must be reviewed by a qualified privacy adviser (Nigeria Data Protection Act 2023 / NDPC GAID) and finalised before public launch.</p>
        <h1 className="mt-6 text-4xl font-bold">Privacy notice</h1>
        <h2 className="mt-8 text-2xl font-bold">What we collect</h2>
        <p className="mt-2">Your email address, whether you joined as a reader, writer or both, and the optional profile details you choose to give: first name, country, reading or writing preferences and, for writers, an optional pen name and whether you have a story ready. We also record the referral link or campaign you arrived from.</p>
        <h2 className="mt-8 text-2xl font-bold">Why</h2>
        <p className="mt-2">To confirm your email, run the waitlist, understand which stories and writers to prioritise, recognise referrals, and — only if you opt in — send product updates. Verification and registration messages are service messages and are separate from marketing.</p>
        <h2 className="mt-8 text-2xl font-bold">Marketing emails</h2>
        <p className="mt-2">Promotional updates are sent only if you tick the separate, unticked-by-default option. Every marketing email has an unsubscribe link. Unsubscribing stops promotional email but keeps your waitlist place.</p>
        <h2 className="mt-8 text-2xl font-bold">Who processes your data</h2>
        <p className="mt-2">Hosting (Vercel), database (Neon), transactional email (Resend) and, for opted-in updates, email campaigns (Brevo). Some of these providers may process data outside Nigeria.</p>
        <h2 className="mt-8 text-2xl font-bold">Analytics</h2>
        <p className="mt-2">We use first-party, privacy-conscious counts of visits and sign-up steps. We don’t use Google Analytics and we don’t store raw IP addresses or email addresses in analytics.</p>
        <h2 className="mt-8 text-2xl font-bold">Your rights</h2>
        <p className="mt-2">You can ask to access, correct or delete your data, or object to processing. Contact us on <a className="underline" href={SITE.x}>X ({SITE.xHandle})</a> or <a className="underline" href={SITE.instagram}>Instagram ({SITE.instagramHandle})</a>{SITE.supportEmail ? <>, or email <a className="underline" href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a></> : ". A dedicated privacy email address should be published here before launch"}.</p>
        <h2 className="mt-8 text-2xl font-bold">Age</h2>
        <p className="mt-2">A minimum age and any guardian-consent process are still to be confirmed. Please don’t join if you’re under the age that will be set out here before launch.</p>
      </main>
      <Footer />
    </>
  );
}
