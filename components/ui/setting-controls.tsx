"use client";

import { useId } from "react";
import { Check, CheckCircle2, CircleAlert } from "lucide-react";

type SettingProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  kind?: "switch" | "checkbox";
};

export function SettingControl({ checked, onChange, label, description, kind = "switch" }: SettingProps) {
  const id = useId();
  const toggle = kind === "switch";
  return (
    <label className={`ui-target flex cursor-pointer items-center gap-2 text-sm text-fg ${toggle ? "justify-between py-2" : "flex-1"}`}>
      <span className={`relative grid shrink-0 place-items-center ${toggle ? "order-last h-6 w-10" : "size-5"}`}>
        <input type="checkbox" role={toggle ? "switch" : undefined} checked={checked}
          aria-labelledby={description ? id : undefined} aria-describedby={description ? id + "-help" : undefined}
          onChange={e => onChange(e.target.checked)}
          className={`peer absolute inset-0 size-full cursor-pointer appearance-none border border-fg-3 bg-raised checked:border-accent checked:bg-accent disabled:cursor-not-allowed disabled:opacity-50 ${toggle ? "rounded-full" : "rounded-md"}`} />
        {toggle
          ? <span aria-hidden="true" className="pointer-events-none absolute left-1 size-4 rounded-full bg-fg-2 shadow-sm peer-checked:translate-x-4 peer-checked:bg-accent-ink motion-safe:transition-transform" />
          : <Check size={14} strokeWidth={3} className="pointer-events-none relative hidden text-accent-ink peer-checked:block" />}
      </span>
      {description ? <span className="min-w-0 space-y-1">
        <span id={id} className="block font-medium">{label}</span>
        <span id={id + "-help"} className="block text-xs leading-relaxed text-fg-2">{description}</span>
      </span> : label}
    </label>
  );
}

export function SaveNotice({ message, error = false }: { message: string; error?: boolean }) {
  const Icon = error ? CircleAlert : CheckCircle2;
  return (
    <div role={error ? "alert" : "status"} className={`flex items-center gap-2 text-xs font-medium ${error ? "text-danger" : "text-fg"}`}>
      <Icon size={16} className={error ? "shrink-0" : "shrink-0 text-positive"} />
      {message}
    </div>
  );
}
