"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AddToPlaylist } from "../playlists/add-to-playlist";
import type { Station } from "../../lib/station";
import type { Song } from "@/types/domain";
import type { TopSubTab } from "@/types/music";
import { CoverImage } from "@/components/ui/cover-image";
import { Flame, Trophy, CalendarDays, RefreshCw, Play, Radio, ListPlus } from "lucide-react";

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
  station: Station | null;
  basedOnSong: Song | null;
  isLoadingRadio: boolean;
  songs: Song[];
  isPlayerBusy: boolean;
  onRefresh: () => void;
  onPlayAll: () => void;
}

export function RadioHeader({
  station,
  basedOnSong,
  isLoadingRadio,
  songs,
  isPlayerBusy,
  onRefresh,
  onPlayAll,
}: RadioHeaderProps) {
  const [saving, save] = useState<Song[]>();
  const source = station?.tracks[0] ?? basedOnSong;
  const name = station?.name ?? source?.title;
  const origin = station?.mode === "playlist" ? "Radio de playlist" : station ? "Radio de canción" : "Radio en vivo";
  const detail = station?.mode === "playlist"
    ? station.tracks.length + (station.tracks.length === 1 ? " tema de origen" : " temas de origen")
    : source?.artist;
  return (
    <section aria-label="Emisora actual" className="glass-panel flex flex-col gap-3 p-3 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        {source?.albumArt ? (
          <CoverImage src={source.albumArt} alt="" sizes="56px" className="size-14 shrink-0 rounded-lg" />
        ) : (
          <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
            <Radio size={22} />
          </div>
        )}
        <div className="min-w-0" aria-live="polite">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-accent">
            {!station && source && <span className="led" aria-hidden="true" />}{origin}
          </p>
          {name && <h3 title={name} className="truncate text-base font-bold text-fg">{name}</h3>}
          <p className="truncate text-xs text-fg-2">
            {detail ?? (isLoadingRadio ? "Sintonizando…" : "Según lo que suena en Discord")}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 max-md:border-t max-md:border-line max-md:pt-3">
        <Button variant="outline" size="icon" title="Sintonizar de nuevo" aria-label="Sintonizar de nuevo"
          className="ui-target max-sm:w-11" isLoading={isLoadingRadio} onPress={onRefresh}>
          <RefreshCw size={15} />
        </Button>
        {songs.length > 0 && !isLoadingRadio && <>
          <Button className="ui-target max-md:flex-1" aria-label="Guardar como playlist" onPress={() => save(songs)}>
            <ListPlus size={16} /><span>Guardar<span className="hidden lg:inline"> como playlist</span></span>
          </Button>
          <Button variant="solid" className="ui-target max-md:flex-1" aria-label="Reproducir radio"
            isDisabled={isPlayerBusy} onPress={onPlayAll}>
            <Play size={14} className="fill-current" /> Reproducir
          </Button>
        </>}
      </div>
      {saving && <AddToPlaylist songs={saving} close={() => save(undefined)} />}
    </section>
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
