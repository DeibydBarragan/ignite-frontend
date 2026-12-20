"use client";

import type { MusicSubTab } from "@/types/music";
import { House, Radio, Flame, Star, ListMusic } from "lucide-react";

export interface MusicCatalogTabsProps {
  activeTab: MusicSubTab;
  onTabChange: (tab: MusicSubTab) => void;
  favoritesCount: number;
  radioSongsCount: number;
  topSongsCount: number;
  customRadio?: boolean;
  hasActiveRadio: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

const PILL = "glass-pill px-3 py-1.5 text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap";
const INACTIVE = "text-fg-2 hover:text-fg";
const COUNT = "font-mono tabular-nums text-xs text-fg-3";

export function MusicCatalogTabs({
  activeTab,
  onTabChange,
  favoritesCount,
  radioSongsCount,
  topSongsCount,
  customRadio, hasActiveRadio,
  scrollRef,
}: MusicCatalogTabsProps) {
  return (
    <div
      ref={scrollRef}
      className="flex min-w-0 max-w-full scroll-mt-28 items-center gap-2 overflow-x-auto lg:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <button type="button" onClick={() => onTabChange("home")} aria-pressed={activeTab === "home"}
        className={`${PILL} ${activeTab === "home" ? "glass-pill-active" : INACTIVE}`}>
        <House size={14} strokeWidth={1.5} /> Inicio
      </button>
      <button
        type="button"
        onClick={() => onTabChange("radio")}
        className={`${PILL} ${activeTab === "radio" ? "glass-pill-active" : INACTIVE}`}
      >
        <Radio size={14} strokeWidth={1.5} />
        <span>{customRadio ? "Radio" : "Radio en vivo"}</span>
        {hasActiveRadio && <span className="led" aria-hidden="true" />}
        {radioSongsCount > 0 && <span className={COUNT}>{radioSongsCount}</span>}
      </button>

      <button
        type="button"
        onClick={() => onTabChange("favorites")}
        className={`${PILL} ${activeTab === "favorites" ? "glass-pill-active" : INACTIVE}`}
      >
        <Star size={14} strokeWidth={1.5} className={activeTab === "favorites" ? "fill-current" : ""} />
        <span>Mis favoritos</span>
        <span className={COUNT}>{favoritesCount}</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange("top")}
        className={`${PILL} ${activeTab === "top" ? "glass-pill-active" : INACTIVE}`}
      >
        <Flame size={14} strokeWidth={1.5} />
        <span>Top canciones</span>
        {topSongsCount > 0 && <span className={COUNT}>{topSongsCount}</span>}
      </button>

      <button
        type="button"
        onClick={() => onTabChange("playlists")}
        className={`${PILL} ${activeTab === "playlists" ? "glass-pill-active" : INACTIVE}`}
      >
        <ListMusic size={14} strokeWidth={1.5} />
        <span>Playlists</span>
      </button>
    </div>
  );
}
