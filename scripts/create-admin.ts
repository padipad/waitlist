// Usage: set ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD in .env.local then `npm run admin:create`.
// Uses Better Auth's server-side admin API; public sign-up stays disabled.
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
config({ quiet: true });

async function main() {
  const email = process.env.ADMIN_EMAIL, name = process.env.ADMIN_NAME ?? "Founder", password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD.");
  if (password.length < 12) throw new Error("Use an admin password of at least 12 characters.");
  const { auth } = await import("../src/lib/auth");
  const { prisma } = await import("../src/lib/prisma");
  if (await prisma.user.count({ where: { role: "admin" } })) {
    console.log("An admin already exists. Nothing to do.");
    return;
  }
  await auth.api.createUser({ body: { email, password, name, role: "admin" } });
  // The admin is provisioned by hand, so mark the email as verified (sign-in requires it).
  await prisma.user.update({ where: { email: email.toLowerCase() }, data: { emailVerified: true } });
  console.log(`Admin created: ${email}`);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e.message ?? e); process.exit(1); });
