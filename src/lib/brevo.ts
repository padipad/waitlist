// Minimal Brevo REST client. Only consent-filtered audiences are ever passed in
// (see /api/admin/campaigns). Each campaign uses its own throw-away list so a
// stale list can never leak recipients into a later send.
const API = "https://api.brevo.com/v3";

async function brevo<T>(path: string, body: unknown): Promise<T> {
  const key = process.env.BREVO_API_KEY;
  if (!key) throw new Error("BREVO_API_KEY is not configured.");
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Brevo ${path} failed (${res.status}): ${text.slice(0, 200)}`);
  return (text ? JSON.parse(text) : {}) as T;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export function textToHtml(body: string) {
  const paras = body.split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  return `<div style="font-family:Arial,sans-serif;color:#252525;max-width:560px;margin:0 auto;padding:24px">${paras}
<hr style="border:none;border-top:1px solid #EADFC8;margin:24px 0">
<p style="font-size:12px;color:#6b6252">You're receiving this because you opted in to Padi Pad updates. <a href="{{ unsubscribe }}">Unsubscribe</a></p></div>`;
}

export async function sendCampaign(o: { name: string; subject: string; body: string; members: { email: string; firstName: string | null }[] }) {
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!senderEmail) throw new Error("BREVO_SENDER_EMAIL is not configured.");
  const list = await brevo<{ id: number }>("/contacts/lists", { name: `${o.name} ${new Date().toISOString()}`.slice(0, 120), folderId: Number(process.env.BREVO_FOLDER_ID ?? 1) });
  // Contacts are created one by one (synchronous) in small batches.
  for (let i = 0; i < o.members.length; i += 5) {
    await Promise.all(o.members.slice(i, i + 5).map((m) =>
      brevo("/contacts", { email: m.email, attributes: m.firstName ? { FIRSTNAME: m.firstName } : {}, listIds: [list.id], updateEnabled: true })));
  }
  const camp = await brevo<{ id: number }>("/emailCampaigns", {
    name: o.name, subject: o.subject,
    sender: { name: process.env.BREVO_SENDER_NAME ?? "Padi Pad", email: senderEmail },
    htmlContent: textToHtml(o.body), recipients: { listIds: [list.id] },
  });
  await brevo(`/emailCampaigns/${camp.id}/sendNow`, {});
  return String(camp.id);
}
