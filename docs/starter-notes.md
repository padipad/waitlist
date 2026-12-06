# Padi Pad Waitlist — Option C Starter

This package translates the agreed **progressive registration** choice into a starter data model and application architecture.

## Agreed registration journey

1. Visitor chooses **Reader**, **Writer**, or **Both**.
2. Visitor enters an email address. Marketing consent is a separate, unchecked option.
3. The server normalizes the email, checks for an existing member, applies rate limits, creates/rotates a six-digit code record, and sends the code through Resend.
4. Visitor verifies the code. Only then is the waitlist member created (or an existing verified member recognized). Referral credit is recorded only for a verified, eligible new member.
5. The success screen confirms that the person has joined. They can complete their profile immediately, or later through a secure email link.
6. Profile completion is optional. A reader profile and/or writer profile can be filled independently and saved progressively.
7. Promotional email delivery is allowed only when the member explicitly opted in. Verification and necessary service messages are handled separately.

**Important separation:** public waitlist records are not Better Auth users. Better Auth is reserved for the private admin dashboard. This prevents waitlist registration from creating a full reading/writing account before the actual Padi Pad platform launches.

## Why a custom waitlist OTP table?

The waitlist requires email ownership verification without requiring a platform account. The separate `WaitlistVerification` model supports this. Better Auth's core `Verification` table remains reserved for Better Auth's own admin authentication flows. Do not connect the public waitlist join flow to admin sign-up.

## Data model overview

- `WaitlistMember`: verified email, audience selection, referral code, consent, attribution and timestamps.
- `ReaderProfile`: reading preferences, genres, reading frequency and web-novel interest.
- `WriterProfile`: writing experience, genres, completed-story range, ready-to-publish flag and optional pen name.
- `WaitlistVerification`: one active code record per email; store a keyed hash, never the raw OTP.
- `WaitlistAccessToken` and `WaitlistMemberSession`: secure profile-management links and short-lived sessions.
- `Referral`: created only after the referred email is verified; a referred member can only be credited once. If a referrer later requests deletion, the referral record can be anonymized by setting its referrer link to null.
- `FoundingAward`: records the reader/writer recognition at 5, 10 and 20 verified referrals, plus manual admin assignment.
- `UpdatePost`: admin-managed development updates.
- `EmailCampaign`: records targeted Brevo campaigns and selected audience filters.
- `AdminAuditLog`: traces consequential admin actions.
- `WaitlistAnalyticsEvent`: funnel events without raw IP addresses or email addresses.
- `User`, `Session`, `Account`, `Verification`: Better Auth's admin authentication tables.

## Referral milestones

The current agreed proposal is:

| Verified referrals | Reader track | Writer track |
|---:|---|---|
| 5 | Founding Reader recognition | Founding Writer recognition |
| 10 | Early-access recognition | Priority consideration for founding-writer activities |
| 20 | Special digital badge | Special writer recognition |

A referral counts only after the referred person verifies their email. It must not grant guaranteed publication, editorial approval or guaranteed promotional placement. The database stores awards so recalculating counts does not create duplicates.

## Technical stack

- Next.js App Router + TypeScript
- Tailwind CSS + Framer Motion
- Neon PostgreSQL
- Prisma ORM 7 (pin major version 7 for this Better Auth integration)
- Better Auth for admin-only authentication
- Resend for verification and transactional emails
- Brevo for opted-in newsletters and announcements
- Vercel for deployment

The current Better Auth Prisma integration guide documents Prisma 7 and notes that Prisma 8 is not yet supported by that adapter. Re-check the official integration guide before upgrading major versions.

## Important Neon connection rule

- `DATABASE_URL`: Neon pooled endpoint for application/runtime queries (host contains `-pooler`).
- `DIRECT_URL`: Neon direct endpoint for Prisma CLI migrations and schema commands.
- The Prisma 7 config in this package uses `DIRECT_URL` for CLI operations.

## Suggested setup commands

```bash
npm install next react react-dom
npm install better-auth @better-auth/prisma-adapter resend zod
npm install @prisma/client@7 @prisma/adapter-pg@7
npm install -D prisma@7 dotenv typescript @types/node @types/react @types/react-dom
```

Add `"type": "module"` to `package.json` for Prisma 7's ESM-first client setup, then copy `.env.example` to `.env.local` and set real secrets locally. Never commit `.env.local`. The included `prisma7.config.ts` follows Prisma 7.10+ naming; for Prisma 7 versions earlier than 7.10, rename it to `prisma.config.ts`.

Generate and validate the Prisma client:

```bash
npx prisma validate
npx prisma generate
```

Generate the Better Auth Prisma schema from the configured auth instance, then compare it with the Better Auth models in `prisma/schema.prisma`:

```bash
npx auth@latest generate
```

Do not blindly overwrite application models. Review and merge the generated Better Auth model changes, because the CLI generates the auth schema but Prisma applies the migration.

Create the first migration against your development Neon branch:

```bash
npx prisma migrate dev --name initial_waitlist
```

Create the first admin using Better Auth's supported admin creation workflow after verifying the admin plugin and schema configuration. Do not expose public admin sign-up.

## Environment variables

See `.env.example`. Keep all secrets server-side. The `NEXT_PUBLIC_` prefix must only be used for non-secret public configuration such as the app URL.

## OTP and session implementation rules

The schema is only the persistence layer; service code must still enforce these rules:

- Generate six-digit codes with a cryptographically secure random generator.
- Store an HMAC/hash of the code using `WAITLIST_OTP_SECRET`; never log or persist the raw OTP.
- Use a short expiry (recommended 10 minutes), a limited number of attempts (recommended 5), and a resend cooldown (recommended 60 seconds).
- Rate-limit by email and request source. Avoid revealing whether an email already exists in public responses.
- Invalidate/rotate the previous code when issuing a replacement.
- Use a database transaction when creating the verified member, consuming the OTP and recording a referral.
- Prevent self-referrals and multiple referral credits for one new member.
- Create an opaque, random profile-access token; store only its hash, make it short-lived and one-time, then exchange it for a short-lived HttpOnly session cookie.
- Set cookies `HttpOnly`, `Secure` in production, `SameSite=Lax`, and a narrow path.
- Do not send newsletters or promotional announcements to users whose marketing consent is false or who have unsubscribed.
- Keep the waitlist registration when a member unsubscribes; set consent false and record `unsubscribedAt`.

## Profile completion rules

- First name and country are shared fields on `WaitlistMember` so a person joining as Both does not enter them twice.
- A reader can complete `ReaderProfile` without completing `WriterProfile`.
- A writer can complete `WriterProfile` without completing `ReaderProfile`.
- A Both member can complete one profile first and return to the other later.
- A user may upgrade Reader to Both or Writer to Both later through a verified email-managed profile session.
- Do not ask for a full birth date unless a validated product or legal requirement makes it necessary; collect the minimum data needed.

## API boundaries (proposed)

Public routes:

- `POST /api/waitlist/start` — validate email/audience/consent, create or rotate OTP, send email.
- `POST /api/waitlist/verify` — verify OTP, create/find member, qualify referral and issue a short-lived member session.
- `GET /api/waitlist/me` — return only the current member's own waitlist state/profile.
- `PATCH /api/waitlist/profile` — save shared details and selected reader/writer profile fields.
- `POST /api/waitlist/profile-link` — send a fresh profile-management link to the already verified email.
- `POST /api/waitlist/unsubscribe` — disable promotional email consent without deleting waitlist membership.

Admin-only routes:

- `GET /api/admin/waitlist` — paginated/searchable list, filters and summary metrics.
- `PATCH /api/admin/waitlist/:id` — edit audience/profile fields with audit log.
- `DELETE /api/admin/waitlist/:id` — deletion request/retention workflow, audit what is legally appropriate without retaining unnecessary PII.
- `POST /api/admin/waitlist/export` — CSV export and audit log.
- `POST /api/admin/founding-awards` — assign/override a founding award and audit log.
- `POST /api/admin/campaigns` — build a consent-filtered audience and submit/schedule via Brevo.
- `POST /api/admin/updates` — create/publish monthly development updates.

Every admin route must check the Better Auth session and confirm the user's admin role on the server. Hiding buttons in the UI is not authorization.

## Build order

1. Create Neon development project/branch and environment variables.
2. Validate and migrate the database schema.
3. Configure Better Auth and secure the single admin account.
4. Implement OTP creation/verification and tests.
5. Implement member creation and referral attribution in a transaction.
6. Implement profile-access token and profile completion routes.
7. Build the responsive landing page and forms.
8. Build the admin dashboard, audit logs and CSV export.
9. Add Resend templates and Brevo consent-aware campaigns.
10. Add end-to-end tests, rate-limit checks, mobile QA and deployment.

## Decisions still required before real launch

- Final website domain and sending domain (needed for email deliverability).
- Exact reader/writer genre list and final labels for form dropdowns.
- Final public privacy policy, terms, content guidelines and minimum-age policy.
- Whether a referred member joining again with an existing email should ever receive referral credit (default here: no; only a genuinely new verified member qualifies).
- Who can manually grant early access and how it will be operationally honoured.

## Official implementation references checked (13 November 2026)

- Better Auth + Prisma 7: https://better-auth.com/docs/adapters/prisma
- Better Auth database schema: https://better-auth.com/docs/concepts/database
- Prisma 7 PostgreSQL / Neon connections: https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql
- Better Auth Email OTP (reference only; public waitlist uses a separate table): https://better-auth.com/docs/plugins/email-otp
- Better Auth Admin plugin: https://better-auth.com/docs/plugins/admin
