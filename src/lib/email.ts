import { Resend } from "resend";
import { SITE } from "@/lib/constants";

type Mail = { to: string; subject: string; html: string; text: string };

let client: Resend | null = null;
const getClient = () => (client ??= new Resend(process.env.RESEND_API_KEY));

/** Sends a transactional email via Resend. Returns false on failure (never throws). */
export async function sendMail(mail: Mail): Promise<boolean> {
  const from = process.env.EMAIL_FROM;
  if (!process.env.RESEND_API_KEY || !from) {
    if (process.env.NODE_ENV !== "production") {
      // Development convenience only. Never prints in production.
      console.log(`\n[dev email] to=${mail.to}\nsubject=${mail.subject}\n${mail.text}\n`);
      return true;
    }
    console.error("Email not sent: RESEND_API_KEY / EMAIL_FROM not configured.");
    return false;
  }
  const { error } = await getClient().emails.send({ from, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text });
  if (error) {
    console.error("Resend error:", error.name, error.message);
    return false;
  }
  return true;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function layout(title: string, inner: string, footer = "") {
  return `<!doctype html><html><body style="margin:0;background:#FFFDF7;font-family:Arial,Helvetica,sans-serif;color:#252525">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border:1px solid #EADFC8;border-radius:16px">
<tr><td style="padding:28px 28px 8px"><img src="${SITE.url}/logo-96.png" width="40" height="40" alt="Padi Pad" style="vertical-align:middle;border-radius:20px">
<span style="font-family:Georgia,serif;font-size:20px;font-weight:bold;margin-left:10px;vertical-align:middle">Padi Pad</span></td></tr>
<tr><td style="padding:8px 28px 28px"><h1 style="font-family:Georgia,serif;font-size:22px;margin:12px 0">${esc(title)}</h1>${inner}</td></tr>
<tr><td style="padding:16px 28px;background:#F5EFE3;border-radius:0 0 16px 16px;font-size:12px;color:#6b6252">${footer || esc(SITE.tagline)}</td></tr>
</table></td></tr></table></body></html>`;
}
const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${esc(href)}" style="background:#252525;color:#FFFDF7;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold;display:inline-block">${esc(label)}</a></p>`;

export function otpEmail(code: string, existingMember: boolean): Omit<Mail, "to"> {
  const intro = existingMember
    ? "Use this code to confirm your email and manage your Padi Pad waitlist profile."
    : "Use this code to confirm your email and join the Padi Pad waitlist.";
  return {
    subject: `${code} is your Padi Pad verification code`,
    text: `${intro}\n\nYour code: ${code}\nIt expires in 10 minutes. If you didn't request it, you can ignore this email.`,
    html: layout("Your verification code", `<p>${intro}</p>
<p style="font-size:34px;letter-spacing:8px;font-weight:bold;font-family:Georgia,serif;margin:20px 0">${code}</p>
<p style="color:#6b6252;font-size:14px">This code expires in 10 minutes. If you didn't request it, you can safely ignore this email.</p>`),
  };
}

export function welcomeEmail(o: { firstName?: string | null; referralUrl: string; profileUrl: string; unsubscribeUrl?: string; social: { label: string; url: string }[] }) {
  const hi = o.firstName ? `Hi ${o.firstName},` : "Hi,";
  const socials = o.social.filter((s) => s.url);
  return {
    subject: "You're on the Padi Pad waitlist",
    text: `${hi}\n\nYou're on the Padi Pad waitlist. We're building a digital home for African serialized fiction and the people who create and enjoy it.\n\nComplete your profile (optional, takes a minute): ${o.profileUrl}\n\nShare Padi Pad: ${o.referralUrl}\nFounding recognition is earned through verified referrals, and does not guarantee publication or placement.\n${socials.map((s) => `${s.label}: ${s.url}`).join("\n")}\n\n${SITE.tagline}`,
    html: layout("You're on the waitlist", `<p>${esc(hi)}</p>
<p>Thank you for joining Padi Pad, a digital home for African serialized fiction and the people who create and enjoy it. We'll be in touch as we build.</p>
${button(o.profileUrl, "Complete my profile")}
<p style="font-size:14px">Optional, takes about a minute, and you can edit it later with your verified email.</p>
<p><strong>Share your link:</strong><br><a href="${esc(o.referralUrl)}">${esc(o.referralUrl)}</a></p>
<p style="font-size:13px;color:#6b6252">Founding recognition is earned through verified referrals. It does not guarantee publication, editorial approval or promotional placement.</p>
${socials.length ? `<p style="font-size:14px">${socials.map((s) => `<a href="${esc(s.url)}">${esc(s.label)}</a>`).join(" · ")}</p>` : ""}`),
  };
}

export function profileLinkEmail(url: string) {
  return {
    subject: "Your Padi Pad profile link",
    text: `Use this secure link to manage your Padi Pad waitlist profile (expires in 30 minutes, single use):\n${url}\n\nIf you didn't request it, ignore this email.`,
    html: layout("Manage your profile", `<p>Use this secure link to manage your Padi Pad waitlist profile. It works once and expires in 30 minutes.</p>${button(url, "Open my profile")}<p style="font-size:13px;color:#6b6252">If you didn't request this, you can safely ignore this email.</p>`),
  };
}

export function writerReadyEmail(o: { name: string; penName?: string | null; country?: string | null; email: string }) {
  const line = `${o.name}${o.penName ? ` (pen name: ${o.penName})` : ""} · ${o.country ?? "country not set"} · ${o.email}`;
  return {
    subject: "A writer on the waitlist has a story ready",
    text: `A writer says they have a story ready for publication:\n${line}`,
    html: layout("Writer with a story ready", `<p>${esc(line)}</p><p style="font-size:13px;color:#6b6252">Open the admin dashboard to view the full profile.</p>`),
  };
}
