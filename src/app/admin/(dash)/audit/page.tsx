import { prisma } from "@/lib/prisma";

export default async function AuditLog() {
  const logs = await prisma.adminAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { actor: { select: { email: true } } } });
  return (
    <div className="space-y-6"><h1 className="text-3xl font-bold">Audit log</h1>
      <div className="card overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line bg-cream/60 text-xs uppercase text-muted"><tr><th className="px-4 py-3">When</th><th className="px-4 py-3">Admin</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Entity</th></tr></thead>
        <tbody>{logs.map((l) => <tr key={l.id} className="border-b border-line last:border-0"><td className="px-4 py-2 text-muted">{l.createdAt.toLocaleString("en-GB")}</td><td className="px-4 py-2">{l.actor.email}</td><td className="px-4 py-2 font-semibold">{l.action}</td><td className="px-4 py-2 text-muted">{l.entityType} {l.entityId ?? ""}</td></tr>)}
          {!logs.length && <tr><td colSpan={4} className="px-4 py-8 text-center text-muted">No admin actions yet.</td></tr>}</tbody></table></div></div>
  );
}
