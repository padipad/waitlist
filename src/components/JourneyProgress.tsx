const STEPS = [["role", "Role"], ["email", "Email"], ["code", "Code"], ["done", "Welcome"]] as const;

/** Four stones on a path. Completed stones fill gold; the current one is ringed. Pure CSS transitions. */
export function JourneyProgress({ step }: { step: string }) {
  const idx = STEPS.findIndex(([k]) => k === step);
  return (
    <ol aria-label="Your progress" className="mx-auto mb-8 flex max-w-xs items-center">
      {STEPS.map(([k, label], i) => (
        <li key={k} className="flex flex-1 items-center last:flex-none" aria-current={i === idx ? "step" : undefined}>
          <span className="flex flex-col items-center gap-1">
            <span className={`grid h-7 w-7 place-items-center rounded-full border-2 text-xs font-bold transition-all duration-500 ${i < idx ? "border-gold bg-gold text-ink" : i === idx ? "scale-110 border-ink bg-ivory text-ink shadow-[0_0_0_4px_#E4A32F40]" : "border-line bg-ivory text-muted"}`}>
              {i < idx ? "✓" : i + 1}
            </span>
            <span className={`text-[11px] font-semibold ${i === idx ? "text-ink" : "text-muted"}`}>{label}</span>
          </span>
          {i < STEPS.length - 1 && (
            <span className="mx-1 mb-5 h-0.5 flex-1 overflow-hidden rounded bg-line">
              <span className="block h-full origin-left bg-gold transition-transform duration-500" style={{ transform: `scaleX(${i < idx ? 1 : 0})` }} />
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
