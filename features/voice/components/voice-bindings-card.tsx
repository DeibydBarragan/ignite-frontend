"use client";

import { useState, useMemo } from "react";
import {
  Plus,
  Search,
  Music,
  ListPlus,
  ArrowRightCircle,
  SkipForward,
  Pause,
  Play,
  Square,
  RotateCcw,
  Shuffle,
  Repeat,
  Volume2,
  ListMusic,
  Lock,
  Sparkles,
  Layers,
  X,
  Info,
  MessageSquareQuote,
  ChevronRight,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  type VoiceBinding,
  type VoiceCommandId,
  VOICE_COMMANDS,
} from "../types/voice-types";

export interface VoiceBindingsCardProps {
  bindings: VoiceBinding[];
  onBindingsChange: (bindings: VoiceBinding[]) => void;
  wakeWord: string;
  /** TTS reply templates, so each command's reply sits next to its phrases. */
  templates: Record<string, string>;
  onTemplatesChange: (templates: Record<string, string>) => void;
  ttsEnabled: boolean;
  /** Save button inside the form: shown while there are unsaved changes. */
  onSave: () => void;
  isSaving: boolean;
  isDirty: boolean;
}

const ICON_PROPS = { size: 15, strokeWidth: 1.5 };

const COMMAND_ICONS: Record<VoiceCommandId, React.ReactNode> = {
  play: <Music {...ICON_PROPS} />,
  play_next: <ArrowRightCircle {...ICON_PROPS} />,
  enqueue: <ListPlus {...ICON_PROPS} />,
  skip: <SkipForward {...ICON_PROPS} />,
  pause: <Pause {...ICON_PROPS} />,
  resume: <Play {...ICON_PROPS} />,
  stop: <Square {...ICON_PROPS} />,
  previous: <RotateCcw {...ICON_PROPS} />,
  shuffle: <Shuffle {...ICON_PROPS} />,
  autoplay_on: <Repeat {...ICON_PROPS} />,
  autoplay_off: <Repeat {...ICON_PROPS} />,
  volume: <Volume2 {...ICON_PROPS} />,
  queue: <ListMusic {...ICON_PROPS} />,
  hola_que_hace: <Sparkles {...ICON_PROPS} />,
};

type CategoryId = "all" | "playback" | "control" | "queue";

interface CategoryMeta {
  id: CategoryId;
  label: string;
  icon: React.ReactNode;
  commandIds: VoiceCommandId[];
}

const CATEGORIES: CategoryMeta[] = [
  {
    id: "all",
    label: "Todos",
    icon: <Layers size={14} strokeWidth={1.5} />,
    commandIds: ["play", "play_next", "enqueue", "pause", "resume", "skip", "previous", "stop", "queue", "shuffle", "autoplay_on", "autoplay_off", "volume", "hola_que_hace"],
  },
  { id: "playback", label: "Reproducir y cola", icon: <Music size={14} strokeWidth={1.5} />, commandIds: ["play", "play_next", "enqueue", "queue"] },
  { id: "control", label: "Control de audio", icon: <Play size={14} strokeWidth={1.5} />, commandIds: ["pause", "resume", "skip", "previous", "stop"] },
  { id: "queue", label: "Ajustes y efectos", icon: <Shuffle size={14} strokeWidth={1.5} />, commandIds: ["shuffle", "autoplay_on", "autoplay_off", "volume"] },
];

export function VoiceBindingsCard({
  bindings,
  onBindingsChange,
  wakeWord,
  templates,
  onTemplatesChange,
  ttsEnabled,
  onSave,
  isSaving,
  isDirty,
}: VoiceBindingsCardProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryId>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [selectedId, setSelectedId] = useState<VoiceCommandId>("play");

  // Group user bindings by commandId
  const customByCommand = useMemo(() => {
    const map = new Map<VoiceCommandId, string[]>();
    for (const cmd of VOICE_COMMANDS) map.set(cmd.id, []);
    for (const b of bindings) {
      const list = map.get(b.command_id) || [];
      if (!list.includes(b.phrase.toLowerCase())) list.push(b.phrase.toLowerCase());
      map.set(b.command_id, list);
    }
    return map;
  }, [bindings]);

  // Filter commands by category and search
  const filteredCommands = useMemo(() => {
    const cat = CATEGORIES.find((c) => c.id === activeCategory);
    const allowedIds = new Set(cat?.commandIds ?? []);
    const q = searchQuery.toLowerCase();

    return VOICE_COMMANDS.filter((cmd) => {
      if (!allowedIds.has(cmd.id)) return false;
      if (!q) return true;
      return (
        cmd.label.toLowerCase().includes(q) ||
        cmd.description.toLowerCase().includes(q) ||
        cmd.defaultPhrases.some((p) => p.includes(q)) ||
        (customByCommand.get(cmd.id) || []).some((p) => p.includes(q))
      );
    });
  }, [activeCategory, searchQuery, customByCommand]);

  // The effective selection: the chosen command if it is still in the filtered list,
  // otherwise the first filtered command. Derived in render to avoid a setState effect.
  const effectiveId: VoiceCommandId =
    filteredCommands.some((c) => c.id === selectedId)
      ? selectedId
      : filteredCommands[0]?.id ?? selectedId;

  const selected = VOICE_COMMANDS.find((c) => c.id === effectiveId) ?? VOICE_COMMANDS[0];
  const selectedCustom = customByCommand.get(selected.id) || [];

  const handleAddPhrase = () => {
    const raw = customInput.trim().toLowerCase();
    if (!raw) return;
    if (bindings.some((b) => b.phrase.toLowerCase() === raw)) {
      setCustomInput("");
      return;
    }
    onBindingsChange([{ phrase: raw, command_id: selected.id }, ...bindings]);
    setCustomInput("");
  };

  const handleRemovePhrase = (phrase: string) => {
    onBindingsChange(bindings.filter((b) => b.phrase.toLowerCase() !== phrase.toLowerCase()));
  };

  const currentTemplate = templates[selected.id] ?? selected.defaultTemplate;
  const templateIsCustom = currentTemplate !== selected.defaultTemplate;

  const handleTemplateChange = (value: string) => {
    onTemplatesChange({ ...templates, [selected.id]: value });
  };
  const handleResetTemplate = () => {
    onTemplatesChange({ ...templates, [selected.id]: selected.defaultTemplate });
  };

  return (
    <div className="glass-card p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-line">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="font-medium text-base text-fg">Diccionario de comandos</h3>
            <span className="font-mono text-xs tabular-nums text-fg-3">{VOICE_COMMANDS.length} comandos</span>
          </div>
          <p className="text-sm text-fg-2 mt-1 max-w-2xl">
            Elige un comando a la izquierda para ver y editar sus frases y su respuesta hablada.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs text-fg-3 shrink-0">
          <Info size={14} strokeWidth={1.5} className="shrink-0" />
          <span>Palabra clave: {wakeWord || "bot"}</span>
        </div>
      </div>

      {/* List + Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,320px)_1fr] gap-4">
        {/* LEFT: search, categories and command list */}
        <div className="space-y-3">
          <div className="relative">
            <Search size={14} strokeWidth={1.5} className="absolute left-3 top-2.5 text-fg-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar comando o frase..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setSearchQuery("");
              }}
              className="glass-input w-full pl-8 pr-7 py-1.5 text-xs placeholder:text-fg-3"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                title="Borrar búsqueda (Esc)"
                aria-label="Borrar búsqueda"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-fg-3 hover:text-fg hover:bg-raised transition-colors cursor-pointer"
              >
                <X size={13} strokeWidth={1.5} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1" role="tablist" aria-label="Categorías de comandos">
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive ? "bg-accent-soft text-accent" : "text-fg-2 hover:bg-raised hover:text-fg"
                  }`}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div
            role="listbox"
            aria-label="Comandos de voz"
            className="rounded-xl border border-line flex lg:flex-col overflow-x-auto lg:overflow-x-hidden lg:max-h-[520px] lg:overflow-y-auto scrollbar-thin divide-x lg:divide-x-0 lg:divide-y divide-line"
          >
            {filteredCommands.length === 0 ? (
              <div className="p-6 text-center text-xs text-fg-3">
                Sin resultados para &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              filteredCommands.map((cmd) => {
                const isActive = cmd.id === effectiveId;
                const count = (customByCommand.get(cmd.id) || []).length;
                return (
                  <button
                    key={cmd.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      setSelectedId(cmd.id);
                      setCustomInput("");
                    }}
                    className={`w-full h-14 flex items-center gap-2.5 px-3 text-left transition-colors shrink-0 min-w-[180px] lg:min-w-0 cursor-pointer ${
                      isActive ? "bg-accent-soft text-accent" : "text-fg hover:bg-raised"
                    }`}
                  >
                    <div className="p-1.5 rounded-md bg-raised text-fg-2 shrink-0">{COMMAND_ICONS[cmd.id]}</div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs font-medium truncate">{cmd.label}</span>
                      <span className={`block font-mono text-xs truncate ${isActive ? "text-accent" : "text-fg-3"}`}>
                        {cmd.defaultPhrases.length} de fábrica
                        {count > 0 && ` · ${count} propia${count > 1 ? "s" : ""}`}
                      </span>
                    </div>
                    <ChevronRight size={14} strokeWidth={1.5} className={`shrink-0 ${isActive ? "text-accent" : "text-fg-3"}`} />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT: detail of the selected command */}
        <div className="rounded-xl bg-raised p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-md bg-card text-fg-2 shrink-0">{COMMAND_ICONS[selected.id]}</div>
              <div>
                <h4 className="font-medium text-sm text-fg">{selected.label}</h4>
                <span className="block font-mono text-xs text-fg-3">ID: /{selected.id}</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-md border border-line font-mono text-xs text-fg-3 shrink-0">
              {selected.requiresParam ? "+ parámetro" : "sin parámetro"}
            </span>
          </div>

          <p className="text-sm text-fg-2">{selected.description}</p>

          {/* Default phrases */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-fg-2 mb-1.5">
              <Lock size={13} strokeWidth={1.5} className="text-fg-3" />
              <span>Frases de fábrica:</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selected.defaultPhrases.map((phrase) => (
                <span key={phrase} className="px-2 py-1 rounded-md border border-line font-mono text-xs text-fg">
                  &ldquo;{phrase}&rdquo;
                </span>
              ))}
            </div>
          </div>

          {/* Custom phrases */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-fg-2 mb-1.5">
              <Sparkles size={13} strokeWidth={1.5} className="text-fg-3" />
              <span>Tus frases ({selectedCustom.length}):</span>
            </div>
            {selectedCustom.length === 0 ? (
              <p className="text-xs text-fg-3">Aún no añades frases propias.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {selectedCustom.map((phrase) => (
                  <span key={phrase} className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-line font-mono text-xs text-fg">
                    <span>&ldquo;{phrase}&rdquo;</span>
                    <button
                      type="button"
                      onClick={() => handleRemovePhrase(phrase)}
                      className="text-fg-3 hover:text-danger transition-colors cursor-pointer"
                      title={`Eliminar frase "${phrase}"`}
                    >
                      <X size={12} strokeWidth={1.5} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Quick add */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder={`Añadir frase para /${selected.id}...`}
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddPhrase();
                }
              }}
              className="glass-input flex-1 px-3 py-1.5 text-xs placeholder:text-fg-3"
            />
            <Button variant="solid" size="sm" onClick={handleAddPhrase} isDisabled={!customInput.trim()} className="px-3">
              <Plus size={14} strokeWidth={1.5} />
              <span>Añadir</span>
            </Button>
          </div>

          {/* Example */}
          <div className="text-xs text-fg-3 flex items-center gap-1.5 flex-wrap">
            <span className="font-medium text-fg-2">Ejemplo:</span>
            <span className="font-mono text-fg-2">
              &ldquo;{wakeWord || "bot"} {selected.defaultPhrases[0]}{" "}
              {selected.paramPlaceholder ? selected.paramPlaceholder.split(",")[0].replace("ej. ", "") : ""}&rdquo;
            </span>
          </div>

          {/* Spoken reply template for THIS command */}
          <div className="pt-3 border-t border-line space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-medium text-fg-2">
                <MessageSquareQuote size={14} strokeWidth={1.5} className="text-fg-3" />
                <span>Respuesta hablada</span>
                {!ttsEnabled && <span className="font-normal text-fg-3">(confirmación desactivada)</span>}
              </div>
              {templateIsCustom && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleResetTemplate}
                  title="Restaurar respuesta predeterminada"
                  className="h-6 w-6 text-fg-3 hover:text-fg"
                >
                  <RotateCcw size={12} strokeWidth={1.5} />
                </Button>
              )}
            </div>
            <input
              type="text"
              value={currentTemplate}
              onChange={(e) => handleTemplateChange(e.target.value)}
              placeholder={selected.defaultTemplate}
              disabled={!ttsEnabled}
              className="glass-input w-full px-3 py-1.5 text-xs placeholder:text-fg-3 disabled:opacity-50"
            />
            <p className="text-xs text-fg-3">
              {selected.requiresParam
                ? `Usa {query} para incluir lo que dijiste. Por defecto: "${selected.defaultTemplate}"`
                : `Por defecto: "${selected.defaultTemplate}"`}
            </p>
          </div>

          {/* In-form save: appears while there are unsaved changes (phrases or reply) */}
          {isDirty && (
            <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
              <span className="text-xs text-warning">Cambios sin guardar</span>
              <Button variant="solid" size="sm" onClick={onSave} isLoading={isSaving} isDisabled={isSaving} className="px-4">
                <Save size={14} strokeWidth={1.5} />
                <span>Guardar</span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
