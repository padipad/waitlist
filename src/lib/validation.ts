import { z } from "zod";
import { COUNTRIES, GENRE_SLUGS } from "./constants";

export const normalizeEmail = (v: string) => v.trim().toLowerCase();

export const emailSchema = z
  .string()
  .trim()
  .min(3)
  .max(254)
  .email("Enter a valid email address.")
  .transform(normalizeEmail);

export const audienceSchema = z.enum(["READER", "WRITER", "BOTH"]);
const countryCode = z.string().refine((c) => COUNTRIES.some((x) => x.code === c), "Choose a country from the list.");
const genres = z.array(z.enum(GENRE_SLUGS)).max(13);

export const attributionSchema = z.object({
  ref: z.string().trim().max(32).regex(/^[A-Za-z0-9]+$/).optional(),
  source: z.string().trim().max(64).optional(),
  utmSource: z.string().trim().max(100).optional(),
  utmMedium: z.string().trim().max(100).optional(),
  utmCampaign: z.string().trim().max(100).optional(),
});

export const startSchema = z.object({
  audience: audienceSchema,
  email: emailSchema,
  marketingConsent: z.boolean().default(false),
  attribution: attributionSchema.optional(),
});

export const verifySchema = z.object({
  email: emailSchema,
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code."),
});

export const readerProfileSchema = z.object({
  favoriteGenres: genres,
  readingFrequency: z.enum(["DAILY", "SEVERAL_TIMES_A_WEEK", "WEEKLY", "MONTHLY", "RARELY"]).nullable(),
  currentlyReadsWebNovels: z.boolean().nullable(),
});

export const writerProfileSchema = z.object({
  penName: z.string().trim().max(60).nullable().optional(),
  writingExperience: z
    .enum(["LESS_THAN_6_MONTHS", "SIX_TO_12_MONTHS", "ONE_TO_3_YEARS", "THREE_TO_5_YEARS", "OVER_5_YEARS"])
    .nullable(),
  genresWritten: genres,
  completedStories: z.enum(["NONE", "ONE_TO_2", "THREE_TO_5", "SIX_TO_10", "MORE_THAN_10"]).nullable(),
  hasStoryReady: z.boolean().nullable(),
});

// Progressive saving: every field is optional; completeness is computed server-side.
export const profileSchema = z.object({
  firstName: z.string().trim().min(1).max(60).optional(),
  countryCode: countryCode.optional(),
  upgradeTo: z.literal("BOTH").optional(), // upgrade only, never downgrade
  reader: readerProfileSchema.partial().optional(),
  writer: writerProfileSchema.partial().optional(),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const profileLinkSchema = z.object({ email: emailSchema });
export const unsubscribeSchema = z.object({ token: z.string().min(10).max(300) });
export const accessSchema = z.object({ token: z.string().min(20).max(200) });

export const analyticsSchema = z.object({
  event: z.enum(["LANDING_PAGE_VIEW", "WAITLIST_FORM_STARTED", "REFERRAL_LINK_VISITED", "PROFILE_STARTED"]),
  visitorKey: z.string().min(8).max(64).optional(),
  path: z.string().max(200).optional(),
  source: z.string().max(64).optional(),
});

export const updateSchema = z.object({
  title: z.string().trim().min(3).max(140),
  excerpt: z.string().trim().max(300).optional().nullable(),
  body: z.string().trim().min(10).max(20000),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

export const adminMemberPatchSchema = profileSchema.extend({
  audience: audienceSchema.optional(), // admins may change audience freely
});

export const awardAssignSchema = z.object({
  memberId: z.string().min(1),
  kind: z.enum([
    "FOUNDING_READER_RECOGNITION", "READER_EARLY_ACCESS_RECOGNITION", "SPECIAL_READER_BADGE",
    "FOUNDING_WRITER_RECOGNITION", "WRITER_PRIORITY_CONSIDERATION", "SPECIAL_WRITER_RECOGNITION",
  ]),
  action: z.enum(["assign", "revoke"]).default("assign"),
});

export const campaignSchema = z.object({
  name: z.string().trim().min(3).max(120),
  subject: z.string().trim().min(3).max(150),
  body: z.string().trim().min(10).max(20000),
  audience: z.enum(["ALL", "READER", "WRITER", "BOTH"]).default("ALL"),
  country: z.string().length(2).optional(),
  writersWithStoryReady: z.boolean().optional(),
  foundingOnly: z.boolean().optional(),
  send: z.boolean().default(false),
});
