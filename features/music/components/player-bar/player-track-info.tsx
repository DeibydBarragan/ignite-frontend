"use client";

import { useSongMenu } from "../song-menu";

import { usePlayerStore } from "@/features/music/stores/player-store";
import type { Song } from "@/types/domain";
import { getSongExternalUrl } from "@/lib/formatters";
import { CoverImage } from "@/components/ui/cover-image";
import { LiveEqualizer } from "@/components/ui/live-equalizer";
import { ExternalLink, User, Star, ChevronDown, Play, Music2, Radio, type LucideIcon } from "lucide-react";

// Insignias de fuente en neutro, con ícono en lugar de color de marca.
const SOURCE_BADGES: Record<Song["source"], { label: string; icon: LucideIcon }> = {
  youtube: { label: "YouTube", icon: Play },
  spotify: { label: "Spotify", icon: Music2 },
};

export interface PlayerTrackInfoProps {
  song: Song;
  isFav: boolean;
  onToggleFavorite: (song: Song) => void;
  onCollapse: () => void;
}

export function PlayerTrackInfo({
  song,
  isFav,
  onToggleFavorite,
  onCollapse,
}: PlayerTrackInfoProps) {
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isPlayerBusy = usePlayerStore((s) => s.isPlayerBusy);
  const pendingAction = usePlayerStore((s) => s.pendingAction);

  const sourceConfig = SOURCE_BADGES[song.source] || { label: song.source, icon: Radio };
  const SourceIcon = sourceConfig.icon;

  const fullTrackLabel = `${song.title} — ${song.artist}`;
  const externalUrl = getSongExternalUrl(song);

  const { context, menu } = useSongMenu({ song, blocked: isPlayerBusy });
  return (
    <div onContextMenu={context} className="player-track flex items-center gap-1 sm:gap-2 w-full min-w-0">
      <a
        href={externalUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={`Abrir en ${song.source === "spotify" ? "Spotify" : "YouTube"} — ${fullTrackLabel}`}
        aria-label={`Abrir en ${song.source === "spotify" ? "Spotify" : "YouTube"}: ${fullTrackLabel}`}
        className="relative group mr-1 shrink-0 block size-11 sm:size-12 rounded-xl overflow-hidden ring-1 ring-line hover:ring-accent cursor-pointer transition-colors duration-200"
      >
        <CoverImage
          src={song.albumArt}
          alt={song.title}
          sizes="48px"
          className="w-full h-full"
        />
        <div className="absolute inset-0 bg-black/60 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <ExternalLink size={16} strokeWidth={1.5} />
        </div>
      </a>
      <div className="min-w-0 flex-1" title={fullTrackLabel}>
        <div className="flex items-center gap-1.5 min-w-0" title={fullTrackLabel}>
          {isPlaying && (
            <div
              className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-accent-soft shrink-0"
              title="Sonando en Discord"
            >
              <LiveEqualizer size="xs" variant="spotify" isPlaying={isPlaying} />
              <span className="text-xs font-medium text-accent hidden xl:inline">
                En vivo
              </span>
            </div>
          )}
          <h4
            title={fullTrackLabel}
            className="text-sm font-semibold text-fg truncate min-w-0 flex-1 cursor-default"
          >
            {song.title}
          </h4>
          {isPlayerBusy && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-warning bg-warning/10 px-1.5 py-0.5 rounded-md shrink-0">
              <span className="hidden sm:inline">
                {pendingAction === "skip"
                  ? "Saltando..."
                  : pendingAction === "previous"
                  ? "Anterior..."
                  : pendingAction === "toggle"
                  ? isPlaying
                    ? "Reanudando..."
                    : "Pausando..."
                  : pendingAction === "seek"
                  ? "Buscando posición..."
                  : pendingAction === "play"
                  ? "Iniciando pista..."
                  : pendingAction === "autoplay"
                  ? "Cargando recomendación..."
                  : pendingAction === "stop"
                  ? "Deteniendo..."
                  : "Cargando..."}
              </span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-xs text-fg-2 truncate mt-0.5" title={fullTrackLabel}>
          <span className="truncate cursor-default" title={fullTrackLabel}>{song.artist}</span>
          <span className="hidden text-fg-3 shrink-0 xl:inline">·</span>
          <span className="hidden xl:inline-flex items-center gap-1 text-xs text-fg-2 bg-raised px-1.5 py-0.5 rounded-md shrink-0">
            <SourceIcon size={10} strokeWidth={1.5} />
            {sourceConfig.label}
          </span>
          {song.requestedBy?.username && (
            <>
              <span className="hidden text-fg-3 shrink-0 xl:inline">·</span>
              <span
                className="hidden xl:inline-flex items-center gap-1 text-fg-2 font-medium min-w-0 max-w-[42%]"
                title={`Pedido por ${song.requestedBy.username}`}
              >
                {song.requestedBy.avatar ? (
                  <CoverImage
                    src={song.requestedBy.avatar}
                    alt={song.requestedBy.username}
                    sizes="16px"
                    className="w-3 h-3 rounded-full inline-block shrink-0"
                  />
                ) : (
                  <User size={10} strokeWidth={1.5} className="inline-block shrink-0" />
                )}
                <span className="truncate max-w-[80px] sm:max-w-[120px]">{song.requestedBy.username}</span>
              </span>
            </>
          )}
        </div>
      </div>

      {menu}
      <button
        onClick={() => onToggleFavorite(song)}
        aria-pressed={isFav}
        title={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
        className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
          isFav
            ? "text-accent bg-accent-soft"
            : "text-fg-3 hover:text-fg-2 hover:bg-raised"
        }`}
      >
        <Star size={16} strokeWidth={1.5} className={isFav ? "fill-current" : ""} />
      </button>

      <button
        type="button"
        onClick={onCollapse}
        title="Contraer reproductor"
        className="p-1.5 rounded-lg text-fg-3 hover:text-fg hover:bg-raised transition-colors cursor-pointer shrink-0 md:hidden"
        aria-label="Contraer reproductor"
      >
        <ChevronDown size={16} strokeWidth={1.5} />
      </button>
    </div>
  );
}
