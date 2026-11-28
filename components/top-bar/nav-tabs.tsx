"use client";

import { useSyncExternalStore } from "react";
import { Music, Volume2, Mic, Radio } from "lucide-react";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { useDevMode } from "@/features/auth/hooks/use-dev-mode";
import { LiveEqualizer } from "@/components/ui/live-equalizer";
import {
  getServerTabSnapshot,
  getTabSnapshot,
  setActiveTab,
  subscribeTab,
  type StoredTab,
} from "@/lib/tab-store";

interface TabItem {
  id: StoredTab;
  label: string;
  icon: React.ReactNode;
  live: boolean;
}

/** Pestañas de las vistas del bot. Leen y escriben el hash de la URL a través del tab-store. */
export function NavTabs({ className = "" }: { className?: string }) {
  const activeTab = useSyncExternalStore(subscribeTab, getTabSnapshot, getServerTabSnapshot);
  const { isDevMode } = useDevMode();
  const hasLiveSong = usePlayerStore((s) => !!s.currentSong && s.isPlaying);

  const tabs: TabItem[] = [
    { id: "music", label: "Música", icon: <Music size={14} strokeWidth={1.5} />, live: hasLiveSong },
    { id: "soundboard", label: "Soundboard", icon: <Volume2 size={14} strokeWidth={1.5} />, live: false },
    { id: "tts", label: "Voz & TTS", icon: <Mic size={14} strokeWidth={1.5} />, live: false },
    // Visible con el Modo Dev activo o si se entra expresamente por URL (/#voice o ?tab=voice)
    ...(isDevMode || activeTab === "voice"
      ? [{ id: "voice" as StoredTab, label: "Comandos de voz", icon: <Radio size={14} strokeWidth={1.5} />, live: false }]
      : []),
  ];

  return (
    <nav
      role="tablist"
      aria-label="Vistas del bot"
      className={`flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-line bg-raised p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {tabs.map((tab) => {
        const isSelected = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isSelected}
            onClick={() => setActiveTab(tab.id)}
            className={`relative flex h-8 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border px-3 text-xs transition-colors ${
              isSelected
                ? "border-line bg-card font-medium text-fg"
                : "border-transparent text-fg-2 hover:text-fg"
            }`}
          >
            <span className={isSelected ? "text-accent" : "text-fg-3"}>{tab.icon}</span>
            <span>{tab.label}</span>
            {tab.live && (
              <span className="ml-1 flex items-center gap-1" title="Música sonando en Discord">
                <LiveEqualizer size="xs" variant="spotify" />
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
