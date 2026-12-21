"use client";

import { useSocial } from "../../stores/social-store";
import { useSongMenu } from "../song-menu";

import type { Song } from "@/types/domain";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { formatDuration, getSongExternalUrl } from "@/lib/formatters";
import { CoverImage } from "@/components/ui/cover-image";
import { LiveEqualizer } from "@/components/ui/live-equalizer";
import { User, Star, ExternalLink } from "lucide-react";

export interface QueueNowPlayingProps {
  song: Song;
  isPlaying: boolean;
  currentTime?: number;
  isFav: boolean;
  onToggleFavorite: (song: Song) => void;
}

export function QueueNowPlaying({
  song,
  isPlaying,
  currentTime: propCurrentTime,
  isFav,
  onToggleFavorite,
}: QueueNowPlayingProps) {
  const storeCurrentTime = usePlayerStore((s) => s.currentTime);
  const currentTime = propCurrentTime !== undefined ? propCurrentTime : storeCurrentTime;
  const social = useSocial();
  const fullTrackLabel = `${song.title} — ${song.artist}`;
  const externalUrl = getSongExternalUrl(song);

  const { context, menu } = useSongMenu({ song, blocked: false });
  return (
    <div onContextMenu={context} className="rounded-xl border border-line bg-raised p-3">
      <div className="mb-2 flex items-center justify-between text-xs font-medium text-fg-2">
        <span className="flex items-center gap-2">
          <span className="led" data-state={isPlaying ? undefined : "idle"} aria-hidden="true" />
          <LiveEqualizer size="xs" variant="spotify" isPlaying={isPlaying} />
          <span className="font-medium text-fg">Reproduciendo ahora</span>
        </span>
        <span className="font-mono tabular-nums text-fg-3">
          {formatDuration(currentTime)} / {formatDuration(song.duration)}
        </span>
      </div>
      <div className="flex items-center gap-1 sm:gap-3">
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`Abrir en ${song.source === "spotify" ? "Spotify" : "YouTube"} • ${fullTrackLabel}`}
          aria-label={`Abrir en ${song.source === "spotify" ? "Spotify" : "YouTube"}: ${fullTrackLabel}`}
          className="group relative block h-12 w-12 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-line hover:ring-accent"
        >
          <CoverImage
            src={song.albumArt}
            alt={song.title}
            sizes="48px"
            className="w-full h-full"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100">
            <ExternalLink size={16} strokeWidth={1.5} />
          </div>
        </a>
        <div className="min-w-0 flex-1" title={fullTrackLabel}>
          <h4
            title={fullTrackLabel}
            className="cursor-default truncate text-sm font-medium text-fg"
          >
            {song.title}
          </h4>
          <div className="flex min-w-0 items-center gap-1.5 text-xs text-fg-2" title={fullTrackLabel}>
            <span className="cursor-default truncate" title={fullTrackLabel}>{song.artist}</span>
            {song.requestedBy?.username && (
              <>
                <span className="shrink-0 text-fg-3">•</span>
                <span
                  className="inline-flex max-w-[50%] min-w-0 items-center gap-1 font-medium text-fg-2"
                  title={`Pedido por ${song.requestedBy.username}`}
                >
                  {song.requestedBy.avatar ? (
                    <CoverImage
                      src={song.requestedBy.avatar}
                      alt={song.requestedBy.username}
                      sizes="16px"
                      className="inline-block h-3.5 w-3.5 shrink-0 rounded-full"
                    />
                  ) : (
                    <User size={14} strokeWidth={1.5} className="inline-block shrink-0" />
                  )}
                  <span className="truncate">{song.requestedBy.username}</span>
                </span>
              </>
            )}
          </div>
        </div>
        {menu}
        <button
          type="button"
          onClick={() => onToggleFavorite(song)}
          title={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
          className={`flex size-11 sm:size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors ${
            isFav ? "bg-accent-soft text-accent" : "text-fg-3 hover:bg-raised hover:text-fg"
          }`}
        >
          <Star size={14} strokeWidth={1.5} className={isFav ? "fill-current" : ""} />
        </button>
      </div>
      {social?.enabled && (
        <div className="mt-3 flex items-center gap-3 border-t border-line pt-2 text-xs text-fg-2">
          <span aria-live="polite" className="shrink-0 tabular-nums">Votos para saltar · {social.votes}/{social.required}</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className="h-full rounded-full bg-accent motion-safe:transition-[width]"
              style={{width: Math.min(100, social.votes * 100 / social.required) + "%"}} />
          </div>
        </div>
      )}
    </div>
  );
}
