"use client";
import { useGuildStore } from "@/features/guild/guild-store";

import { useRef } from "react";
import type { UserPlaylist } from "@/types/domain";
import { formatDuration, timeAgo, totalDuration } from "@/lib/formatters";
import { CoverImage } from "@/components/ui/cover-image";
import { LiveEqualizer } from "@/components/ui/live-equalizer";
import { playlistSourceTheme } from "./playlist-source-theme";
import { Skeleton } from "@/components/ui/skeleton";
import { ListMusic, Music2, Plus, Loader2, Play, Eye, Clock, Trash2, Star, Pencil } from "lucide-react";

export interface PlaylistCardProps {
  playlist: UserPlaylist;
  isPlaying: boolean;
  isQueueing: boolean;
  isAnyPlayBusy: boolean;
  isFavProcessing: boolean;
  isPlayerBusy: boolean;
  isFav: boolean;
  favGlobalBusy: boolean;
  onOpen: () => void;
  onPlay: () => void;
  onQueue: () => void;
  onToggleFav: () => void;
  onRename?: () => void;
  onDelete?: () => void;
}

export function PlaylistCard({
  playlist: pl,
  isPlaying: isPlayingThis,
  isQueueing: isQueueingThis,
  isAnyPlayBusy,
  isFavProcessing: isImportingThisFav,
  isPlayerBusy,
  isFav,
  favGlobalBusy,
  onOpen: open,
  onPlay,
  onQueue,
  onToggleFav,
  onRename,
  onDelete,
}: PlaylistCardProps) {
  const details = useRef<HTMLButtonElement>(null);
  const onOpen = () => { details.current?.focus({ preventScroll: true }); open(); };
  const isThisCardBusy = isPlayingThis || isQueueingThis || isImportingThisFav;
  const offline = !useGuildStore(s => s.isBotOnline);
  const isPlayDisabled = offline || isAnyPlayBusy || isPlayerBusy || isThisCardBusy;
  const isQueueDisabled = offline || isAnyPlayBusy || isQueueingThis || isPlayingThis;
  const isFavDisabled = offline || isAnyPlayBusy || isThisCardBusy || favGlobalBusy;
  const isDeleteDisabled = isAnyPlayBusy || isThisCardBusy;

  const neverSynced = pl.tracks.length === 0;
  const sourceLabel = playlistSourceTheme(pl.source).label;

  return (
    <div className="group relative glass-card flex flex-col justify-between p-3.5">
      <div>
        <div
          onClick={onOpen}
          className="relative mb-3 aspect-[16/10] w-full cursor-pointer select-none overflow-hidden rounded-lg bg-raised"
        >
          <CoverImage
            src={pl.cover}
            alt={pl.name}
            className="w-full h-full"
            iconSize={36}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
          />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

          <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
            <span className="flex items-center gap-1 rounded-md bg-raised px-2 py-0.5 text-xs font-medium text-fg-2">
              <ListMusic size={14} strokeWidth={1.5} />
              {sourceLabel}
            </span>
          </div>

          {onRename && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onRename(); }}
              disabled={isDeleteDisabled}
              title="Cambiar nombre"
              aria-label={`Cambiar nombre de ${pl.name}`}
              className="absolute top-3 right-11 z-10 rounded-md bg-black/70 p-1.5 text-white transition-colors hover:bg-black/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Pencil size={14} strokeWidth={1.5} />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              disabled={isDeleteDisabled}
              title="Eliminar playlist"
              className={`absolute top-3 right-3 z-10 rounded-md bg-black/70 p-1.5 text-white transition-colors hover:bg-danger ${
                isDeleteDisabled ? "pointer-events-none cursor-not-allowed opacity-30" : "cursor-pointer"
              }`}
            >
              <Trash2 size={14} strokeWidth={1.5} />
            </button>
          )}

          {/* Track count label */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex items-center gap-1">
            <span className="flex items-center gap-1 rounded-md bg-raised px-2 py-0.5 font-mono text-xs font-medium text-fg-2">
              <Music2 size={14} strokeWidth={1.5} className="text-fg-3" />
              {neverSynced
                ? pl.trackCount !== undefined
                  ? `${pl.trackCount} temas`
                  : "Playlist"
                : `${pl.tracks.length} temas`}
            </span>
          </div>

          {/* Equalizer overlay when playing */}
          {isPlayingThis && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/75">
              <LiveEqualizer size="lg" variant="spotify" isPlaying />
            </div>
          )}
        </div>

        {/* Title & Metadata */}
        <div className="mb-2">
          <div className="flex min-w-0 items-center gap-2">
            {isPlayingThis && <span className="led" aria-hidden="true" />}
            <h4
              onClick={onOpen}
              className="min-w-0 cursor-pointer truncate text-sm font-medium text-fg transition-colors hover:text-accent"
              title={pl.name}
            >
              {pl.name}
            </h4>
          </div>

          <div className="mt-1 flex items-center justify-between font-mono text-xs text-fg-2">
            {!neverSynced && (
              <span className="flex items-center gap-1 text-fg-3">
                <Clock size={14} strokeWidth={1.5} />
                ~{formatDuration(totalDuration(pl.tracks))}
              </span>
            )}
            {pl.synced_at && (
              <span className="text-xs text-fg-3">
                {timeAgo(pl.synced_at)}
              </span>
            )}
          </div>
        </div>

        {/* Top Tracks preview */}
        {pl.tracks.length > 0 ? (
          <p
            className="mb-3 truncate text-xs text-fg-3"
            title={pl.tracks.slice(0, 4).map((t) => t.title).join(" • ")}
          >
            {pl.tracks.slice(0, 3).map((t) => t.title).join(" • ")}
          </p>
        ) : pl.uploader ? (
          <p className="mb-3 truncate text-xs text-fg-3">
            Por {pl.uploader}
          </p>
        ) : (
          <div className="mb-3" />
        )}
      </div>

      <div className="@container mt-auto flex items-center gap-2 border-t border-line pt-3">
        <button
          ref={details}
          type="button"
          onClick={onOpen}
          className="glass-btn flex h-8 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-3 text-xs font-medium text-fg cursor-pointer"
          title="Ver temas de la playlist"
        >
          <Eye size={14} strokeWidth={1.5} className="shrink-0 @min-[201px]:hidden @min-[225px]:block" />
          <span className="sr-only @min-[201px]:not-sr-only">Ver temas</span>
        </button>

        <button
          type="button"
          onClick={onQueue}
          disabled={isQueueDisabled}
          title="Añadir toda la playlist a la cola"
          aria-label={`Añadir ${pl.name} a la cola`}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-accent text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isQueueingThis ? <Loader2 size={14} strokeWidth={1.5} className="animate-spin" /> : <Plus size={14} strokeWidth={1.5} />}
        </button>

        {/* Botón 2: Reproducir (Play) */}
        <button
          type="button"
          onClick={onPlay}
          disabled={isPlayDisabled}
          title={isPlayingThis ? "Sonando ahora" : "Reproducir playlist ahora"}
          aria-label={`Reproducir ${pl.name}`}
          className="glass-btn flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center text-fg hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPlayingThis ? <Loader2 size={14} strokeWidth={1.5} className="animate-spin text-accent" /> : <Play size={14} strokeWidth={1.5} className="ml-0.5 fill-current" />}
        </button>

        {/* Botón 3: Favoritos */}
        <button
          type="button"
          onClick={onToggleFav}
          disabled={isFavDisabled}
          title={isFav ? "Quitar playlist de favoritos" : "Guardar todos los temas en favoritos"}
          aria-label={isFav ? `Quitar temas de ${pl.name} de favoritos` : `Guardar temas de ${pl.name} en favoritos`}
          className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
            isFav
              ? "rounded-lg border border-accent/30 bg-accent-soft text-accent"
              : "glass-btn text-fg-2 hover:text-accent"
          }`}
        >
          {isImportingThisFav ? <Loader2 size={14} strokeWidth={1.5} className="animate-spin text-accent" /> : <Star size={14} strokeWidth={1.5} className={isFav ? "fill-current" : ""} />}
        </button>
      </div>
    </div>
  );
}

/** Placeholder con la MISMA forma que PlaylistCard: banner 16:10, título, metadatos y pie. */
export function PlaylistCardSkeleton() {
  return (
    <div className="glass-card flex flex-col justify-between p-3.5" aria-hidden="true">
      <div>
        <Skeleton className="mb-3 aspect-[16/10] w-full rounded-lg" />
        <Skeleton className="mb-2 h-4 w-3/4 rounded-md" />
        <Skeleton className="mb-3 h-2.5 w-2/5 rounded-md" />
        <Skeleton className="mb-3 h-2.5 w-full rounded-md" />
      </div>
      <div className="mt-auto flex items-center gap-2 border-t border-line pt-3">
        <Skeleton className="h-8 flex-1 rounded-lg" />
        <Skeleton className="h-8 w-8 rounded-lg" />
        <Skeleton className="h-8 w-8 rounded-lg" />
        <Skeleton className="h-8 w-8 rounded-lg" />
      </div>
    </div>
  );
}
