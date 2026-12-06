# Padi Pad Waitlist

Option C (progressive registration) implementation of the Waitlist PRD: Next.js App Router, TypeScript, Tailwind v4, Framer Motion, Neon + Prisma 7, Better Auth (admin only), Resend (transactional), Brevo (opted-in campaigns). The original starter notes are kept in `docs/starter-notes.md` and the state flow in `docs/option-c-flow.md`.

## Quick start

```bash
npm install
cp .env.example .env.local        # fill in values (see below)
npm run db:migrate:dev -- --name initial_waitlist   # uses DIRECT_URL (Neon direct endpoint)
npm run admin:create              # creates the single admin from ADMIN_* env vars
npm run dev
```

Generate each secret with `openssl rand -base64 48` (BETTER_AUTH_SECRET, WAITLIST_OTP_SECRET, WAITLIST_SIGNING_SECRET must all differ).
Without `RESEND_API_KEY`, emails print to the server console in development only (never in production), so you can run the whole flow locally.

> Before the first migration, run `npx auth@latest generate` and compare Better Auth's tables with `prisma/schema.prisma` (as the starter notes say). One table, `rate_limit`, was added to the starter schema.

## What's built

**Public**
- `/` landing: hero, about, founding milestones (5/10/20), DB-driven updates, FAQ, social links (hidden until URLs are set), footer.
- `/join` flow: Reader/Writer/Both → email + separate unticked marketing checkbox → 6-digit code → success screen with referral link, share buttons, milestone progress, optional "complete profile now / later".
- `/profile` (editable via verified email), `/access` (emailed link landing; token spent by a button POST so email scanners can't burn it), `/unsubscribe`, `/privacy` and `/terms` (clearly marked drafts).
- Referral/UTM attribution kept from `?ref=` through to verification; first-party funnel events (no raw IP/email).

**API** (as in the starter's boundaries): `POST /api/waitlist/{start,verify,profile-link,access,unsubscribe}`, `PATCH /api/waitlist/profile`, `GET /api/waitlist/me`, `DELETE /api/waitlist/session`, `POST /api/analytics`.

**Admin** (`/admin`, Better Auth session + `admin` role checked server-side on every page and route): overview stats/funnel, searchable & filterable members, member detail/edit, manual founding awards (assign/revoke), delete, CSV export (formula-injection safe), updates manager, consent-filtered Brevo campaigns, audit log.

## Behaviour that follows the spec

- OTP: CSPRNG, HMAC-hashed (keyed + email-bound), 10 min expiry, 5 attempts, 60 s resend cooldown, 5 sends/hour, rotating a code invalidates the old one, single-use under concurrency.
- No enumeration: new, pending and existing emails get the same response; existing members get a "manage profile" code and no second welcome email.
- Member is created only after verification, in a transaction; referral credited once, only for genuinely new verified members; milestones are idempotent (unique award rows).
- Sessions: opaque token, only its hash stored, HttpOnly + SameSite=Lax + Secure in production, 2 h. Cookie path is `/` (the profile page and API live under different prefixes).
- Marketing: separate, unticked; stored with timestamp + wording version; unsubscribe keeps the member; campaigns can only target `marketingConsent = true AND unsubscribedAt IS NULL` (hard-coded server-side).
- Rate limits are DB-backed (atomic upsert), so they work on serverless; keys are hashed.

## Testing

```bash
npm test                                   # unit tests (no DB)
TEST_DATABASE_URL=postgresql://… npm run test:integration   # 12 end-to-end service tests
```
`tests/test-schema.sql` is test-only DDL; real environments use `prisma migrate`.

## Decisions I made that you should confirm

1. **BOTH members earn both tracks** at each milestone (reader and writer recognition).
2. **Existing members re-joining as a different audience** are not changed; they upgrade (Reader→Both etc.) inside their verified profile. Admins can set any audience.
3. **"Other" genre** has no free-text field (the schema has no column for it).
4. **Complete-profile link** lasts 7 days (one-time); manage-profile links last 30 minutes.
5. **Brevo**: each campaign creates a throw-away list, so stale lists can't leak recipients. Unsubscribes done inside Brevo are *not* synced back yet (add a Brevo webhook before real campaigns). The Brevo calls are written to its v3 REST API but were not run against a live account.
6. Email-event logging (PRD `EmailEvent`) is not built; campaign status is logged in `EmailCampaign`.

## Still needed before public launch (from the PRD)
Domain + Resend/Brevo sender authentication, social URLs, support/privacy email, final genre labels, legal review of privacy/terms, minimum-age policy, final logo SVG (current mark is a working placeholder), licensed cover art (current covers are original abstract art), and a restore test of Neon backups.

## Motion system ("the threshold")

Concept: every stage of the site feels like stepping into a welcoming space.
- `MotionProvider` (in `layout.tsx`): `LazyMotion` + `domAnimation` (small feature set; use `m.*`, never `motion.*`) and `reducedMotion="user"`.
- `ScrollProgress`: gold line across the top. `PathSection`: "Your path in" line that draws as you scroll. `Stagger`/`StaggerItem`/`Reveal`: arrival animations.
- `JourneyProgress` + animated step transitions in `JoinFlow`; `WelcomeGreeting` (cycles Welcome, Nnọọ, Barka da zuwa, Ẹ káàbọ̀, Welcome padi, Karibu — have native speakers verify); `WelcomeBurst` on the success screen; animated milestone bar in `ReferralCard`.
- CSS micro-interactions in `globals.css` (hover effects only on devices with a real pointer).
- Rules: decorative only (nothing important lives in an animation), respects reduced-motion, no new dependencies.

## GSAP intro (full-screen logo → landing page)

- `src/components/IntroGate.tsx` (GSAP, loaded lazily only when the intro will play), `IntroScript.tsx` (pre-paint decision, no flash), CSS block at the end of `globals.css`.
- Only on `/`. Wrapped in `app/page.tsx`: `<IntroGate mode="hybrid" autoOpenMs={2400}>`.
  - `mode="hybrid"` opens on scroll / swipe / tap / key **or** by itself ~2.4 s after the logo lands (default).
  - `mode="scroll"` waits for the visitor (Skip is always available). `mode="timed"` auto-opens and ignores scrolling.
- Plays once per browser tab session; skipped for reduced-motion visitors and deep links (`/#faq`). To disable entirely, remove `IntroGate`/`IntroScript` from `app/page.tsx`.
- Safety: the landing page is `inert` while the intro is up (keyboard/screen-reader users get a Skip button), no-JS visitors never see the overlay, and a failsafe removes it after 8 s if the intro code fails to start.
- Hero entrance animations (`<Reveal gate>`) wait until the doors start parting.

## Logo

The logo is a vector trace of the supplied `padilogo.jpeg` (290 px source, so edges are faithful but not pixel-perfect).
- `src/lib/logo.ts` holds the path data (used by the GSAP intro, which animates the disc, page strokes and book body separately).
- `public/logo.svg` (nav/footer/admin via `<img>`), `src/app/icon.svg` (favicon), `src/app/apple-icon.png`, `src/app/opengraph-image.png` (social share card), `public/logo-{96,192,512}.png` (emails and app icons).
- Site gold was adjusted to the logo's gold (`#E4A32F`).
- **When you have the designer's master SVG:** replace the paths in `src/lib/logo.ts` and the files above, nothing else needs to change.

### Intro on different screen sizes
Sizes use width **and** height (`vh` fallback, then `dvh`), the tagline sits in the normal flow (not pinned by percentage), and padding respects notches/home bars (`env(safe-area-inset-*)`). Rules live at the end of `globals.css` (`.intro-*`). Verified (no overlap/clipping, opens on scroll) at 320×568, 390×844, 667×375, 568×320, 768×1024, 1024×768, 1366×768, 1920×1080, 2560×1080.

## Social pages & contact
- Official channels are set in `src/lib/constants.ts` (`SITE`): X `https://x.com/padipadAfrica`, Instagram `https://www.instagram.com/official.padipad`. Override with `NEXT_PUBLIC_X_URL` / `NEXT_PUBLIC_INSTAGRAM_URL`; Facebook/TikTok stay hidden until their env vars are set.
- Shown in: nav ("Contact"), landing "Say hello" section, closing band, footer, join success screen, welcome email, privacy page, plus `twitter:site` metadata and Organization structured data (`sameAs`).
- A dedicated contact email is still recommended: set `NEXT_PUBLIC_SUPPORT_EMAIL` and it appears automatically everywhere.
