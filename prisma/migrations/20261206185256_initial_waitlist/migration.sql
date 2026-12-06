-- CreateEnum
CREATE TYPE "AudienceType" AS ENUM ('READER', 'WRITER', 'BOTH');

-- CreateEnum
CREATE TYPE "ReadingFrequency" AS ENUM ('DAILY', 'SEVERAL_TIMES_A_WEEK', 'WEEKLY', 'MONTHLY', 'RARELY');

-- CreateEnum
CREATE TYPE "WritingExperience" AS ENUM ('LESS_THAN_6_MONTHS', 'SIX_TO_12_MONTHS', 'ONE_TO_3_YEARS', 'THREE_TO_5_YEARS', 'OVER_5_YEARS');

-- CreateEnum
CREATE TYPE "CompletedStoriesBand" AS ENUM ('NONE', 'ONE_TO_2', 'THREE_TO_5', 'SIX_TO_10', 'MORE_THAN_10');

-- CreateEnum
CREATE TYPE "WaitlistVerificationPurpose" AS ENUM ('JOIN', 'MANAGE_PROFILE');

-- CreateEnum
CREATE TYPE "AccessTokenPurpose" AS ENUM ('COMPLETE_PROFILE', 'MANAGE_PROFILE');

-- CreateEnum
CREATE TYPE "FoundingTrack" AS ENUM ('READER', 'WRITER');

-- CreateEnum
CREATE TYPE "FoundingAwardKind" AS ENUM ('FOUNDING_READER_RECOGNITION', 'READER_EARLY_ACCESS_RECOGNITION', 'SPECIAL_READER_BADGE', 'FOUNDING_WRITER_RECOGNITION', 'WRITER_PRIORITY_CONSIDERATION', 'SPECIAL_WRITER_RECOGNITION');

-- CreateEnum
CREATE TYPE "AwardSource" AS ENUM ('REFERRAL_MILESTONE', 'MANUAL_ADMIN_ASSIGNMENT');

-- CreateEnum
CREATE TYPE "UpdateStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "EmailCampaignStatus" AS ENUM ('DRAFT', 'QUEUED', 'SENDING', 'SENT', 'FAILED');

-- CreateEnum
CREATE TYPE "AnalyticsEventType" AS ENUM ('LANDING_PAGE_VIEW', 'WAITLIST_FORM_STARTED', 'OTP_REQUESTED', 'EMAIL_VERIFIED', 'PROFILE_STARTED', 'PROFILE_COMPLETED', 'REFERRAL_LINK_VISITED', 'REFERRAL_QUALIFIED');

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'user',
    "banned" BOOLEAN NOT NULL DEFAULT false,
    "banReason" TEXT,
    "banExpires" TIMESTAMP(3),

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,
    "impersonatedBy" TEXT,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "waitlist_member" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "audience" "AudienceType" NOT NULL,
    "referralCode" TEXT NOT NULL,
    "emailVerifiedAt" TIMESTAMP(3) NOT NULL,
    "firstName" TEXT,
    "countryCode" VARCHAR(2),
    "countryName" TEXT,
    "marketingConsent" BOOLEAN NOT NULL DEFAULT false,
    "marketingConsentAt" TIMESTAMP(3),
    "marketingConsentVersion" TEXT,
    "unsubscribedAt" TIMESTAMP(3),
    "signupSource" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "profileCompletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "waitlist_member_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reader_profile" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "favoriteGenres" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "readingFrequency" "ReadingFrequency",
    "currentlyReadsWebNovels" BOOLEAN,
    "profileCompletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reader_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "writer_profile" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "penName" TEXT,
    "writingExperience" "WritingExperience",
    "genresWritten" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "completedStories" "CompletedStoriesBand",
    "hasStoryReady" BOOLEAN,
    "profileCompletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "writer_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "waitlist_verification" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "purpose" "WaitlistVerificationPurpose" NOT NULL DEFAULT 'JOIN',
    "codeHash" TEXT NOT NULL,
    "audience" "AudienceType" NOT NULL,
    "referralCode" TEXT,
    "marketingConsent" BOOLEAN NOT NULL DEFAULT false,
    "marketingConsentAt" TIMESTAMP(3),
    "marketingConsentVersion" TEXT,
    "signupSource" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "attemptsUsed" INTEGER NOT NULL DEFAULT 0,
    "resendCount" INTEGER NOT NULL DEFAULT 0,
    "lastSentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "waitlist_verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "waitlist_access_token" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "purpose" "AccessTokenPurpose" NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "waitlist_access_token_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "waitlist_member_session" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "waitlist_member_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "referral" (
    "id" TEXT NOT NULL,
    "referrerId" TEXT,
    "referredMemberId" TEXT NOT NULL,
    "codeUsed" TEXT NOT NULL,
    "qualifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "referral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "founding_award" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "track" "FoundingTrack" NOT NULL,
    "kind" "FoundingAwardKind" NOT NULL,
    "threshold" INTEGER,
    "source" "AwardSource" NOT NULL,
    "referralCountAtAward" INTEGER,
    "awardedByAdminId" TEXT,
    "awardedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "founding_award_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "update_post" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "excerpt" TEXT,
    "body" TEXT NOT NULL,
    "status" "UpdateStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "update_post_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_campaign" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "status" "EmailCampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "audienceFilter" JSONB NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'BREVO',
    "providerCampaignId" TEXT,
    "createdByAdminId" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "email_campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_audit_log" (
    "id" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "waitlist_analytics_event" (
    "id" TEXT NOT NULL,
    "eventType" "AnalyticsEventType" NOT NULL,
    "memberId" TEXT,
    "anonymousVisitorKey" TEXT,
    "source" TEXT,
    "path" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "waitlist_analytics_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_limit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "windowStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rate_limit_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE INDEX "session_userId_idx" ON "session"("userId");

-- CreateIndex
CREATE INDEX "account_userId_idx" ON "account"("userId");

-- CreateIndex
CREATE INDEX "verification_identifier_idx" ON "verification"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "waitlist_member_email_key" ON "waitlist_member"("email");

-- CreateIndex
CREATE UNIQUE INDEX "waitlist_member_referralCode_key" ON "waitlist_member"("referralCode");

-- CreateIndex
CREATE INDEX "waitlist_member_audience_createdAt_idx" ON "waitlist_member"("audience", "createdAt");

-- CreateIndex
CREATE INDEX "waitlist_member_countryCode_createdAt_idx" ON "waitlist_member"("countryCode", "createdAt");

-- CreateIndex
CREATE INDEX "waitlist_member_marketingConsent_unsubscribedAt_idx" ON "waitlist_member"("marketingConsent", "unsubscribedAt");

-- CreateIndex
CREATE INDEX "waitlist_member_emailVerifiedAt_idx" ON "waitlist_member"("emailVerifiedAt");

-- CreateIndex
CREATE UNIQUE INDEX "reader_profile_memberId_key" ON "reader_profile"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "writer_profile_memberId_key" ON "writer_profile"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "waitlist_verification_email_key" ON "waitlist_verification"("email");

-- CreateIndex
CREATE INDEX "waitlist_verification_expiresAt_idx" ON "waitlist_verification"("expiresAt");

-- CreateIndex
CREATE INDEX "waitlist_verification_email_purpose_idx" ON "waitlist_verification"("email", "purpose");

-- CreateIndex
CREATE UNIQUE INDEX "waitlist_access_token_tokenHash_key" ON "waitlist_access_token"("tokenHash");

-- CreateIndex
CREATE INDEX "waitlist_access_token_memberId_purpose_expiresAt_idx" ON "waitlist_access_token"("memberId", "purpose", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "waitlist_member_session_tokenHash_key" ON "waitlist_member_session"("tokenHash");

-- CreateIndex
CREATE INDEX "waitlist_member_session_memberId_expiresAt_idx" ON "waitlist_member_session"("memberId", "expiresAt");

-- CreateIndex
CREATE INDEX "waitlist_member_session_expiresAt_idx" ON "waitlist_member_session"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "referral_referredMemberId_key" ON "referral"("referredMemberId");

-- CreateIndex
CREATE INDEX "referral_referrerId_qualifiedAt_idx" ON "referral"("referrerId", "qualifiedAt");

-- CreateIndex
CREATE INDEX "founding_award_track_kind_awardedAt_idx" ON "founding_award"("track", "kind", "awardedAt");

-- CreateIndex
CREATE UNIQUE INDEX "founding_award_memberId_track_kind_key" ON "founding_award"("memberId", "track", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "update_post_slug_key" ON "update_post"("slug");

-- CreateIndex
CREATE INDEX "update_post_status_publishedAt_idx" ON "update_post"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "email_campaign_status_createdAt_idx" ON "email_campaign"("status", "createdAt");

-- CreateIndex
CREATE INDEX "admin_audit_log_actorUserId_createdAt_idx" ON "admin_audit_log"("actorUserId", "createdAt");

-- CreateIndex
CREATE INDEX "admin_audit_log_entityType_entityId_idx" ON "admin_audit_log"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "waitlist_analytics_event_eventType_createdAt_idx" ON "waitlist_analytics_event"("eventType", "createdAt");

-- CreateIndex
CREATE INDEX "waitlist_analytics_event_memberId_createdAt_idx" ON "waitlist_analytics_event"("memberId", "createdAt");

-- CreateIndex
CREATE INDEX "waitlist_analytics_event_anonymousVisitorKey_createdAt_idx" ON "waitlist_analytics_event"("anonymousVisitorKey", "createdAt");

-- CreateIndex
CREATE INDEX "rate_limit_windowStart_idx" ON "rate_limit"("windowStart");

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reader_profile" ADD CONSTRAINT "reader_profile_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "waitlist_member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "writer_profile" ADD CONSTRAINT "writer_profile_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "waitlist_member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waitlist_access_token" ADD CONSTRAINT "waitlist_access_token_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "waitlist_member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waitlist_member_session" ADD CONSTRAINT "waitlist_member_session_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "waitlist_member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "referral" ADD CONSTRAINT "referral_referrerId_fkey" FOREIGN KEY ("referrerId") REFERENCES "waitlist_member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "referral" ADD CONSTRAINT "referral_referredMemberId_fkey" FOREIGN KEY ("referredMemberId") REFERENCES "waitlist_member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "founding_award" ADD CONSTRAINT "founding_award_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "waitlist_member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "founding_award" ADD CONSTRAINT "founding_award_awardedByAdminId_fkey" FOREIGN KEY ("awardedByAdminId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "update_post" ADD CONSTRAINT "update_post_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_campaign" ADD CONSTRAINT "email_campaign_createdByAdminId_fkey" FOREIGN KEY ("createdByAdminId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_audit_log" ADD CONSTRAINT "admin_audit_log_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waitlist_analytics_event" ADD CONSTRAINT "waitlist_analytics_event_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "waitlist_member"("id") ON DELETE SET NULL ON UPDATE CASCADE;
