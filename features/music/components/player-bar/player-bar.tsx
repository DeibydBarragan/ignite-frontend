"use client";

import { useState } from "react";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { useQueueStore } from "@/features/music/stores/queue-store";
import { usePlaybackControls } from "@/hooks/use-playback-controls";
import { useFavorites } from "@/context/favorites-context";
import dynamic from "next/dynamic";
import { reserveDockSpace } from "./dock-clearance";
import { CoverTint } from "./cover-tint";
import { PlayerCollapsedBar } from "./player-collapsed-bar";
import { PlayerTrackInfo } from "./player-track-info";
import { PlayerTransport } from "./player-transport";
import { PlayerFxButton } from "./player-fx-button";
import { ListPlus, Loader2, Square, ListMusic, Minimize2 } from "lucide-react";

const QueueDrawer = dynamic(
  () => import("../queue-drawer/queue-drawer").then((m) => m.QueueDrawer),
  { ssr: false }
);

export function PlayerBar() {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const autoplay = usePlayerStore((s) => s.autoplay);
  const isPlayerBusy = usePlayerStore((s) => s.isPlayerBusy);
  const pendingAction = usePlayerStore((s) => s.pendingAction);
  const isPlayerCollapsed = usePlayerStore((s) => s.isPlayerCollapsed);
  const setIsPlayerCollapsed = usePlayerStore((s) => s.setIsPlayerCollapsed);
  const queueLength = useQueueStore((s) => s.queue.length);
  const { toggleAutoplay, stopPlayback } = usePlaybackControls();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [isQueueOpen, setIsQueueOpen] = useState(false);

  if (!currentSong) return null;

  const cover = currentSong.albumArt || currentSong.coverUrl || "";

  const isFav = isFavorite(currentSong.id) || isFavorite(currentSong.url);
  const isTrackTransitioning = pendingAction === "skip" || pendingAction === "previous" || pendingAction === "play" || pendingAction === "autoplay";

  return (
    <>
      {isPlayerCollapsed ? (
        <PlayerCollapsedBar />
      ) : (
        <div ref={reserveDockSpace} className="dock-wrap" role="region" aria-label="Reproductor">
          <div className="glass-panel player-glass-dock isolate p-3 sm:py-2.5 sm:px-4">
            <CoverTint src={cover} />
            <div className="player-groups grid grid-cols-1 items-center gap-x-4 gap-y-2 md:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,1.3fr)_auto]">
              {/* Left: Song Info */}
              <PlayerTrackInfo
                song={currentSong}
                isFav={isFav}
                onToggleFavorite={toggleFavorite}
                onCollapse={() => setIsPlayerCollapsed(true)}
              />

              {/* Center: Controls + Time Scrubber */}
              <PlayerTransport />

              {/* Right: FX, Autoplay, Stop, Queue */}
              <div className="player-tools flex items-center gap-1 sm:gap-2 border-t border-line pt-1.5 md:border-0 md:pt-0">
                {/* FX / Filtros de audio */}
                <PlayerFxButton />

                {/* Autoplay */}
                <button
                  onClick={toggleAutoplay}
                  disabled={isPlayerBusy && !isTrackTransitioning}
                  aria-pressed={autoplay}
                  title={autoplay ? "Autoplay activado" : "Autoplay desactivado"}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-40 ${
                    autoplay
                      ? "text-accent bg-accent-soft"
                      : "text-fg-2 hover:text-fg hover:bg-raised"
                  }`}
                >
                  <ListPlus size={17} strokeWidth={1.5} />
                </button>

                {/* Stop */}
                <button
                  onClick={stopPlayback}
                  disabled={isPlayerBusy && !isTrackTransitioning}
                  title="Detener y salir del canal de voz"
                  className="p-1.5 rounded-lg text-fg-2 hover:text-danger hover:bg-raised transition-colors cursor-pointer disabled:opacity-40"
                >
                  {pendingAction === "stop" ? (
                    <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
                  ) : (
                    <Square size={14} strokeWidth={1.5} className="fill-current" />
                  )}
                </button>

                <button
                  onClick={() => setIsQueueOpen(true)}
                  aria-expanded={isQueueOpen} aria-haspopup="dialog"
                  className="ml-auto glass-btn px-3 py-1.5 text-xs font-semibold gap-2 text-fg transition-colors cursor-pointer"
                >
                  <ListMusic size={15} strokeWidth={1.5} />
                  <span>Cola</span>
                  <span className="tabular-nums text-accent">{queueLength}</span>
                </button>

                {/* Contraer a la esquina (Desktop) */}
                <button
                  type="button"
                  onClick={() => setIsPlayerCollapsed(true)}
                  title="Contraer reproductor a la esquina"
                  className="p-1.5 rounded-lg text-fg-3 hover:text-fg hover:bg-raised transition-colors cursor-pointer hidden md:flex items-center justify-center"
                  aria-label="Contraer reproductor a la esquina"
                >
                  <Minimize2 size={15} strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isQueueOpen && (
        <QueueDrawer isOpen={isQueueOpen} onClose={() => setIsQueueOpen(false)} />
      )}
    </>
  );
}
