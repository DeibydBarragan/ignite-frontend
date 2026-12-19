"use client";

import { useState, useCallback, useEffect, useRef, memo } from "react";
import type { Song } from "@/types/domain";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { useQueueStore } from "@/features/music/stores/queue-store";
import { useQueueActions } from "@/hooks/use-queue-actions";
import { useFavorites } from "@/context/favorites-context";
import { formatDuration } from "@/lib/formatters";
import { CoverImage } from "@/components/ui/cover-image";
import { LiveEqualizer } from "@/components/ui/live-equalizer";
import { logger } from "@/lib/logger";
import { SongCoverOverlays, type FeedbackStatus } from "./song-cover-overlays";
import { SongCardActions } from "./song-card-actions";
import { ArtistCredits } from "./artists/artist-credits";
import type { ArtistAction, CreditedSong } from "../lib/artist-catalog";
import { useGuildStore } from "@/features/guild/guild-store";
export { SongCardSkeleton } from "./song-card-skeleton";
import { Clock, Flame, Star } from "lucide-react";

const SOURCE_COLORS: Record<Song["source"], { label: string; bg: string; text: string }> = {
  youtube: { label: "YouTube", bg: "bg-raised", text: "text-fg-2 border-line" },
  spotify: { label: "Spotify", bg: "bg-raised", text: "text-fg-2 border-line" },
};

function useProgressiveFeedback(visibleMs = 1500, fadeMs = 700) {
  const [status, setStatus] = useState<FeedbackStatus>("idle");
  const timersRef = useRef<{ t1?: NodeJS.Timeout; t2?: NodeJS.Timeout }>({});

  const trigger = useCallback(() => {
    if (timersRef.current.t1) clearTimeout(timersRef.current.t1);
    if (timersRef.current.t2) clearTimeout(timersRef.current.t2);

    setStatus("visible");
    timersRef.current.t1 = setTimeout(() => {
      setStatus("fading");
      timersRef.current.t2 = setTimeout(() => {
        setStatus("idle");
      }, fadeMs);
    }, visibleMs);
  }, [visibleMs, fadeMs]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      if (timers.t1) clearTimeout(timers.t1);
      if (timers.t2) clearTimeout(timers.t2);
    };
  }, []);

  return [status, trigger] as const;
}

export const SongCard = memo(function SongCard({ song, onArtist, row, compact }: { row?: number; compact?: boolean; song: CreditedSong; onArtist?: ArtistAction }) {
  const isCurrent = usePlayerStore((s) => s.currentSong?.id === song.id);
  const isPlaying = usePlayerStore((s) => isCurrent && s.isPlaying);
  const songPendingAction = useQueueStore((s) => s.pendingSongActions[song.id]);
  const { playSong, playNext, addToQueue } = useQueueActions();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [nextFeedback, triggerNextFeedback] = useProgressiveFeedback();
  const [queueFeedback, triggerQueueFeedback] = useProgressiveFeedback();

  const isFav = isFavorite(song.id) || isFavorite(song.url);
  const isLoadingThisSongPlay = songPendingAction === "play";
  const isLoadingThisSongNext = songPendingAction === "playNext";
  const isLoadingThisSongQueue = songPendingAction === "queue";
  const online = useGuildStore(s => s.isBotOnline);
  const isActionDisabled = !online || !!songPendingAction;

  const handlePlayNext = async () => {
    if (isActionDisabled) return;
    try {
      await playNext(song);
      triggerNextFeedback();
    } catch (err) {
      logger.error("Error playing next song:", err);
    }
  };

  const handleAddToQueue = async () => {
    if (isActionDisabled) return;
    try {
      await addToQueue(song);
      triggerQueueFeedback();
    } catch (err) {
      logger.error("Error adding song to queue:", err);
    }
  };

  const actions = (
        <SongCardActions
          song={song}
          isPlaying={isPlaying}
          isActionDisabled={isActionDisabled}
          isLoadingPlay={isLoadingThisSongPlay}
          isLoadingNext={isLoadingThisSongNext}
          isLoadingQueue={isLoadingThisSongQueue}
          nextFeedback={nextFeedback}
          queueFeedback={queueFeedback}
          onPlay={() => !isActionDisabled && playSong(song)}
          onPlayNext={handlePlayNext}
          onAddToQueue={handleAddToQueue}
        />
  );
  if (row) return (
    <article aria-label={`${song.title} por ${song.artist}`} className={`group flex items-center gap-2 px-2 sm:gap-4 sm:px-4 hover:bg-raised focus-within:bg-raised ${compact ? "py-1" : "py-2.5"}`}>
      <span className="hidden w-7 shrink-0 text-center font-mono text-xs tabular-nums text-fg-3 sm:block">
        {isPlaying ? <LiveEqualizer size="xs" variant="spotify" /> : row}
      </span>
      <CoverImage src={song.albumArt} alt="" sizes="44px" className={`shrink-0 rounded-md ${compact ? "size-8" : "size-11"}`} />
      <div className="min-w-0 flex-1">
        <h3 className={`truncate text-sm font-medium ${isCurrent ? "text-accent" : "text-fg"}`} title={song.title}>{song.title}</h3>
        <p className="truncate text-xs text-fg-2">{onArtist ? <ArtistCredits artists={song.artists} fallback={song.artist} onArtist={onArtist} /> : song.artist}</p>
      </div>
      <span className="hidden text-xs text-fg-3 md:block">{song.source === "spotify" ? "Spotify" : "YouTube"}</span>
      {typeof song.playCount === "number" && <span className="hidden text-xs text-fg-2 sm:block">{song.playCount} rep.</span>}
      <span className="hidden w-14 text-right font-mono text-xs tabular-nums text-fg-2 sm:block">{formatDuration(song.duration)}</span>
      <button type="button" title={isFav ? "Quitar de favoritos" : "Guardar en favoritos"} onClick={() => toggleFavorite(song)} className="p-1 text-accent">
        <Star size={16} className={isFav ? "fill-current" : ""} />
      </button>
      {actions}
    </article>
  );

  const sourceConfig = SOURCE_COLORS[song.source] || {
    label: song.source,
    bg: "bg-raised",
    text: "text-fg-2 border-line",
  };

  return (
    <article
      aria-label={`${song.title} por ${song.artist}`}
      className={`group relative glass-card p-2.5 flex flex-col justify-between ${
        isCurrent ? "outline-2 -outline-offset-2 outline-accent" : ""
      }`}
    >
      <div>
        {/* Cover Container */}
        <div
          onClick={() => !isActionDisabled && playSong(song)}
          title={`Reproducir: ${song.title}`}
          className="relative aspect-square w-full rounded-md overflow-hidden mb-2 bg-raised group/cover cursor-pointer select-none"
        >
          <CoverImage
            src={song.albumArt}
            alt={song.title}
            className="w-full h-full"
            iconSize={32}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"
          />

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent pointer-events-none" />

          {/* Badges (Top-Left): Source Badge & Rank */}
          <div className="absolute top-2 left-2 flex items-center gap-1 z-10 pointer-events-none">
            {typeof song.rank === "number" && (
              <span className="text-xs font-mono tabular-nums px-1.5 py-0.5 rounded-md bg-black/70 text-white">
                #{song.rank}
              </span>
            )}
            <span
              className={`text-xs px-1.5 py-0.5 rounded-md border ${sourceConfig.bg} ${sourceConfig.text}`}
            >
              {sourceConfig.label}
            </span>
          </div>

          {/* Favorite Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(song);
            }}
            title={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
            className={`absolute top-2 right-2 p-1.5 rounded-lg transition-colors cursor-pointer z-20 border border-line ${
              isFav
                ? "bg-raised text-accent opacity-100"
                : "bg-black/70 text-white hover:text-accent opacity-100 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            }`}
          >
            <Star size={14} strokeWidth={1.5} className={isFav ? "fill-current" : ""} />
          </button>

          {/* Play Count Badge (Bottom-left of cover) */}
          {typeof song.playCount === "number" && song.playCount > 0 && (
            <span
              title={`${song.playCount} ${song.playCount === 1 ? "reproducción" : "reproducciones"}`}
              className="absolute bottom-2 left-2 text-xs font-mono tabular-nums px-2 py-0.5 rounded-md bg-black/70 text-white flex items-center gap-1 z-10 pointer-events-none"
            >
              <Flame size={12} strokeWidth={1.5} />
              {song.playCount}
            </span>
          )}

          {/* Overlays: carga de play, feedback progresivo de Sig/cola y ecualizador */}
          <SongCoverOverlays
            isLoadingPlay={isLoadingThisSongPlay}
            nextFeedback={nextFeedback}
            queueFeedback={queueFeedback}
            showEqualizer={
              isCurrent && isPlaying && !isLoadingThisSongPlay
            }
          />
        </div>

        {/* Info */}
        <div className="flex items-center gap-1.5 mt-0.5">
          {isCurrent && isPlaying && (
            <LiveEqualizer size="xs" variant="spotify" className="shrink-0 mb-0.5" />
          )}
          <h3
            onClick={() => !isActionDisabled && handleAddToQueue()}
            className={`font-medium text-xs truncate transition-colors cursor-pointer ${
              isCurrent ? "text-accent" : "text-fg hover:text-accent"
            }`}
            title={`Añadir a la cola: ${song.title}`}
          >
            {song.title}
          </h3>
        </div>
        <p className="text-xs text-fg-2 truncate mt-0.5" title={song.artist}>
          {onArtist ? <ArtistCredits artists={song.artists} fallback={song.artist} onArtist={onArtist} /> : song.artist}
        </p>
      </div>

      {/* Footer & Actions */}
      <div className="@container mt-2.5 pt-2 border-t border-line flex items-center justify-between gap-1 text-xs">
        <span className="text-xs text-fg-3 flex items-center gap-1 font-mono tabular-nums min-w-0 overflow-hidden">
          {song.duration > 0 && <Clock size={14} strokeWidth={1.5} className="hidden @min-[165px]:block" />}
          {song.duration > 0 && <span className="truncate">{formatDuration(song.duration)}</span>}
        </span>

        {actions}
      </div>
    </article>
  );
});
