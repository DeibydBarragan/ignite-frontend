"use client";

import { reserveDockSpace } from "./dock-clearance";
import { useRef } from "react";
import { useSocial } from "../../stores/social-store";
import { voteLabel } from "@/lib/social";
import { useSongMenu } from "../song-menu";

import { usePlayerStore } from "@/features/music/stores/player-store";
import { useQueueStore } from "@/features/music/stores/queue-store";
import { usePlaybackControls } from "@/hooks/use-playback-controls";
import { CoverImage } from "@/components/ui/cover-image";
import { Play, Pause, SkipBack, SkipForward, Loader2, ChevronUp } from "lucide-react";

export function PlayerCollapsedBar() {
  const start = useRef<{x:number; y:number; id:number} | null>(null);
  const social = useSocial();
  const vote = voteLabel(social);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isPlayerBusy = usePlayerStore((s) => s.isPlayerBusy);
  const pendingAction = usePlayerStore((s) => s.pendingAction);
  const autoplay = usePlayerStore((s) => s.autoplay);
  const hasQueuedSongs = useQueueStore((s) => s.queue.length > 0);
  const canSkipNext = hasQueuedSongs || autoplay;
  const setIsPlayerCollapsed = usePlayerStore((s) => s.setIsPlayerCollapsed);
  const { togglePlayPause, skipNext, skipPrevious } = usePlaybackControls();

  const { context, menu } = useSongMenu(currentSong ? { song: currentSong, blocked: isPlayerBusy } : null);
  if (!currentSong) return null;
  return (
    <div ref={reserveDockSpace} role="region" aria-label="Reproductor compacto" onContextMenu={context} className="mini-player max-w-[calc(100vw-2rem)] fixed bottom-4 right-4 sm:bottom-5 sm:right-6 z-(--z-bar) flex items-center gap-2 group select-none">
      {/* Mini dock de controles: aparece al pasar el cursor por encima (hover). Sin glass-panel: su radio de 1rem anularía rounded-full. */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-full player-glass-dock opacity-0 pointer-events-none translate-x-3 group-hover:opacity-100 group-hover:pointer-events-auto group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:pointer-events-auto transition-[opacity,transform] duration-200 ease-out">
        {menu}
        {/* Canción anterior */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            skipPrevious();
          }}
          disabled={isPlayerBusy}
          title="Canción anterior / reiniciar"
          className="h-8 w-8 rounded-full flex items-center justify-center text-fg-2 hover:text-fg hover:bg-raised transition-colors active:scale-[0.98] disabled:opacity-40 cursor-pointer"
          aria-label="Canción anterior"
        >
          {pendingAction === "previous" ? (
            <Loader2 size={13} strokeWidth={1.5} className="animate-spin text-accent" />
          ) : (
            <SkipBack size={13} strokeWidth={1.5} />
          )}
        </button>

        {/* Pausar / Reanudar */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            togglePlayPause();
          }}
          disabled={isPlayerBusy}
          title={isPlaying ? "Pausar reproducción" : "Reanudar reproducción"}
          className="h-8 w-8 rounded-full bg-accent text-accent-ink hover:bg-accent-hover flex items-center justify-center transition-colors active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          aria-label={isPlaying ? "Pausar" : "Reanudar"}
        >
          {pendingAction === "toggle" || pendingAction === "seek" || pendingAction === "play" || pendingAction === "autoplay" ? (
            <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
          ) : isPlaying ? (
            <Pause size={14} strokeWidth={1.5} className="fill-current" />
          ) : (
            <Play size={14} strokeWidth={1.5} className="fill-current ml-0.5" />
          )}
        </button>

        {/* Siguiente canción */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            skipNext();
          }}
          disabled={isPlayerBusy || !canSkipNext}
          title={canSkipNext ? vote ?? "Siguiente canción (Skip)" : "No hay canciones en la cola"}
          className="h-8 w-8 rounded-full flex items-center justify-center text-fg-2 hover:text-fg hover:bg-raised transition-colors active:scale-[0.98] disabled:opacity-40 cursor-pointer"
          aria-label={vote ?? "Siguiente canción"}
        >
          {pendingAction === "skip" ? (
            <Loader2 size={13} strokeWidth={1.5} className="animate-spin text-accent" />
          ) : (
            vote ? <span className="text-xs font-semibold tabular-nums text-accent">{social?.votes}/{social?.required}</span>
              : <SkipForward size={13} strokeWidth={1.5} />
          )}
        </button>
      </div>

      {/* Botón flotante (clic para abrir/expandir). Al sonar, el borde es de acento. */}
      <button
        type="button"
        onPointerDown={e => {
          start.current = e.pointerType === "touch" && e.isPrimary ? {x:e.clientX,y:e.clientY,id:e.pointerId} : null;
        }}
        onPointerCancel={() => { start.current = null; }}
        onPointerUp={e => {
          const point = start.current;
          start.current = null;
          if (point?.id === e.pointerId && point.y - e.clientY > Math.max(40, Math.abs(e.clientX - point.x))) {
            setIsPlayerCollapsed(false);
          }
        }}
        onClick={() => setIsPlayerCollapsed(false)}
        title={`Abrir reproductor — ${currentSong.title} — ${currentSong.artist}`}
        aria-label={`Abrir reproductor: ${currentSong.title} por ${currentSong.artist}`}
        className={`relative min-w-0 touch-pan-x flex items-center gap-2.5 p-1.5 pr-3.5 rounded-full player-glass-dock cursor-pointer active:scale-[0.98] transition-colors ${
          isPlaying ? "outline outline-1 outline-accent/40" : ""
        }`}
      >
        <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden shrink-0 ring-1 ring-line">
          <CoverImage
            src={currentSong.albumArt}
            alt={currentSong.title}
            sizes="40px"
            className="w-full h-full rounded-full"
            imgClassName={isPlaying ? "animate-[spin_10s_linear_infinite]" : ""}
          />
          {/* Agujero central de vinilo */}
          <div className="absolute inset-0 m-auto w-2.5 h-2.5 rounded-full bg-page border border-line z-20 pointer-events-none" />
        </div>

        {/* Contenido: título y estado con ecualizador */}
        <div className="flex flex-col items-start min-w-0 pr-1 text-left">
          <span className="text-xs font-medium text-fg truncate w-full max-w-[90px] sm:max-w-[130px] leading-tight mb-0.5">
            {currentSong.title}
          </span>

          <div className="flex items-center gap-1.5">
            {isPlaying && <span className="led shrink-0" aria-hidden="true" />}

            {/* Barras animadas de ecualizador según si suena algo o no */}
            <div
              className="flex items-end gap-[2px] h-3.5 w-3.5 justify-center shrink-0"
              title={isPlaying ? "Sonando ahora" : "En pausa"}
            >
              {isPlaying ? (
                <>
                  <span className="w-[2.5px] bg-accent rounded-full ignite-eq-1" />
                  <span className="w-[2.5px] bg-accent rounded-full ignite-eq-2" />
                  <span className="w-[2.5px] bg-accent rounded-full ignite-eq-3" />
                  <span className="w-[2.5px] bg-accent rounded-full ignite-eq-4" />
                </>
              ) : (
                <>
                  <span className="w-[2.5px] h-1 bg-fg-3 rounded-full" />
                  <span className="w-[2.5px] h-2 bg-fg-3 rounded-full" />
                  <span className="w-[2.5px] h-1.5 bg-fg-3 rounded-full" />
                  <span className="w-[2.5px] h-1 bg-fg-3 rounded-full" />
                </>
              )}
            </div>

            <span className="text-xs text-fg-3 font-mono leading-none">
              {isPlaying ? "Sonando" : "En pausa"}
            </span>

            <ChevronUp size={14} strokeWidth={1.5} className="text-fg-3 ml-0.5" />
          </div>
        </div>
      </button>
    </div>
  );
}
