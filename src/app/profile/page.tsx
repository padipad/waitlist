import type { Metadata } from "next";
import { Footer, Nav } from "@/components/SiteChrome";
import { ProfileClient } from "@/components/ProfileClient";
import { ProfileLinkRequest } from "@/components/ProfileLinkRequest";
import { getMemberSession } from "@/lib/member-session";
import { getMemberState } from "@/lib/waitlist";

export const metadata: Metadata = { title: "Your profile", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const s = await getMemberSession();
  const member = s ? await getMemberState(s.memberId) : null;
  return (
    <>
      <Nav />
      <main id="main" className="mx-auto max-w-xl px-4 py-10 sm:py-16">
        {member ? <ProfileClient member={member} /> : (
          <div className="space-y-5">
            <h1 className="text-3xl font-bold sm:text-4xl">Manage your profile</h1>
            <p className="text-muted">For your privacy, profiles open through a secure link we email to you. Enter the email you joined with.</p>
            <ProfileLinkRequest />
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
