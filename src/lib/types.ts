import type { getMemberState } from "@/lib/waitlist";
export type MemberState = NonNullable<Awaited<ReturnType<typeof getMemberState>>>;
