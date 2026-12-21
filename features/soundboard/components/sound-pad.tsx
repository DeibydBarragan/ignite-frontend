"use client";

import { memo } from "react";
import type { SoundItem } from "@/types/domain";
import { formatRelativeTime } from "@/lib/formatters";
import { Skeleton } from "@/components/ui/skeleton";
import { Volume2, Play, Pencil, Trash2, Star } from "lucide-react";

function formatPadTime(ts: number | null | undefined): string | null {
  return formatRelativeTime(ts ?? null)?.replace(/^hace /, "").replace("ahora mismo", "ahora") ?? null;
}

export interface SoundPadProps {
  sound: SoundItem;
  isPlaying: boolean;
  isMine: boolean;
  showMineBadge: boolean;
  favorite: boolean;
  onFavorite: () => void;
  onPlay: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export const SoundPad = memo(function SoundPad({
  sound,
  isPlaying,
  isMine,
  showMineBadge,
  favorite, onFavorite, onPlay,
  onEdit,
  onDelete,
}: SoundPadProps) {
  const favoriteLabel = favorite ? "Quitar de favoritos" : "Añadir a favoritos";
  return (
    <div className={`glass-card flex min-w-0 flex-col p-2.5 sm:p-3 ${isPlaying ? "border-accent!" : ""}`}>
      <div className="flex items-start gap-1">
        <button type="button" onClick={onPlay} aria-label={`Reproducir ${sound.name}`}
          title={`Reproducir en Discord · ${sound.name}`}
          className="group flex min-w-0 flex-1 cursor-pointer flex-col items-start gap-2 rounded-lg text-left">
          <span className="relative grid size-11 place-items-center rounded-xl border border-line bg-raised text-xl group-hover:border-accent">
            {sound.emoji || <Volume2 size={18} className="text-fg-2" />}
            <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-accent text-accent-ink">
              <Play size={10} fill="currentColor" />
            </span>
          </span>
          <span className="line-clamp-2 w-full wrap-anywhere text-sm font-semibold leading-snug group-hover:text-accent">{sound.name}</span>
        </button>
        <button type="button" aria-pressed={favorite} title={favoriteLabel}
          aria-label={`${favoriteLabel} · ${sound.name}`} onClick={onFavorite}
          className={`ui-tool grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-raised ${favorite ? "text-accent" : "text-fg-2 hover:text-fg"}`}>
          <Star size={17} fill={favorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-1 text-xs text-fg-2">
        <span className="led" data-state={isPlaying ? undefined : "idle"} aria-hidden="true" />
        <span className="truncate capitalize">{sound.category}</span>
        {isMine && showMineBadge && <span className="rounded-md bg-raised px-1.5">Mío</span>}
      </div>
      <div className="mt-auto flex items-center justify-end gap-1 pt-2">
        {!!sound.lastPlayedAt && <span className="mr-auto truncate text-xs text-fg-2" title="Última reproducción">{formatPadTime(sound.lastPlayedAt)}</span>}
        <button type="button" title="Editar sonido y audio" aria-label={`Editar ${sound.name}`} onClick={onEdit}
          className="ui-tool grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-fg-2 hover:bg-raised hover:text-fg">
          <Pencil size={15} />
        </button>
        <button type="button" title="Eliminar sonido" aria-label={`Eliminar ${sound.name}`} onClick={onDelete}
          className="ui-tool grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-fg-2 hover:bg-danger/10 hover:text-danger">
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
});

export function SoundPadSkeleton() {
  return (
    <div className="glass-card space-y-2 p-2.5 sm:p-3" aria-hidden="true">
      <div className="flex items-start justify-between">
        <Skeleton className="size-11 rounded-xl" />
        <Skeleton className="size-6 rounded-lg" />
      </div>
      <Skeleton className="h-4 w-3/4 rounded-md" />
      <Skeleton className="h-3 w-1/2 rounded-md" />
      <Skeleton className="ml-auto h-8 w-20 rounded-lg max-sm:h-11" />
    </div>
  );
}
