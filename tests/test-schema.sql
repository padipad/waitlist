-- Test-only DDL mirroring prisma/schema.prisma for the tables the waitlist flow touches.
-- Real deployments use `prisma migrate`. (awardedByAdminId FK to "user" omitted here.)
CREATE TYPE "AudienceType" AS ENUM ('READER','WRITER','BOTH');
CREATE TYPE "ReadingFrequency" AS ENUM ('DAILY','SEVERAL_TIMES_A_WEEK','WEEKLY','MONTHLY','RARELY');
CREATE TYPE "WritingExperience" AS ENUM ('LESS_THAN_6_MONTHS','SIX_TO_12_MONTHS','ONE_TO_3_YEARS','THREE_TO_5_YEARS','OVER_5_YEARS');
CREATE TYPE "CompletedStoriesBand" AS ENUM ('NONE','ONE_TO_2','THREE_TO_5','SIX_TO_10','MORE_THAN_10');
CREATE TYPE "WaitlistVerificationPurpose" AS ENUM ('JOIN','MANAGE_PROFILE');
CREATE TYPE "AccessTokenPurpose" AS ENUM ('COMPLETE_PROFILE','MANAGE_PROFILE');
CREATE TYPE "FoundingTrack" AS ENUM ('READER','WRITER');
CREATE TYPE "FoundingAwardKind" AS ENUM ('FOUNDING_READER_RECOGNITION','READER_EARLY_ACCESS_RECOGNITION','SPECIAL_READER_BADGE','FOUNDING_WRITER_RECOGNITION','WRITER_PRIORITY_CONSIDERATION','SPECIAL_WRITER_RECOGNITION');
CREATE TYPE "AwardSource" AS ENUM ('REFERRAL_MILESTONE','MANUAL_ADMIN_ASSIGNMENT');
CREATE TYPE "AnalyticsEventType" AS ENUM ('LANDING_PAGE_VIEW','WAITLIST_FORM_STARTED','OTP_REQUESTED','EMAIL_VERIFIED','PROFILE_STARTED','PROFILE_COMPLETED','REFERRAL_LINK_VISITED','REFERRAL_QUALIFIED');

CREATE TABLE waitlist_member (
  id text PRIMARY KEY, email text UNIQUE NOT NULL, audience "AudienceType" NOT NULL, "referralCode" text UNIQUE NOT NULL,
  "emailVerifiedAt" timestamp(3) NOT NULL, "firstName" text, "countryCode" varchar(2), "countryName" text,
  "marketingConsent" boolean NOT NULL DEFAULT false, "marketingConsentAt" timestamp(3), "marketingConsentVersion" text, "unsubscribedAt" timestamp(3),
  "signupSource" text, "utmSource" text, "utmMedium" text, "utmCampaign" text, "profileCompletedAt" timestamp(3),
  "createdAt" timestamp(3) NOT NULL DEFAULT now(), "updatedAt" timestamp(3) NOT NULL DEFAULT now());
CREATE TABLE reader_profile (id text PRIMARY KEY, "memberId" text UNIQUE NOT NULL REFERENCES waitlist_member(id) ON DELETE CASCADE,
  "favoriteGenres" text[] NOT NULL DEFAULT '{}', "readingFrequency" "ReadingFrequency", "currentlyReadsWebNovels" boolean, "profileCompletedAt" timestamp(3),
  "createdAt" timestamp(3) NOT NULL DEFAULT now(), "updatedAt" timestamp(3) NOT NULL DEFAULT now());
CREATE TABLE writer_profile (id text PRIMARY KEY, "memberId" text UNIQUE NOT NULL REFERENCES waitlist_member(id) ON DELETE CASCADE,
  "penName" text, "writingExperience" "WritingExperience", "genresWritten" text[] NOT NULL DEFAULT '{}', "completedStories" "CompletedStoriesBand", "hasStoryReady" boolean, "profileCompletedAt" timestamp(3),
  "createdAt" timestamp(3) NOT NULL DEFAULT now(), "updatedAt" timestamp(3) NOT NULL DEFAULT now());
CREATE TABLE waitlist_verification (id text PRIMARY KEY, email text UNIQUE NOT NULL, purpose "WaitlistVerificationPurpose" NOT NULL DEFAULT 'JOIN', "codeHash" text NOT NULL,
  audience "AudienceType" NOT NULL, "referralCode" text, "marketingConsent" boolean NOT NULL DEFAULT false, "marketingConsentAt" timestamp(3), "marketingConsentVersion" text,
  "signupSource" text, "utmSource" text, "utmMedium" text, "utmCampaign" text, "attemptsUsed" int NOT NULL DEFAULT 0, "resendCount" int NOT NULL DEFAULT 0,
  "lastSentAt" timestamp(3) NOT NULL DEFAULT now(), "expiresAt" timestamp(3) NOT NULL, "consumedAt" timestamp(3), "createdAt" timestamp(3) NOT NULL DEFAULT now(), "updatedAt" timestamp(3) NOT NULL DEFAULT now());
CREATE TABLE waitlist_access_token (id text PRIMARY KEY, "memberId" text NOT NULL REFERENCES waitlist_member(id) ON DELETE CASCADE, "tokenHash" text UNIQUE NOT NULL,
  purpose "AccessTokenPurpose" NOT NULL, "expiresAt" timestamp(3) NOT NULL, "usedAt" timestamp(3), "revokedAt" timestamp(3), "createdAt" timestamp(3) NOT NULL DEFAULT now());
CREATE TABLE waitlist_member_session (id text PRIMARY KEY, "memberId" text NOT NULL REFERENCES waitlist_member(id) ON DELETE CASCADE, "tokenHash" text UNIQUE NOT NULL,
  "expiresAt" timestamp(3) NOT NULL, "lastUsedAt" timestamp(3), "createdAt" timestamp(3) NOT NULL DEFAULT now());
CREATE TABLE referral (id text PRIMARY KEY, "referrerId" text REFERENCES waitlist_member(id) ON DELETE SET NULL, "referredMemberId" text UNIQUE NOT NULL REFERENCES waitlist_member(id) ON DELETE CASCADE,
  "codeUsed" text NOT NULL, "qualifiedAt" timestamp(3) NOT NULL DEFAULT now(), "createdAt" timestamp(3) NOT NULL DEFAULT now());
CREATE TABLE founding_award (id text PRIMARY KEY, "memberId" text NOT NULL REFERENCES waitlist_member(id) ON DELETE CASCADE, track "FoundingTrack" NOT NULL, kind "FoundingAwardKind" NOT NULL,
  threshold int, source "AwardSource" NOT NULL, "referralCountAtAward" int, "awardedByAdminId" text, "awardedAt" timestamp(3) NOT NULL DEFAULT now(), UNIQUE ("memberId", track, kind));
CREATE TABLE waitlist_analytics_event (id text PRIMARY KEY, "eventType" "AnalyticsEventType" NOT NULL, "memberId" text REFERENCES waitlist_member(id) ON DELETE SET NULL,
  "anonymousVisitorKey" text, source text, path text, "createdAt" timestamp(3) NOT NULL DEFAULT now());
CREATE TABLE rate_limit ("key" text PRIMARY KEY, "count" int NOT NULL DEFAULT 0, "windowStart" timestamp(3) NOT NULL DEFAULT now());
