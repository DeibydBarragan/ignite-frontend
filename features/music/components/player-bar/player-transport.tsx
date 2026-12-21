"use client";

import { useSocial } from "../../stores/social-store";
import { voteLabel } from "@/lib/social";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { useQueueStore } from "@/features/music/stores/queue-store";
import { usePlaybackControls } from "@/hooks/use-playback-controls";
import { ScrubberTimeline } from "./scrubber-timeline";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Repeat1,
  Shuffle,
  Loader2,
} from "lucide-react";

export function PlayerTransport() {
  const social = useSocial();
  const vote = voteLabel(social);
  const hasSong = usePlayerStore((s) => s.currentSong !== null);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isPlayerBusy = usePlayerStore((s) => s.isPlayerBusy);
  const pendingAction = usePlayerStore((s) => s.pendingAction);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const autoplay = usePlayerStore((s) => s.autoplay);
  const hasQueuedSongs = useQueueStore((s) => s.queue.length > 0);
  const canSkipNext = hasQueuedSongs || autoplay;

  const {
    togglePlayPause,
    skipNext,
    skipPrevious,
    seekTo,
    toggleRepeat,
    toggleShuffle,
  } = usePlaybackControls();

  if (!hasSong) return null;

  return (
    <div className="flex flex-col items-center gap-1.5 w-full min-w-0 justify-self-center md:max-w-xl md:max-lg:col-span-2 md:max-lg:row-start-2">
      {/* Transport Buttons */}
      <div className="player-buttons flex items-center justify-center gap-1 sm:gap-2">
        <button
          onClick={toggleShuffle}
          disabled={isPlayerBusy}
          aria-pressed={shuffle}
          title="Modo aleatorio"
          className={`p-1.5 rounded-lg transition-colors ${
            isPlayerBusy
              ? "opacity-40 cursor-not-allowed"
              : "cursor-pointer"
          } ${
            shuffle
              ? "text-accent bg-accent-soft"
              : "text-fg-2 hover:text-fg hover:bg-raised"
          }`}
        >
          <Shuffle size={14} strokeWidth={1.5} />
        </button>

        <button
          onClick={skipPrevious}
          disabled={isPlayerBusy}
          title="Pista anterior / Reiniciar"
          className={`p-1.5 rounded-lg transition-colors ${
            isPlayerBusy
              ? "opacity-40 cursor-not-allowed"
              : "text-fg-2 hover:text-fg hover:bg-raised cursor-pointer"
          }`}
        >
          <SkipBack size={17} strokeWidth={1.5} />
        </button>

        <button
          onClick={togglePlayPause}
          disabled={isPlayerBusy}
          aria-label={
            pendingAction === "skip" || pendingAction === "previous" || pendingAction === "seek" || pendingAction === "play" || pendingAction === "autoplay"
              ? "Cargando pista"
              : isPlaying
              ? "Pausar"
              : "Reproducir"
          }
          aria-busy={pendingAction === "skip" || pendingAction === "previous" || pendingAction === "seek" || pendingAction === "play" || pendingAction === "autoplay"}
          className={`size-11 rounded-full bg-accent text-accent-ink flex items-center justify-center transition-colors ${
            isPlayerBusy
              ? "opacity-60 cursor-not-allowed"
              : "hover:bg-accent-hover active:scale-[0.98] cursor-pointer"
          }`}
        >
          {pendingAction === "toggle" || pendingAction === "skip" || pendingAction === "previous" || pendingAction === "seek" || pendingAction === "play" || pendingAction === "autoplay" ? (
            <Loader2 size={18} strokeWidth={1.5} className="animate-spin" />
          ) : isPlaying ? (
            <Pause size={18} strokeWidth={1.5} className="fill-current" />
          ) : (
            <Play size={18} strokeWidth={1.5} className="fill-current ml-0.5" />
          )}
        </button>

        <button
          onClick={skipNext}
          disabled={isPlayerBusy || !canSkipNext}
          aria-label={vote ?? "Siguiente pista"}
          title={canSkipNext ? vote ?? "Siguiente pista (Skip)" : "No hay canciones en la cola"}
          className={`p-1.5 rounded-lg transition-colors ${
            isPlayerBusy || !canSkipNext
              ? "opacity-40 cursor-not-allowed"
              : "text-fg-2 hover:text-fg hover:bg-raised cursor-pointer"
          }`}
        >
          {vote ? <span className="flex flex-col items-center gap-0.5 text-xs font-semibold leading-tight text-accent">
            <span>Votar</span>
            <span aria-live="polite" className="leading-none tabular-nums">{social?.votes}/{social?.required}</span>
          </span> : <SkipForward size={18} strokeWidth={1.5} />}
        </button>

        <button
          onClick={toggleRepeat}
          disabled={isPlayerBusy}
          title={
            repeatMode === "off"
              ? "Bucle desactivado"
              : repeatMode === "track"
              ? "Repetir tema actual"
              : "Repetir cola"
          }
          className={`p-1.5 rounded-lg transition-colors ${
            isPlayerBusy
              ? "opacity-40 cursor-not-allowed"
              : "cursor-pointer"
          } ${
            repeatMode !== "off"
              ? "text-accent bg-accent-soft"
              : "text-fg-2 hover:text-fg hover:bg-raised"
          }`}
        >
          {repeatMode === "track" ? <Repeat1 size={14} strokeWidth={1.5} /> : <Repeat size={14} strokeWidth={1.5} />}
        </button>
      </div>

      {/* Time Scrubber (Decoupled to ScrubberTimeline) */}
      <ScrubberTimeline onSeek={seekTo} />
    </div>
  );
}
