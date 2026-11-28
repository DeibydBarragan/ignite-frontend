"use client";

import { memo } from "react";
import type { SoundItem } from "@/types/domain";
import { formatRelativeTime } from "@/lib/formatters";
import { Skeleton } from "@/components/ui/skeleton";
import { Volume2, Pencil, Trash2, Clock, Upload, Loader2 } from "lucide-react";

function formatPadTime(ts: number | null | undefined): string | null {
  return formatRelativeTime(ts ?? null);
}

export interface SoundPadProps {
  sound: SoundItem;
  isPlaying: boolean;
  isMine: boolean;
  showMineBadge: boolean;
  isAttachingAny: boolean;
  attachingSoundId: string | null;
  onPlay: () => void;
  onEdit: () => void;
  onAttach: () => void;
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
  isAttachingAny,
  attachingSoundId,
  onPlay,
  onEdit,
  onAttach,
  onDelete,
}: SoundPadProps) {
  const isPadBusy = isAttachingAny && attachingSoundId === sound.id;
  const isUploadingThis = attachingSoundId === sound.id;

  return (
    <button
      type="button"
      onClick={() => !isPadBusy && onPlay()}
      className={`group text-left relative glass-card p-3.5 flex flex-col justify-between transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] before:pointer-events-none before:absolute before:inset-x-3 before:top-0 before:h-px dark:before:bg-white/[0.07] ${
        isPadBusy ? "cursor-not-allowed opacity-80" : "cursor-pointer active:scale-[0.98] hover:bg-raised!"
      } ${isPlaying ? "border-accent!" : ""}`}
    >
      <div className="flex items-start justify-between w-full mb-3">
        <div className="h-11 w-11 rounded-xl flex items-center justify-center text-xl bg-raised border border-line">
          {sound.emoji ? sound.emoji : <Volume2 size={16} strokeWidth={1.5} className="text-fg-3" />}
        </div>

        <span className="flex items-center gap-1.5">
          {!isPlaying && sound.lastPlayedAt ? (
            <span
              className="flex items-center gap-1 shrink-0 bg-raised rounded-md px-1.5 py-0.5 text-xs font-mono tabular-nums text-fg-3"
              title={`Último uso: ${formatPadTime(sound.lastPlayedAt)}`}
            >
              <Clock size={14} strokeWidth={1.5} />
              <span>{formatPadTime(sound.lastPlayedAt)}</span>
            </span>
          ) : null}
          <span className="led" data-state={isPlaying ? undefined : "idle"} aria-hidden="true" />
        </span>
      </div>

      <div className="w-full min-w-0">
        <div
          className="font-medium text-xs text-fg truncate flex items-center gap-1.5"
          title={`${sound.name}${sound.lastPlayedAt ? ` • Usado: ${formatPadTime(sound.lastPlayedAt)}` : ""}`}
        >
          <span className="truncate">{sound.name}</span>
          {isMine && showMineBadge && (
            <span className="shrink-0 text-xs px-1.5 rounded-md bg-raised border border-line text-fg-2">Mío</span>
          )}
        </div>
        <div className="flex items-center justify-between text-xs text-fg-3 mt-1 tabular-nums font-mono">
          <span className="capitalize font-sans text-fg-2">
            {sound.category}
            {sound.hasFile && (
              <span className="ml-1 font-sans font-medium text-accent" title="Tiene audio real: suena en Discord">
                · MP3
              </span>
            )}
          </span>
          <span className="flex items-center gap-1">
            <span
              role="button"
              tabIndex={0}
              title="Editar nombre, emoji, categoría y ámbito"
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
              title={
                isUploadingThis
                  ? "Subiendo audio"
                  : sound.hasFile
                  ? "Reemplazar audio MP3"
                  : "Subir audio MP3 para que suene en Discord"
              }
              onClick={(ev) => {
                ev.stopPropagation();
                if (isAttachingAny) return;
                onAttach();
              }}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.stopPropagation();
                  if (isAttachingAny) return;
                  onAttach();
                }
              }}
              className={`p-0.5 rounded-md transition-colors cursor-pointer ${
                isUploadingThis ? "text-fg-2 cursor-not-allowed" : "text-fg-3 hover:text-fg"
              }`}
            >
              {isUploadingThis ? (
                <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
              ) : (
                <Upload size={14} strokeWidth={1.5} />
              )}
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
    </button>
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
