"use client";

import { useState, useMemo } from "react";
import { Search, Music, Play, Shuffle, Layers, X, Info, ChevronRight } from "lucide-react";
import { VOICE_COMMAND_ICONS } from "./voice-command-icons";
import { VoiceCommandDetail } from "./voice-command-detail";
import { type VoiceBinding, type VoiceCommandId, VOICE_COMMANDS } from "../types/voice-types";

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
    commandIds: VOICE_COMMANDS.map(command => command.id),
  },
  { id: "playback", label: "Reproducir y cola", icon: <Music size={14} strokeWidth={1.5} />, commandIds: ["play", "play_next", "enqueue", "queue", "requester", "track", "artist", "remaining", "radio", "similar", "dj"] },
  { id: "control", label: "Control de audio", icon: <Play size={14} strokeWidth={1.5} />, commandIds: ["pause", "resume", "skip", "previous", "stop"] },
  { id: "queue", label: "Ajustes y efectos", icon: <Shuffle size={14} strokeWidth={1.5} />, commandIds: ["shuffle", "autoplay_on", "autoplay_off", "volume"] },
];

export function VoiceBindingsCard(props: VoiceBindingsCardProps) {
  const { bindings, wakeWord } = props;
  const [activeCategory, setActiveCategory] = useState<CategoryId>("all");
  const [searchQuery, setSearchQuery] = useState("");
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
  return (
    <div className="glass-card p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-line">
        <div>
          <div className="flex items-center flex-wrap gap-2.5">
            <h3 className="font-medium text-base text-fg">Diccionario de comandos</h3>
            <span className="font-mono text-xs tabular-nums text-fg-3">{VOICE_COMMANDS.length} comandos</span>
          </div>
          <p className="text-sm text-fg-2 mt-1 max-w-2xl">
            Elige un comando para editar sus frases y su respuesta hablada.
          </p>
        </div>

        <div className="flex items-center gap-2 min-w-0 max-w-full wrap-anywhere text-xs text-fg-2 md:max-w-[40%]">
          <Info size={14} strokeWidth={1.5} className="shrink-0" />
          <span>Palabra clave: {wakeWord || "bot"}</span>
        </div>
      </div>

      {/* List + Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] gap-4">
        {/* LEFT: search, categories and command list */}
        <div className="space-y-3">
          <div className="relative">
            <Search size={14} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-3 pointer-events-none" />
            <input
              type="text"
              aria-label="Buscar comando o frase" placeholder="Buscar comando o frase..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setSearchQuery("");
              }}
              className="ui-target glass-input h-10 w-full pl-9 pr-11 text-base sm:text-sm placeholder:text-fg-3"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                title="Borrar búsqueda (Esc)"
                aria-label="Borrar búsqueda"
                className="ui-tool absolute right-0 top-1/2 -translate-y-1/2 grid size-8 place-items-center rounded-md text-fg-3 hover:text-fg hover:bg-raised transition-colors cursor-pointer"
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
                  className={`ui-target flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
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
                    }}
                    className={`w-full h-14 flex items-center gap-2.5 px-3 text-left transition-colors shrink-0 min-w-[180px] lg:min-w-0 cursor-pointer ${
                      isActive ? "bg-accent-soft text-accent" : "text-fg hover:bg-raised"
                    }`}
                  >
                    <div className="p-1.5 rounded-md bg-raised text-fg-2 shrink-0">{VOICE_COMMAND_ICONS[cmd.id]}</div>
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

        <VoiceCommandDetail key={selected.id} {...props} selected={selected} selectedCustom={customByCommand.get(selected.id) || []} />
      </div>
    </div>
  );
}
