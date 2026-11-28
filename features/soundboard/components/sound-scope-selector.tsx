import { User, Globe } from "lucide-react";

export interface SoundScopeSelectorProps {
  scope: "mine" | "all";
  onChange: (scope: "mine" | "all") => void;
}

/** Selector de Pertenencia / Ámbito del sonido. */
export function SoundScopeSelector({ scope, onChange }: SoundScopeSelectorProps) {
  return (
    <div>
      <label className="text-xs font-medium text-fg-2 block mb-1.5">Pertenencia / Ámbito</label>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onChange("mine")}
          className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
            scope === "mine" ? "border-accent bg-accent-soft" : "border-line hover:bg-raised"
          }`}
        >
          <div className={`p-1.5 rounded-md shrink-0 ${scope === "mine" ? "bg-accent-soft text-accent" : "bg-raised text-fg-3"}`}>
            <User size={15} strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-fg leading-tight">Propio (mío)</div>
            <div className="text-xs text-fg-3 leading-tight mt-0.5 truncate">Aparece en &quot;Propios&quot;</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChange("all")}
          className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
            scope === "all" ? "border-accent bg-accent-soft" : "border-line hover:bg-raised"
          }`}
        >
          <div className={`p-1.5 rounded-md shrink-0 ${scope === "all" ? "bg-accent-soft text-accent" : "bg-raised text-fg-3"}`}>
            <Globe size={15} strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-fg leading-tight">De todos (público)</div>
            <div className="text-xs text-fg-3 leading-tight mt-0.5 truncate">Sonido global para el bot</div>
          </div>
        </button>
      </div>
    </div>
  );
}
