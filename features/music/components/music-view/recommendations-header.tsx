"use client";

import type { Song } from "@/types/domain";
import type { TopSubTab } from "@/types/music";
import { CoverImage } from "@/components/ui/cover-image";
import { Flame, Trophy, CalendarDays, RefreshCw, Play, Radio, Star } from "lucide-react";

const SUB_TAB_BASE =
  "px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0";
const SUB_TAB_INACTIVE = "text-fg-2 hover:text-fg hover:bg-raised";
const REFRESH_BTN =
  "glass-btn p-1.5 text-fg-3 hover:text-accent transition-colors disabled:opacity-50 cursor-pointer rounded-lg";
const PLAY_ALL_BTN =
  "glass-btn px-3 py-1 text-xs flex items-center gap-1.5 text-accent cursor-pointer disabled:opacity-50";

export interface TopSongsHeaderProps {
  topSubTab: TopSubTab;
  onTopSubTabChange: (tab: TopSubTab) => void;
  isLoadingTop: boolean;
  topSongsCount: number;
  isPlayerBusy: boolean;
  onRefresh: () => void;
  onPlayAll: () => void;
}

export function TopSongsHeader({
  topSubTab,
  onTopSubTabChange,
  isLoadingTop,
  topSongsCount,
  isPlayerBusy,
  onRefresh,
  onPlayAll,
}: TopSongsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-1.5 rounded-2xl glass-panel">
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full min-w-0">
        <button
          type="button"
          onClick={() => onTopSubTabChange("week")}
          className={`${SUB_TAB_BASE} ${topSubTab === "week" ? "bg-accent text-accent-ink" : SUB_TAB_INACTIVE}`}
        >
          <Flame size={14} strokeWidth={1.5} />
          <span>Top semanal</span>
        </button>

        <button
          type="button"
          onClick={() => onTopSubTabChange("month")}
          className={`${SUB_TAB_BASE} ${topSubTab === "month" ? "bg-accent text-accent-ink" : SUB_TAB_INACTIVE}`}
        >
          <CalendarDays size={14} strokeWidth={1.5} />
          <span>Top mensual</span>
        </button>

        <button
          type="button"
          onClick={() => onTopSubTabChange("all")}
          className={`${SUB_TAB_BASE} ${topSubTab === "all" ? "bg-accent text-accent-ink" : SUB_TAB_INACTIVE}`}
        >
          <Trophy size={14} strokeWidth={1.5} />
          <span>De siempre</span>
        </button>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoadingTop}
          title="Refrescar ranking"
          className={REFRESH_BTN}
        >
          <RefreshCw size={14} strokeWidth={1.5} className={isLoadingTop ? "animate-spin text-accent" : ""} />
        </button>

        {topSongsCount > 0 && (
          <button
            type="button"
            onClick={onPlayAll}
            disabled={isPlayerBusy}
            className={PLAY_ALL_BTN}
          >
            <Play size={14} strokeWidth={1.5} className="fill-current" />
            <span>Reproducir todo el top</span>
          </button>
        )}
      </div>
    </div>
  );
}

export interface RadioHeaderProps {
  basedOnSong: Song | null;
  isLoadingRadio: boolean;
  radioSongsCount: number;
  isPlayerBusy: boolean;
  onRefresh: () => void;
  onPlayAll: () => void;
}

export function RadioHeader({
  basedOnSong,
  isLoadingRadio,
  radioSongsCount,
  isPlayerBusy,
  onRefresh,
  onPlayAll,
}: RadioHeaderProps) {
  return (
    <div className="p-3 rounded-2xl glass-panel flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {basedOnSong ? (
          <>
            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-raised">
              <CoverImage src={basedOnSong.albumArt} alt={basedOnSong.title} sizes="40px" className="w-full h-full" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-medium text-accent flex items-center gap-1.5">
                <span className="led" aria-hidden="true" />
                Radio en vivo generada a partir de
              </span>
              <p className="text-xs font-medium text-fg truncate">
                {basedOnSong.title}{" "}
                <span className="font-normal text-fg-2">— {basedOnSong.artist}</span>
              </p>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-accent-soft border border-accent/20 flex items-center justify-center shrink-0">
              <Radio size={16} strokeWidth={1.5} className="text-accent" />
            </div>
            <div>
              <h4 className="text-xs font-medium text-fg">Radio en vivo</h4>
              <p className="text-xs text-fg-2">
                Música contextual generada en tiempo real según lo que suena en Discord
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoadingRadio}
          title="Sintonizar de nuevo"
          className={REFRESH_BTN}
        >
          <RefreshCw size={14} strokeWidth={1.5} className={isLoadingRadio ? "animate-spin text-accent" : ""} />
        </button>

        {radioSongsCount > 0 && (
          <button
            type="button"
            onClick={onPlayAll}
            disabled={isPlayerBusy}
            className={PLAY_ALL_BTN}
          >
            <Play size={14} strokeWidth={1.5} className="fill-current" />
            <span>Reproducir radio</span>
          </button>
        )}
      </div>
    </div>
  );
}

export interface FavoritesHeaderProps {
  favoritesCount: number;
  isPlayerBusy: boolean;
  onPlayAll: () => void;
}

export function FavoritesHeader({ favoritesCount, isPlayerBusy, onPlayAll }: FavoritesHeaderProps) {
  return (
    <div className="p-3 rounded-2xl glass-panel flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-accent-soft border border-accent/20 flex items-center justify-center shrink-0">
          <Star size={16} strokeWidth={1.5} className="text-accent" />
        </div>
        <div>
          <h4 className="text-xs font-medium text-fg">Mis favoritos</h4>
          <p className="text-xs text-fg-2">{favoritesCount} {favoritesCount === 1 ? "canción guardada" : "canciones guardadas"}</p>
        </div>
      </div>
      <button type="button" onClick={onPlayAll} disabled={isPlayerBusy} className={`${PLAY_ALL_BTN} shrink-0 self-end sm:self-auto`}>
        <Play size={14} strokeWidth={1.5} className="fill-current" />
        <span>Reproducir todos mis favoritos</span>
      </button>
    </div>
  );
}

export function BasedOnBanner({ song }: { song: Song }) {
  return (
    <div className="p-3 rounded-2xl glass-panel flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-raised">
          <CoverImage src={song.albumArt} alt={song.title} sizes="40px" className="w-full h-full" />
        </div>
        <div className="min-w-0">
          <span className="text-xs font-medium text-accent flex items-center gap-1.5">
            <span className="led" aria-hidden="true" />
            Radio en vivo generada a partir de
          </span>
          <p className="text-xs font-medium text-fg truncate">
            {song.title}{" "}
            <span className="font-normal text-fg-2">— {song.artist}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
