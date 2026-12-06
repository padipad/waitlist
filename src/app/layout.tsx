import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE } from "@/lib/constants";
import { AttributionCapture } from "@/components/AttributionCapture";
import { MotionProvider } from "@/components/MotionProvider";
import { ScrollProgress } from "@/components/ScrollProgress";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Padi Pad — Where African stories find friends", template: "%s · Padi Pad" },
  description: "Join the Padi Pad waitlist: a digital home for African serialized fiction and the people who create and enjoy it.",
  openGraph: { title: "Padi Pad — Where African stories find friends", description: "Join the waitlist for Africa-first serialized fiction.", type: "website", siteName: "Padi Pad" },
  twitter: { card: "summary_large_image", site: SITE.xHandle, creator: SITE.xHandle },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#FFFDF7" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory">Skip to content</a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: SITE.name, url: SITE.url, logo: `${SITE.url}/logo-512.png`, slogan: SITE.tagline, sameAs: [SITE.x, SITE.instagram, SITE.facebook, SITE.tiktok].filter(Boolean) }) }} />
        <AttributionCapture />
        <MotionProvider>
          <ScrollProgress />
          {children}
        </MotionProvider>
      </body>
    </html>
  );
}
