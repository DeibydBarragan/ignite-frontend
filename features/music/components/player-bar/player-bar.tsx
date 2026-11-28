"use client";

import { useState } from "react";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { useQueueStore } from "@/features/music/stores/queue-store";
import { usePlaybackControls } from "@/hooks/use-playback-controls";
import { useFavorites } from "@/context/favorites-context";
import dynamic from "next/dynamic";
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

  // Tinte del vidrio: la portada desenfocada, solo si es una URL http(s).
  const cover = currentSong.albumArt || currentSong.coverUrl || "";
  const tintUrl = /^https?:\/\//.test(cover) ? cover : null;

  const isFav = isFavorite(currentSong.id) || isFavorite(currentSong.url);
  const isTrackTransitioning = pendingAction === "skip" || pendingAction === "previous" || pendingAction === "play" || pendingAction === "autoplay";

  return (
    <>
      {isPlayerCollapsed ? (
        <PlayerCollapsedBar />
      ) : (
        <div className="dock-wrap">
          <div className="glass-panel player-glass-dock isolate p-3 sm:py-2.5 sm:px-4">
            {tintUrl && (
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
                <span className="dock-tint" style={{ backgroundImage: `url(${JSON.stringify(tintUrl)})` }} />
              </span>
            )}
            <div className="flex flex-col md:flex-row items-center justify-between gap-3 md:gap-6">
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
              <div className="flex items-center justify-end gap-2 w-full md:w-auto shrink-0 flex-wrap">
                {/* FX / Filtros de audio */}
                <PlayerFxButton />

                {/* Autoplay */}
                <button
                  onClick={toggleAutoplay}
                  disabled={isPlayerBusy && !isTrackTransitioning}
                  title={autoplay ? "Autoplay activado" : "Autoplay desactivado"}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-40 ${
                    autoplay
                      ? "text-accent bg-accent-soft"
                      : "text-fg-2 hover:text-fg hover:bg-raised"
                  }`}
                >
                  <ListPlus size={15} strokeWidth={1.5} />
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
                  className="px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 text-fg-2 hover:text-fg hover:bg-raised transition-colors cursor-pointer"
                >
                  <ListMusic size={15} strokeWidth={1.5} />
                  <span>Cola</span>
                  <span className="font-mono tabular-nums text-fg-3">{queueLength}</span>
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
