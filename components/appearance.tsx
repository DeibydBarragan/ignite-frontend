"use client";

import { Check, Palette } from "lucide-react";
import { useSaved } from "@/context/saved-library-context";
import { GlassModal } from "@/components/ui/glass-modal";
import { InstallApp } from "./install-app";
import { ThemeSwitch } from "./theme-toggle";
import { accents } from "@/lib/appearance";

const switches = [
  ["dynamicColor", "Colores de portada", "Pinta el reproductor con el color dominante de cada canción."],
  ["animations", "Animaciones", "Se respeta el movimiento reducido del dispositivo."],
  ["compact", "Modo compacto", "Reduce el espacio entre canciones y los márgenes del reproductor."],
] as const;

export function Appearance({ close }: { close: () => void }) {
  const { prefs, setPrefs } = useSaved();
  const current = prefs.accent ?? "green";
  return <GlassModal isOpen title="Apariencia" onClose={close} maxWidth="md" icon={<Palette size={19} />}>
    <div className="space-y-5 text-sm text-fg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">Tema</span>
        <ThemeSwitch system />
      </div>
      <fieldset className="space-y-2">
        <legend className="font-semibold">Color principal</legend>
        <div className="flex justify-between gap-1">
          {accents.map(({id, title, color}) => <button type="button" key={id} title={title} aria-label={title}
            aria-pressed={current === id} onClick={() => setPrefs({accent:id})}
            className="grid aspect-square w-10 min-w-0 cursor-pointer place-items-center rounded-full">
            <span style={{backgroundColor:color}} className={"grid size-7 place-items-center rounded-full text-zinc-950 " +
              (current === id ? "ring-2 ring-fg ring-offset-2 ring-offset-card" : "border border-black/10")}>
              {current === id && <Check size={16} strokeWidth={3} />}
            </span>
          </button>)}
        </div>
      </fieldset>
      <div className="divide-y divide-line">
        {switches.map(([key, label, hint]) => {
          const enabled = prefs[key] ?? true;
          return <button key={key} type="button" role="switch" aria-label={label} aria-checked={enabled}
            onClick={() => setPrefs({ [key]: !enabled })} className="flex w-full cursor-pointer items-center gap-5 py-3 text-left">
            <span className="flex-1"><span className="font-medium">{label}</span>
              <span className="mt-0.5 block text-xs text-fg-2">{hint}</span>
            </span>
            <span className={"grid h-6 w-10 items-center rounded-full p-1 " + (enabled ? "bg-accent" : "bg-line")}>
              <span className={"size-4 rounded-full " + (enabled ? "translate-x-4 bg-accent-ink" : "bg-fg-2")} />
            </span>
          </button>;
        })}
      </div>
      <InstallApp />
    </div>
  </GlassModal>;
}
