"use client";
export async function api<T = Record<string, unknown>>(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  try {
    const res = await fetch(url, { ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) } });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "Network problem. Check your connection and try again." } as never };
  }
}

export function Alert({ kind = "error", children }: { kind?: "error" | "success" | "info"; children: React.ReactNode }) {
  const cls = kind === "error" ? "border-orange bg-orange/10" : kind === "success" ? "border-leaf bg-leaf/10" : "border-line bg-cream";
  return <p role={kind === "error" ? "alert" : "status"} className={`rounded-xl border-2 px-4 py-3 text-sm ${cls}`}>{children}</p>;
}

export function Chips<T extends string>({ options, value, onChange, multi, label }: {
  options: readonly { value?: T; slug?: T; label: string }[]; value: T[] | T | null; onChange: (v: never) => void; multi?: boolean; label: string;
}) {
  const sel = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const v = (o.value ?? o.slug) as T;
        return (
          <button type="button" key={v} className="chip" aria-pressed={sel(v)}
            onClick={() => onChange((multi ? (Array.isArray(value) && value.includes(v) ? value.filter((x) => x !== v) : [...(value as T[]), v]) : v) as never)}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function YesNo({ value, onChange, label }: { value: boolean | null; onChange: (v: boolean) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-2">
      {[true, false].map((b) => (
        <button type="button" key={String(b)} className="chip min-w-24" aria-pressed={value === b} onClick={() => onChange(b)}>{b ? "Yes" : "No"}</button>
      ))}
    </div>
  );
}
