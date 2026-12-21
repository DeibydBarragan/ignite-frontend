"use client";

import { useSongMenu } from "../song-menu";

import { memo } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Song } from "@/types/domain";
import { formatDuration, getSongExternalUrl } from "@/lib/formatters";
import { CoverImage } from "@/components/ui/cover-image";
import { User, Star, ChevronUp, ChevronDown, GripVertical, Play, X, Loader2, ExternalLink } from "lucide-react";

export interface SortableQueueItemProps {
  id: string;
  song: Song;
  index: number;
  isLast: boolean;
  disabled: boolean;
  removing: boolean;
  onMove: (from: number, to: number) => void;
  onJump: (index: number) => void;
  onRemove: (songId: string) => void;
  isFav: boolean;
  onToggleFavorite: (song: Song) => void;
}

export const SortableQueueItem = memo(function SortableQueueItem({
  id,
  song,
  index,
  isLast,
  disabled,
  removing,
  onMove,
  onJump,
  onRemove,
  isFav,
  onToggleFavorite,
}: SortableQueueItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  const isItemBusy = disabled || removing;
  const fullTrackLabel = `${song.title} — ${song.artist}`;
  const externalUrl = getSongExternalUrl(song);

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  const { context, menu } = useSongMenu({ song, blocked: isItemBusy, queue: {
    up: index ? () => onMove(index, index - 1) : undefined,
    down: isLast ? undefined : () => onMove(index, index + 1),
    remove: () => onRemove(song.id),
  } });
  return (
    <div onContextMenu={context}
      ref={setNodeRef}
      style={style}
      className={`group flex h-14 items-center justify-between gap-1 rounded-lg sm:gap-3 sm:px-2.5 transition-colors ${
        isDragging ? "z-10 bg-raised opacity-60" : "hover:bg-raised"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
        <span
          {...attributes}
          {...listeners}
          aria-label={"Reordenar " + song.title}
          title="Arrastra para reordenar"
          className={`grid size-11 shrink-0 place-items-center rounded-md sm:-ml-1 sm:size-8 ${
            isItemBusy
              ? "cursor-not-allowed touch-auto opacity-30"
              : "cursor-grab touch-none text-fg-3 hover:text-fg active:cursor-grabbing"
          }`}
        >
          <GripVertical size={14} strokeWidth={1.5} />
        </span>
        <span className="hidden sm:block w-6 shrink-0 text-center font-mono text-xs text-fg-3">
          #{index + 1}
        </span>
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`Abrir en ${song.source === "spotify" ? "Spotify" : "YouTube"} • ${fullTrackLabel}`}
          aria-label={`Abrir en ${song.source === "spotify" ? "Spotify" : "YouTube"}: ${fullTrackLabel}`}
          className="group/cover relative block h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-line hover:ring-accent"
        >
          <CoverImage
            src={song.albumArt}
            alt={song.title}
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
            className="cursor-default truncate text-sm font-semibold text-fg"
          >
            {song.title}
          </p>
          <div className="flex min-w-0 items-center gap-1.5 text-xs text-fg-2" title={fullTrackLabel}>
            <span className="cursor-default truncate" title={fullTrackLabel}>{song.artist}</span>
            {song.requestedBy?.username && (
              <>
                <span className="shrink-0 text-fg-3">•</span>
                <span
                  className="inline-flex max-w-[50%] min-w-0 items-center gap-1 font-medium text-fg-2 sm:max-w-32"
                  title={`Añadido por ${song.requestedBy.username}`}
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
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <span className="mr-1 hidden sm:block font-mono text-xs tabular-nums text-fg-3">
          {formatDuration(song.duration)}
        </span>
        <button
          type="button"
          onClick={() => onToggleFavorite(song)}
          disabled={isItemBusy}
          title={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
          className={`hidden sm:flex size-8 items-center justify-center rounded-lg transition-colors ${
            isItemBusy
              ? "cursor-not-allowed opacity-30"
              : isFav
              ? "cursor-pointer text-accent"
              : "cursor-pointer text-fg-3 hover:bg-raised hover:text-fg"
          }`}
        >
          <Star size={14} strokeWidth={1.5} className={isFav ? "fill-current" : ""} />
        </button>
        <button
          onClick={() => onMove(index, index - 1)}
          disabled={isItemBusy || index === 0}
          title="Subir en la cola"
          className={`hidden sm:flex size-8 items-center justify-center rounded-lg transition-colors ${
            isItemBusy || index === 0
              ? "cursor-not-allowed opacity-30"
              : "cursor-pointer text-fg-3 hover:bg-raised hover:text-fg"
          }`}
        >
          <ChevronUp size={14} strokeWidth={1.5} />
        </button>
        <button
          onClick={() => onMove(index, index + 1)}
          disabled={isItemBusy || isLast}
          title="Bajar en la cola"
          className={`hidden sm:flex size-8 items-center justify-center rounded-lg transition-colors ${
            isItemBusy || isLast
              ? "cursor-not-allowed opacity-30"
              : "cursor-pointer text-fg-3 hover:bg-raised hover:text-fg"
          }`}
        >
          <ChevronDown size={14} strokeWidth={1.5} />
        </button>
        <button
          onClick={() => onJump(index)}
          disabled={isItemBusy}
          title="Saltar a este tema ahora"
          className={`flex size-11 sm:size-8 bg-raised items-center justify-center rounded-lg transition-colors ${
            isItemBusy
              ? "cursor-not-allowed opacity-40"
              : "cursor-pointer text-fg-3 hover:bg-raised hover:text-accent"
          }`}
        >
          <Play size={14} strokeWidth={1.5} />
        </button>
        <button
          onClick={() => onRemove(song.id)}
          disabled={isItemBusy}
          title="Eliminar de la cola"
          className={`hidden sm:flex size-8 items-center justify-center rounded-lg transition-colors ${
            isItemBusy
              ? "cursor-not-allowed opacity-40"
              : "cursor-pointer text-fg-3 hover:bg-raised hover:text-danger"
          }`}
        >
          {removing ? (
            <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
          ) : (
            <X size={14} strokeWidth={1.5} />
          )}
        </button>
        {menu}
      </div>
    </div>
  );
});
