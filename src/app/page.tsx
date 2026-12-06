import Link from "next/link";
import { ContactOptions, Footer, Nav, SocialLinks } from "@/components/SiteChrome";
import { Cover } from "@/components/Cover";
import { Reveal, Stagger, StaggerItem } from "@/components/Reveal";
import { PathSection } from "@/components/PathSection";
import { IntroGate } from "@/components/IntroGate";
import { IntroScript } from "@/components/IntroScript";
import { MILESTONES } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const revalidate = 300;

async function latestUpdates() {
  try {
    return await prisma.updatePost.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 3 });
  } catch {
    return []; // the landing page must still render if the database is unreachable
  }
}

const FAQ = [
  ["What is Padi Pad?", "Padi Pad is being built as a digital home for African serialized fiction: a place where writers publish stories chapter by chapter and readers discover, follow and enjoy them."],
  ["Who can join the waitlist?", "Anyone who loves African stories. Join as a reader, a writer, or both. We're starting with Nigeria and welcome people from other African countries."],
  ["Is it free to join?", "Yes. Joining the waitlist is free and doesn't create a full Padi Pad account. We haven't announced pricing for the platform itself, and we'll tell you clearly before anything changes."],
  ["When does Padi Pad launch?", "We haven't set a launch date yet. Waitlist members will hear first, and those who opted in will get development updates along the way."],
  ["Will my story be published if I join as a writer?", "Joining the waitlist doesn't guarantee publication, editorial approval or promotional placement. It helps us understand the writers we hope to welcome as the platform takes shape."],
  ["Will writers be able to earn?", "We haven't decided how or whether monetization will work. We won't promise earnings before the rules are clear and written down."],
] as const;

export default async function Home() {
  const updates = await latestUpdates();
  return (
    <>
      <IntroScript />
      {/* mode: "hybrid" (scroll/tap OR auto-open) | "scroll" (wait for visitor) | "timed" (auto only) */}
      <IntroGate mode="hybrid" autoOpenMs={2400}>
      <Nav />
      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold/25 blur-2xl" />
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-24">
            <Reveal gate>
              <p className="mb-3 inline-block rounded-full bg-cream px-3 py-1 text-sm font-semibold text-leaf">Waitlist now open</p>
              <h1 className="text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">Where African stories find friends.</h1>
              <p className="mt-5 max-w-xl text-lg text-muted">Padi Pad is a digital home for serialized African fiction. Join the waitlist to read, write and help us build it from the very first chapter.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/join" className="btn btn-primary">Join the waitlist</Link>
                <Link href="/join?as=writer" className="btn btn-ghost">I’m a writer</Link>
              </div>
              <p className="hint mt-4">Free to join. No password needed.</p>
            </Reveal>
            <Reveal gate delay={0.15} className="mx-auto grid w-full max-w-md grid-cols-2 gap-4" >
              <div className="space-y-4"><Cover index={0} genre="Fantasy" /><Cover index={2} genre="Mystery" /></div>
              <div className="mt-8 space-y-4"><Cover index={1} genre="Romance" /><Cover index={3} genre="Historical" /></div>
            </Reveal>
          </div>
        </section>

        {/* About */}
        <section id="about" className="bg-cream">
          <div className="mx-auto max-w-4xl px-4 py-16 text-center">
            <Reveal>
              <h2 className="text-3xl font-bold sm:text-4xl">A home for stories told in installments</h2>
              <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">Serialized fiction lets writers share a story chapter by chapter and grow a readership as they go, and lets readers follow stories they can’t put down. Padi Pad is being designed for African voices, genres and histories, and for phones and limited data first.</p>
            </Reveal>
            <Stagger className="mt-10 grid gap-4 text-left sm:grid-cols-3">
              {[["For readers", "Discover compelling African fiction and follow stories as new chapters arrive.", "bg-gold"], ["For writers", "Publish original serialized stories and build an audience that grows with you.", "bg-orange"], ["Built for mobile", "Light, readable and respectful of your data, wherever you read.", "bg-leaf"]].map(([t, d, c]) => (
                <StaggerItem key={t}><div className="card card-lift h-full p-6"><span className={`mb-4 block h-1.5 w-10 rounded-full ${c}`} /><h3 className="text-xl font-bold">{t}</h3><p className="mt-2 text-muted">{d}</p></div></StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        <PathSection />

        {/* Founding community */}
        <section id="founding" className="mx-auto max-w-6xl px-4 py-16">
          <Reveal>
            <h2 className="text-3xl font-bold sm:text-4xl">Help build it. Be recognised for it.</h2>
            <p className="mt-4 max-w-2xl text-lg text-muted">Every verified friend you bring to the waitlist is counted when they confirm their email. Early supporters earn founding recognition, early-access opportunities and exclusive development updates.</p>
          </Reveal>
          <Stagger className="mt-8 grid gap-4 md:grid-cols-3">
            {MILESTONES.map((m) => (
              <StaggerItem key={m.threshold}>
                <div className="card card-lift h-full p-6">
                  <p className="font-serif text-4xl font-bold text-orange">{m.threshold}</p>
                  <p className="text-sm font-semibold uppercase tracking-wide text-muted">verified referrals</p>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div><dt className="font-bold">Readers</dt><dd className="text-muted">{m.readerLabel}</dd></div>
                    <div><dt className="font-bold">Writers</dt><dd className="text-muted">{m.writerLabel}</dd></div>
                  </dl>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
          <p className="hint mt-4">Recognition doesn’t guarantee publication, editorial approval or promotional placement for writers. There’s no public ranking.</p>
        </section>

        {/* Updates */}
        <section id="updates" className="bg-cream">
          <div className="mx-auto max-w-4xl px-4 py-16">
            <h2 className="text-3xl font-bold sm:text-4xl">Development updates</h2>
            {updates.length === 0 ? (
              <p className="mt-4 text-muted">No updates yet. We’ll share progress here as we build.</p>
            ) : (
              <ul className="mt-6 space-y-4">
                {updates.map((u) => (
                  <li key={u.id} className="card p-5">
                    <p className="hint">{u.publishedAt?.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>
                    <h3 className="mt-1 text-xl font-bold"><Link href={`/updates/${u.slug}`} className="hover:underline">{u.title}</Link></h3>
                    {u.excerpt && <p className="mt-2 text-muted">{u.excerpt}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="text-3xl font-bold sm:text-4xl">Questions, answered</h2>
          <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-white">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group p-5">
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 font-bold">{q}<span aria-hidden className="text-xl transition group-open:rotate-45">+</span></summary>
                <p className="mt-2 text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="mx-auto max-w-3xl px-4 pb-16 text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">Say hello</h2>
          <p className="mx-auto mt-3 max-w-xl text-lg text-muted">Questions, ideas, or a story you can’t wait to share? Reach the Padi Pad team on our social pages.</p>
          <div className="mt-6 flex justify-center"><ContactOptions /></div>
        </section>

        {/* CTA */}
        <section className="bg-ink text-ivory">
          <div className="mx-auto max-w-3xl px-4 py-16 text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">Your story starts here.</h2>
            <p className="mt-3 text-ivory/80">Join as a reader, a writer, or both.</p>
            <Link href="/join" className="btn btn-gold mt-6">Join the waitlist</Link>
            <div className="mt-8 flex justify-center"><SocialLinks tone="light" /></div>
          </div>
        </section>
      </main>
      <Footer />
      </IntroGate>
    </>
  );
}
