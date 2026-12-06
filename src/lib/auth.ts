import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { prisma } from "@/lib/prisma";

const appUrl = process.env.NEXT_PUBLIC_APP_URL;
const authSecret = process.env.BETTER_AUTH_SECRET;

if (!appUrl) throw new Error("NEXT_PUBLIC_APP_URL is not set.");
if (!authSecret) throw new Error("BETTER_AUTH_SECRET is not set.");

// Better Auth is for the private admin dashboard ONLY. Waitlist members are
// separate records and never become Better Auth users.
export const auth = betterAuth({
  appName: "Padi Pad Waitlist Admin",
  baseURL: appUrl,
  secret: authSecret,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    // Public visitors must never be able to create administrator accounts.
    disableSignUp: true,
    requireEmailVerification: true,
  },
  plugins: [admin(), nextCookies()],
  trustedOrigins: [appUrl],
});
