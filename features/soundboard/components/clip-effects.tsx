import { RotateCcw } from "lucide-react";
import { GlassSelect } from "@/components/ui/glass-select";

const effects = {
  original: "Original", echo: "Eco", reverb: "Reverberación", distortion: "Distorsión",
  slow: "Velocidad · 0,8×", fast: "Velocidad · 1,25×", low: "Tono grave", high: "Tono agudo",
  bass: "Refuerzo de graves", phone: "Teléfono", robot: "Robot",
};
export type ClipEffect = keyof typeof effects;
export function speed(effect: ClipEffect) {
  return effect === "fast" ? 1.25 : effect === "slow" ? 0.8 : 1;
}
export function confirmEffect(response: Response, effect: ClipEffect) {
  if (effect !== "original" && response.headers.get("X-Ignite-Clip-Effect") !== effect) {
    throw new Error("Actualiza el servicio de música para usar efectos en los clips.");
  }
}

export function ClipEffects({ value, onChange }: { value: ClipEffect; onChange: (value: ClipEffect) => void }) {
  return <section className="space-y-2 border-t border-line pt-3" aria-label="Efectos de audio">
    <h4 className="text-xs font-semibold text-fg-2">Efecto del clip</h4>
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <GlassSelect title="Efecto del clip" value={value} onChange={key => onChange(key as ClipEffect)}
          options={Object.entries(effects).map(([value, label]) => ({ value, label }))} />
      </div>
      <button className="glass-btn ui-target flex items-center gap-1.5 px-3 py-2 text-xs disabled:opacity-40"
        type="button" disabled={value === "original"} onClick={() => onChange("original")} aria-label="Restaurar original">
        <RotateCcw size={14} /> Original
      </button>
    </div>
  </section>;
}
