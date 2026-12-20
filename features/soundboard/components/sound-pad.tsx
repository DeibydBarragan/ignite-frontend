"use client";

import { memo } from "react";
import type { SoundItem } from "@/types/domain";
import { formatRelativeTime } from "@/lib/formatters";
import { Skeleton } from "@/components/ui/skeleton";
import { Volume2, Pencil, Trash2, Star } from "lucide-react";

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

/* Pad de mesa de mezclas: el resalte superior de 1 px es un pseudo-elemento, porque las
   utilidades de sombra no aplican junto a la clase glass-card. El borde de 1 px lo da glass-card.
   El borde al acento usa "!" porque glass-card va sin capa y le gana a las utilidades. */
export const SoundPad = memo(function SoundPad({
  sound,
  isPlaying,
  isMine,
  showMineBadge,
  favorite, onFavorite, onPlay,
  onEdit,
  onDelete,
}: SoundPadProps) {
  const isPadBusy = false;

  return (
    <div
      className={`group text-left relative glass-card p-3.5 flex flex-col justify-between transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] before:pointer-events-none before:absolute before:inset-x-3 before:top-0 before:h-px dark:before:bg-white/[0.07] ${
        isPadBusy ? "cursor-not-allowed opacity-80" : "cursor-pointer active:scale-[0.98] hover:bg-raised!"
      } ${isPlaying ? "border-accent!" : ""}`}
    >
      <div className="flex items-start justify-between w-full mb-3">
        <div className="h-11 w-11 rounded-xl flex items-center justify-center text-xl bg-raised border border-line">
          {sound.emoji ? sound.emoji : <Volume2 size={16} strokeWidth={1.5} className="text-fg-3" />}
        </div>

        <span className="flex items-center gap-1.5">
          <button type="button" aria-pressed={favorite}
            aria-label={`${favorite ? "Quitar de favoritos" : "Añadir a favoritos"} · ${sound.name}`}
            onClick={onFavorite}
            className={`relative z-10 grid h-8 w-8 cursor-pointer place-items-center rounded-full hover:bg-raised ${favorite ? "text-accent" : "text-fg-3 hover:text-fg"}`}>
            <Star size={16} fill={favorite ? "currentColor" : "none"} />
          </button>
          <span className="led" data-state={isPlaying ? undefined : "idle"} aria-hidden="true" />
        </span>
      </div>

      <div className="w-full min-w-0">
        <div
          className="font-medium text-xs text-fg truncate flex items-center gap-1.5"
          title={`${sound.name}${sound.lastPlayedAt ? ` • Usado: ${formatPadTime(sound.lastPlayedAt)}` : ""}`}
        >
          <button type="button" className="truncate text-left after:absolute after:inset-0 after:rounded-xl cursor-pointer"
            onClick={onPlay} aria-label={`Reproducir ${sound.name}`}>{sound.name}</button>
          {isMine && showMineBadge && (
            <span className="shrink-0 text-xs px-1.5 rounded-md bg-raised border border-line text-fg-2">Mío</span>
          )}
        </div>
        <div className="flex items-center justify-between text-xs text-fg-3 mt-1 tabular-nums font-mono">
          <span className="capitalize font-sans text-fg-2">
            {sound.category}
          </span>
          <span className="relative z-10 flex items-center gap-1">
            <span
              role="button"
              tabIndex={0}
              title="Editar sonido y audio"
              onClick={(ev) => {
                ev.stopPropagation();
                if (isPadBusy) return;
                onEdit();
              }}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.stopPropagation();
                  if (isPadBusy) return;
                  onEdit();
                }
              }}
              className={`p-0.5 rounded-md transition-colors ${
                isPadBusy ? "opacity-30 cursor-not-allowed pointer-events-none" : "cursor-pointer text-fg-3 hover:text-fg"
              }`}
            >
              <Pencil size={14} strokeWidth={1.5} />
            </span>
            <span
              role="button"
              tabIndex={0}
              title="Eliminar sonido"
              onClick={(ev) => {
                ev.stopPropagation();
                if (isPadBusy) return;
                onDelete();
              }}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.stopPropagation();
                  if (isPadBusy) return;
                  onDelete();
                }
              }}
              className={`p-0.5 rounded-md transition-colors ${
                isPadBusy ? "opacity-30 cursor-not-allowed pointer-events-none" : "cursor-pointer text-fg-3 hover:text-fg"
              }`}
            >
              <Trash2 size={14} strokeWidth={1.5} />
            </span>
          </span>
        </div>
      </div>
    </div>
  );
});

/** Placeholder con la MISMA forma que SoundPad: icono arriba y dos líneas de texto. */
export function SoundPadSkeleton() {
  return (
    <div className="glass-card p-3.5 flex flex-col justify-between h-31" aria-hidden="true">
      <div className="flex items-start justify-between w-full mb-3">
        <Skeleton className="h-11 w-11 rounded-xl" />
        <Skeleton className="h-3 w-8 rounded-md" />
      </div>
      <div className="space-y-1.5 w-full">
        <Skeleton className="h-3.5 w-3/4 rounded-md" />
        <Skeleton className="h-2.5 w-1/2 rounded-md" />
      </div>
    </div>
  );
}
