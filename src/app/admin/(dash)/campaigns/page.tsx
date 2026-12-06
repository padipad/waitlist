import { prisma } from "@/lib/prisma";
import { CampaignForm } from "@/components/AdminClient";

export default async function Campaigns() {
  const past = await prisma.emailCampaign.findMany({ orderBy: { createdAt: "desc" }, take: 20 });
  return (
    <div className="space-y-8"><h1 className="text-3xl font-bold">Email campaigns</h1>
      <CampaignForm />
      <section><h2 className="mb-3 text-xl font-bold">Recent campaigns</h2>
        <ul className="space-y-2 text-sm">{past.map((c) => <li key={c.id} className="card flex flex-wrap justify-between gap-2 p-3"><span className="font-semibold">{c.name}</span><span className="text-muted">{c.subject}</span><span><b>{c.status}</b> · {c.createdAt.toLocaleDateString("en-GB")}</span></li>)}{!past.length && <li className="text-muted">None yet.</li>}</ul></section></div>
  );
}
