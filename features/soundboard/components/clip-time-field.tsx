export function clock(value: number) {
  const whole = Math.floor(value);
  const fraction = Math.round((value - whole) * 10);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}${fraction ? `.${fraction}` : ""}`;
}

export function TimeField({ label, value, onCommit, disabled }: { label: string; value: number; onCommit: (value: number) => void; disabled: boolean }) {
  const commit = (input: HTMLInputElement) => {
    const parts = input.value.trim().split(":").map(Number);
    const valid = /^\d+(?::\d{1,2}){0,2}(?:\.\d)?$/.test(input.value.trim()) && parts.length > 0 && parts.slice(0, -1).every((part) => Number.isInteger(part) && part >= 0);
    const seconds = parts.reduce((total, part) => total * 60 + part, 0);
    if (valid) onCommit(seconds);
    else input.value = clock(value);
  };
  return <label className="flex items-center gap-2 text-xs text-fg-2">
    <span>{label}</span>
    <input key={value} type="text" inputMode="numeric" defaultValue={clock(value)} disabled={disabled}
      aria-label={`${label} del clip en minutos y segundos`}
      onBlur={(event) => commit(event.currentTarget)}
      onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
      className="glass-input w-20 px-2 py-1.5 text-center font-mono text-sm tabular-nums text-fg focus-visible:outline-2 focus-visible:outline-accent" />
  </label>;
}
