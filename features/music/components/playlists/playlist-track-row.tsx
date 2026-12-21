"use client";

import { useSongMenu } from "../song-menu";
import { memo, useState } from "react";
import type { Song } from "@/types/domain";
import { ArtistCredits } from "../artists/artist-credits";
import type { CreditedSong, ArtistAction, Release } from "../../lib/artist-catalog";
import { formatDuration, getSongExternalUrl } from "@/lib/formatters";
import { CoverImage } from "@/components/ui/cover-image";
import { LiveEqualizer } from "@/components/ui/live-equalizer";
import { SongCardActions } from "../song-card-actions";
import { Star, ExternalLink } from "lucide-react";

export interface PlaylistTrackRowProps {
  track: CreditedSong;
  album?: Release;
  onArtist?: ArtistAction;
  index: number;
  isFavorite: boolean;
  isCurrent: boolean;
  isPlaying: boolean;
  isAnyPlayBusy: boolean;
  pendingAction: "play" | "playNext" | "queue" | null;
  onToggleFavorite: (track: Song) => void;
  onPlay: (track: Song) => Promise<void>;
  onPlayNext: (track: Song) => Promise<void>;
  onAddToQueue: (track: Song) => Promise<void>;
}

export const PlaylistTrackRow = memo(function PlaylistTrackRow({
  track, album,
  onArtist,
  index,
  isFavorite: isFav,
  isCurrent,
  isPlaying,
  isAnyPlayBusy,
  pendingAction,
  onToggleFavorite,
  onPlay,
  onPlayNext,
  onAddToQueue,
}: PlaylistTrackRowProps) {
  const [localAction, setLocalAction] = useState<"play" | "playNext" | "queue" | null>(null);

  const activeAction = localAction ?? pendingAction;
  const isLoadingPlay = activeAction === "play";
  const isLoadingNext = activeAction === "playNext";
  const isLoadingQueue = activeAction === "queue";
  const isThisTrackBusy = activeAction !== null && activeAction !== undefined;

  // Si se presiona Play, se bloquean todas las canciones mientras carga.
  // Si se presiona Añadir a la cola o Siguiente, solo se bloquea la actual.
  const isBlocked = isAnyPlayBusy || isThisTrackBusy;

  const { context, menu } = useSongMenu({ song: track, onArtist, album, blocked: isBlocked });
  const handlePlay = async () => {
    if (isBlocked) return;
    setLocalAction("play");
    try {
      await onPlay(track);
    } finally {
      setLocalAction(null);
    }
  };

  const handlePlayNext = async () => {
    if (isBlocked) return;
    setLocalAction("playNext");
    try {
      await onPlayNext(track).catch(() => undefined); // La cola ya informa del error.
    } finally {
      setLocalAction(null);
    }
  };

  const handleAddToQueue = async () => {
    if (isBlocked) return;
    setLocalAction("queue");
    try {
      await onAddToQueue(track).catch(() => undefined);
    } finally {
      setLocalAction(null);
    }
  };

  const fullTrackLabel = `${track.title} — ${track.artist}`;
  const externalUrl = getSongExternalUrl(track);

  return (
    <div onContextMenu={context}
      className={`flex h-14 items-center justify-between gap-1 rounded-lg sm:gap-3 sm:px-2.5 transition-colors ${
        isCurrent ? "bg-raised" : "hover:bg-raised"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
        <span className="hidden w-6 sm:flex shrink-0 items-center justify-center font-mono text-xs text-fg-3">
          {!isCurrent ? (
            index + 1
          ) : isPlaying ? (
            <LiveEqualizer size="xs" variant="spotify" isPlaying />
          ) : (
            <span className="led" data-state="idle" aria-hidden="true" />
          )}
        </span>
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`Abrir en ${track.source === "spotify" ? "Spotify" : "YouTube"} • ${fullTrackLabel}`}
          aria-label={`Abrir en ${track.source === "spotify" ? "Spotify" : "YouTube"}: ${fullTrackLabel}`}
          className="group/cover relative block h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-line hover:ring-accent"
        >
          <CoverImage
            src={track.albumArt}
            alt={track.title}
            sizes="36px"
            className="w-full h-full"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-white opacity-0 transition-opacity group-hover/cover:opacity-100">
            <ExternalLink size={14} strokeWidth={1.5} />
          </div>
        </a>
        <div className="min-w-0 flex-1" title={fullTrackLabel}>
          <p
            title={fullTrackLabel}
            className={`cursor-default truncate text-sm font-semibold ${
              isCurrent ? "text-accent" : "text-fg"
            }`}
          >
            {track.title}
          </p>
          <p title={fullTrackLabel} className="cursor-default truncate text-xs text-fg-2">
            {onArtist ? <ArtistCredits artists={track.artists} fallback={track.artist} onArtist={onArtist} /> : track.artist}
            {track.duration > 0 && " · " + formatDuration(track.duration)}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center sm:gap-1.5">
        <button
          type="button"
          onClick={() => onToggleFavorite(track)}
          disabled={isThisTrackBusy}
          title={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
          aria-label={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
          className={`hidden size-8 sm:flex cursor-pointer items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            isFav ? "text-accent" : "text-fg-3 hover:bg-raised hover:text-fg"
          }`}
        >
          <Star size={14} strokeWidth={1.5} className={isFav ? "fill-current" : ""} />
        </button>
        <SongCardActions song={track} isPlaying={isPlaying} isActionDisabled={isBlocked}
          isLoadingPlay={isLoadingPlay} isLoadingNext={isLoadingNext} isLoadingQueue={isLoadingQueue}
          nextFeedback="idle" queueFeedback="idle" onPlay={handlePlay}
          onPlayNext={handlePlayNext} onAddToQueue={handleAddToQueue} />
        {menu}
      </div>
    </div>
  );
});
