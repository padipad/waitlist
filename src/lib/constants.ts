export const GENRES = [
  { slug: "romance", label: "Romance" },
  { slug: "fantasy", label: "Fantasy" },
  { slug: "african-mythology", label: "African mythology" },
  { slug: "historical-fiction", label: "Historical fiction" },
  { slug: "contemporary-fiction", label: "Contemporary fiction" },
  { slug: "mystery-thriller", label: "Mystery and thriller" },
  { slug: "science-fiction", label: "Science fiction" },
  { slug: "adventure", label: "Adventure" },
  { slug: "drama", label: "Drama" },
  { slug: "horror", label: "Horror" },
  { slug: "young-adult", label: "Young adult" },
  { slug: "literary-fiction", label: "Literary fiction" },
  { slug: "other", label: "Other" },
] as const;
export const GENRE_SLUGS = GENRES.map((g) => g.slug) as unknown as [string, ...string[]];
export const genreLabel = (slug: string) => GENRES.find((g) => g.slug === slug)?.label ?? slug;

// Nigeria first (launch priority), then the rest alphabetically.
const AFRICA: [string, string][] = [
  ["DZ", "Algeria"], ["AO", "Angola"], ["BJ", "Benin"], ["BW", "Botswana"], ["BF", "Burkina Faso"],
  ["BI", "Burundi"], ["CV", "Cabo Verde"], ["CM", "Cameroon"], ["CF", "Central African Republic"],
  ["TD", "Chad"], ["KM", "Comoros"], ["CG", "Congo (Republic)"], ["CD", "Congo (DR)"],
  ["CI", "Côte d'Ivoire"], ["DJ", "Djibouti"], ["EG", "Egypt"], ["GQ", "Equatorial Guinea"],
  ["ER", "Eritrea"], ["SZ", "Eswatini"], ["ET", "Ethiopia"], ["GA", "Gabon"], ["GM", "Gambia"],
  ["GH", "Ghana"], ["GN", "Guinea"], ["GW", "Guinea-Bissau"], ["KE", "Kenya"], ["LS", "Lesotho"],
  ["LR", "Liberia"], ["LY", "Libya"], ["MG", "Madagascar"], ["MW", "Malawi"], ["ML", "Mali"],
  ["MR", "Mauritania"], ["MU", "Mauritius"], ["MA", "Morocco"], ["MZ", "Mozambique"],
  ["NA", "Namibia"], ["NE", "Niger"], ["RW", "Rwanda"], ["ST", "São Tomé and Príncipe"],
  ["SN", "Senegal"], ["SC", "Seychelles"], ["SL", "Sierra Leone"], ["SO", "Somalia"],
  ["ZA", "South Africa"], ["SS", "South Sudan"], ["SD", "Sudan"], ["TZ", "Tanzania"],
  ["TG", "Togo"], ["TN", "Tunisia"], ["UG", "Uganda"], ["ZM", "Zambia"], ["ZW", "Zimbabwe"],
];
export const COUNTRIES: { code: string; name: string }[] = [
  { code: "NG", name: "Nigeria" },
  ...AFRICA.map(([code, name]) => ({ code, name })),
];
export const countryName = (code?: string | null) =>
  COUNTRIES.find((c) => c.code === code)?.name ?? null;

export const READING_FREQUENCY = [
  { value: "DAILY", label: "Daily" },
  { value: "SEVERAL_TIMES_A_WEEK", label: "Several times a week" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "RARELY", label: "Rarely" },
] as const;

export const WRITING_EXPERIENCE = [
  { value: "LESS_THAN_6_MONTHS", label: "Less than 6 months" },
  { value: "SIX_TO_12_MONTHS", label: "6–12 months" },
  { value: "ONE_TO_3_YEARS", label: "1–3 years" },
  { value: "THREE_TO_5_YEARS", label: "3–5 years" },
  { value: "OVER_5_YEARS", label: "5+ years" },
] as const;

export const COMPLETED_STORIES = [
  { value: "NONE", label: "None yet" },
  { value: "ONE_TO_2", label: "1–2" },
  { value: "THREE_TO_5", label: "3–5" },
  { value: "SIX_TO_10", label: "6–10" },
  { value: "MORE_THAN_10", label: "More than 10" },
] as const;

// Agreed milestone structure (PRD §4.2). Never promise publication or placement.
export const MILESTONES = [
  { threshold: 5, reader: "FOUNDING_READER_RECOGNITION", writer: "FOUNDING_WRITER_RECOGNITION",
    readerLabel: "Founding Reader recognition", writerLabel: "Founding Writer recognition" },
  { threshold: 10, reader: "READER_EARLY_ACCESS_RECOGNITION", writer: "WRITER_PRIORITY_CONSIDERATION",
    readerLabel: "Early-access recognition", writerLabel: "Priority consideration for founding-writer activities" },
  { threshold: 20, reader: "SPECIAL_READER_BADGE", writer: "SPECIAL_WRITER_RECOGNITION",
    readerLabel: "Special digital badge", writerLabel: "Special writer recognition" },
] as const;

export const AWARD_LABELS: Record<string, string> = {
  FOUNDING_READER_RECOGNITION: "Founding Reader recognition",
  READER_EARLY_ACCESS_RECOGNITION: "Early-access recognition",
  SPECIAL_READER_BADGE: "Special digital badge",
  FOUNDING_WRITER_RECOGNITION: "Founding Writer recognition",
  WRITER_PRIORITY_CONSIDERATION: "Priority consideration (founding-writer activities)",
  SPECIAL_WRITER_RECOGNITION: "Special writer recognition",
};
export const AWARD_TRACK: Record<string, "READER" | "WRITER"> = {
  FOUNDING_READER_RECOGNITION: "READER", READER_EARLY_ACCESS_RECOGNITION: "READER", SPECIAL_READER_BADGE: "READER",
  FOUNDING_WRITER_RECOGNITION: "WRITER", WRITER_PRIORITY_CONSIDERATION: "WRITER", SPECIAL_WRITER_RECOGNITION: "WRITER",
};

// Policy values: keep in one place so the OTP rules are easy to audit.
export const OTP = {
  length: 6,
  ttlMs: 10 * 60 * 1000,
  maxAttempts: 5,
  resendCooldownMs: 60 * 1000,
  maxSendsPerHour: 5,
} as const;
export const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // short-lived member session
export const COMPLETE_PROFILE_LINK_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const MANAGE_PROFILE_LINK_TTL_MS = 30 * 60 * 1000;
export const MARKETING_CONSENT_VERSION = "2026-11-v1";
export const MEMBER_COOKIE = "pp_member";

export const SITE = {
  name: "Padi Pad",
  tagline: "Where African stories find friends.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  // Official channels (override with the NEXT_PUBLIC_*_URL env vars if a handle ever changes).
  x: process.env.NEXT_PUBLIC_X_URL || "https://x.com/padipadAfrica",
  xHandle: "@padipadAfrica",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://www.instagram.com/official.padipad",
  instagramHandle: "@official.padipad",
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL || "",
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL || "",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "",
};
