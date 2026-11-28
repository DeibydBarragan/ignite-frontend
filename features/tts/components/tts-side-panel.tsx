"use client";

import { useState } from "react";
import type { SavedPhrase, TTSMessage, VoiceItem } from "@/types/domain";
import { Plus } from "lucide-react";
import { RecentTTSList } from "./recent-tts-card";
import { SavedPhrasesList } from "./saved-phrases-card";

type SideTab = "phrases" | "recent";

export interface TTSSidePanelProps {
  phrases: SavedPhrase[];
  isLoadingPhrases: boolean;
  recent: TTSMessage[];
  voices: VoiceItem[];
  playingPhraseId: string | null;
  emittingPhraseId: string | null;
  isComposerBusy: boolean;
  onNewPhrase: () => void;
  onDeleteRequest: (phrase: SavedPhrase) => void;
  onLoadToComposer: (phrase: SavedPhrase) => void;
  onPreview: (phrase: SavedPhrase) => void;
  onEmit: (phrase: SavedPhrase) => void;
}

/**
 * Columna derecha de TTS: una sola tarjeta con dos segmentos (Frases y Recientes).
 * En escritorio ocupa la altura del compositor y la lista se desplaza dentro.
 */
export function TTSSidePanel({ phrases, isLoadingPhrases, recent, voices, onNewPhrase, ...actions }: TTSSidePanelProps) {
  const [tab, setTab] = useState<SideTab>("phrases");

  const segment = (id: SideTab, label: string, count: number) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1 text-xs transition-colors ${
        tab === id ? "border-line bg-card font-medium text-fg" : "border-transparent text-fg-2 hover:text-fg"
      }`}
    >
      <span>{label}</span>
      <span className="font-mono tabular-nums text-fg-3">{count}</span>
    </button>
  );

  return (
    <div className="lg:absolute lg:inset-0">
      <div className="glass-card flex h-full flex-col p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Frases y emisiones"
            className="flex items-center gap-1 rounded-lg border border-line bg-raised p-1"
          >
            {segment("phrases", "Frases", phrases.length)}
            {segment("recent", "Recientes", recent.length)}
          </div>

          {tab === "phrases" && (
            <button
              onClick={onNewPhrase}
              className="glass-btn flex h-8 items-center gap-1 px-2.5 text-xs text-fg transition-colors active:scale-[0.98]"
            >
              <Plus size={12} strokeWidth={1.5} />
              <span>Nueva frase</span>
            </button>
          )}
        </div>

        <div role="tabpanel" className="max-h-[28rem] min-h-0 flex-1 overflow-y-auto pr-1 custom-scrollbar lg:max-h-none">
          {tab === "phrases" ? (
            <SavedPhrasesList phrases={phrases} isLoading={isLoadingPhrases} voices={voices} {...actions} />
          ) : (
            <RecentTTSList messages={recent} />
          )}
        </div>
      </div>
    </div>
  );
}
