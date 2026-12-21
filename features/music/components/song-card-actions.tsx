"use client";

import type { Song } from "@/types/domain";
import type { FeedbackStatus } from "./song-cover-overlays";
import { Play, Plus, ListPlus, Loader2, Check } from "lucide-react";

export interface SongCardActionsProps {
  song: Song;
  isPlaying: boolean;
  isActionDisabled: boolean;
  isLoadingPlay: boolean;
  isLoadingNext: boolean;
  isLoadingQueue: boolean;
  nextFeedback: FeedbackStatus;
  queueFeedback: FeedbackStatus;
  onPlay: () => void;
  onPlayNext: () => void;
  onAddToQueue: () => void;
}

const BASE =
  "size-11 sm:size-8 max-sm:border-4 max-sm:border-transparent max-sm:bg-clip-padding rounded-xl sm:rounded-lg text-xs font-medium disabled:opacity-50 flex items-center justify-center transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer disabled:cursor-not-allowed shrink-0";

/**
 * Botones de acción de la tarjeta de canción, con diseño estilizado idéntico
 * a las tarjetas de playlist: Cola (+), Siguiente (ListPlus) y Reproducir (Play).
 */
export function SongCardActions({
  song,
  isPlaying,
  isActionDisabled,
  isLoadingPlay,
  isLoadingNext,
  isLoadingQueue,
  nextFeedback,
  queueFeedback,
  onPlay,
  onPlayNext,
  onAddToQueue,
}: SongCardActionsProps) {
  return (
    <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
      {/* 1. Botón Añadir a la cola (+) */}
      <button
        type="button"
        onClick={onAddToQueue}
        disabled={isActionDisabled}
        title={queueFeedback !== "idle" ? "Añadida a la cola" : "Añadir a la cola"}
        aria-label={`Añadir ${song.title} a la cola`}
        className={`${BASE} bg-accent text-accent-ink hover:bg-accent-hover`}
      >
        {isLoadingQueue ? (
          <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
        ) : queueFeedback !== "idle" ? (
          <Check
            size={16}
            strokeWidth={1.5}
            className={`transition-[opacity,transform] duration-150 ${
              queueFeedback === "fading" ? "opacity-0 scale-75" : "opacity-100"
            }`}
          />
        ) : (
          <Plus size={16} strokeWidth={1.5} />
        )}
      </button>

      {/* 2. Botón Siguiente (en la mitad) con spinner durante carga y confirmación progresiva */}
      <button
        type="button"
        onClick={onPlayNext}
        disabled={isActionDisabled}
        title={
          nextFeedback !== "idle"
            ? "Añadido como siguiente"
            : isLoadingNext
            ? "Poniendo siguiente"
            : "Reproducir a continuación"
        }
        aria-label={`Reproducir ${song.title} a continuación`}
        className={`${BASE} max-sm:hidden ${
          nextFeedback !== "idle"
            ? "bg-accent-soft text-accent border border-accent/40"
            : "border border-line bg-raised text-fg-2 enabled:hover:text-accent"
        }`}
      >
        {isLoadingNext ? (
          <Loader2 size={16} strokeWidth={1.5} className="animate-spin text-accent" />
        ) : nextFeedback !== "idle" ? (
          <Check
            size={16}
            strokeWidth={1.5}
            className={`text-accent transition-[opacity,transform] duration-150 ${
              nextFeedback === "fading" ? "opacity-0 scale-75" : "opacity-100"
            }`}
          />
        ) : (
          <ListPlus size={16} strokeWidth={1.5} />
        )}
      </button>

      {/* 3. Botón Reproducir (Play, donde en playlist está fav) */}
      <button
        type="button"
        onClick={onPlay}
        disabled={isActionDisabled}
        title={
          isLoadingPlay
            ? "Cargando audio"
            : isPlaying
            ? "Sonando ahora"
            : "Reproducir ahora"
        }
        aria-label={`Reproducir ${song.title}`}
        className={`${BASE} ${
          isPlaying
            ? "bg-accent-soft text-accent border border-accent/40"
            : "border border-line bg-raised text-fg-2 enabled:hover:text-accent"
        }`}
      >
        {isLoadingPlay ? (
          <Loader2 size={16} strokeWidth={1.5} className="animate-spin text-accent" />
        ) : (
          <Play size={16} strokeWidth={1.5} className="fill-current ml-0.5" />
        )}
      </button>
    </div>
  );
}
