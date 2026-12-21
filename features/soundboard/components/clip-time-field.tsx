export function clock(value: number) {
  const tenths = Math.round(value * 10);
  const whole = Math.floor(tenths / 10);
  const fraction = tenths % 10;
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}${fraction ? `.${fraction}` : ""}`;
}

export function TimeField({ label, value, onCommit, disabled }: { label: string; value: number; onCommit: (value: number) => void; disabled: boolean }) {
  const commit = (input: HTMLInputElement) => {
    const text = input.value.trim().replace(",", ".");
    const parts = text.split(":").map(Number);
    const valid = /^\d+(?::\d{1,2}){0,2}(?:\.\d)?$/.test(text) && parts.length > 0 && parts.slice(0, -1).every((part) => Number.isInteger(part) && part >= 0);
    const seconds = parts.reduce((total, part) => total * 60 + part, 0);
    input.value = clock(value);
    if (valid && Number.isFinite(seconds) && clock(seconds) !== clock(value)) onCommit(seconds);
  };
  return <label className="block min-w-0 space-y-1.5 text-center text-xs text-fg-2">
    <span className="block">{label}</span>
    <input key={value} type="text" inputMode="decimal" defaultValue={clock(value)} disabled={disabled}
      aria-label={`${label} del clip en minutos y segundos`}
      onBlur={(event) => commit(event.currentTarget)}
      onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
      className="glass-input ui-target h-10 w-full min-w-0 px-1 text-center text-base sm:text-sm tabular-nums text-fg focus-visible:outline-2 focus-visible:outline-accent" />
  </label>;
}
