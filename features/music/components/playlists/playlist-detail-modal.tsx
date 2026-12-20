"use client";
import { useState } from "react";
import { AddToPlaylist } from "./add-to-playlist";
import { PlaylistRadio } from "../music-view/radio-controls";
import { Button } from "@/components/ui/button";
import { matchesLibrary } from "@/lib/saved-library";
import { useGuildStore } from "@/features/guild/guild-store";
import type { UserPlaylist } from "@/types/domain";
import type { PlaylistLiveState } from "@/types/music";
import { usePlayerStore } from "@/features/music/stores/player-store";
import { useQueueStore } from "@/features/music/stores/queue-store";
import { useFavorites } from "@/context/favorites-context";
import { useQueueActions } from "@/hooks/use-queue-actions";
import { formatDuration, timeAgo, totalDuration } from "@/lib/formatters";
import { GlassModal } from "@/components/ui/glass-modal";
import { TrackSkeletonRows } from "../music-view/track-skeleton-rows";
import { PlaylistTrackRow } from "./playlist-track-row";
import {
  ListMusic,
  Loader2,
  ExternalLink,
  Star,
  Play,
  ListPlus,
  Plus,
  AlertCircle,
} from "lucide-react";
export interface PlaylistDetailModalProps {
  playlist: UserPlaylist | null;
  live: PlaylistLiveState | null;
  isFav: boolean;
  favGlobalBusy: boolean;
  favProcessingId: string | null;
  queueingId: string | null;
  playNextId?: string | null;
  playingId: string | null;
  onClose: () => void;
  onToggleFav: (playlist: UserPlaylist) => void;
  onQueuePlaylist: (playlist: UserPlaylist) => void;
  onPlayNextPlaylist?: (playlist: UserPlaylist) => void;
  onPlayPlaylist: (playlist: UserPlaylist) => void;
}
export function PlaylistDetailModal({
  playlist: selected,
  live,
  isFav,
  favGlobalBusy,
  favProcessingId,
  queueingId,
  playNextId,
  playingId,
  onClose,
  onToggleFav,
  onQueuePlaylist,
  onPlayNextPlaylist,
  onPlayPlaylist,
}: PlaylistDetailModalProps) {
  const isPlayerBusy = usePlayerStore((s) => s.isPlayerBusy);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const pendingSongActions = useQueueStore((s) => s.pendingSongActions);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { playSong, playNext, addToQueue } = useQueueActions();
  // Si se presiona Play, se bloquean todas las canciones mientras carga.
  // Si se presiona Añadir a la cola o Siguiente, solo se bloquea la actual.
  const offline = !useGuildStore(s => s.isBotOnline);
  const isAnyPlayBusy = offline ||
    isPlayerBusy ||
    playingId !== null ||
    Object.values(pendingSongActions).some((a) => a === "play");
  const [adding, add] = useState(false);
  const [filter, search] = useState({ id: "", value: "" });
  const query = selected?.id === filter.id ? filter.value : "";
  const modalTracks =
    live?.status === "ok" && selected && live.playlistId === selected.id
      ? live.tracks
      : selected?.tracks || [];
  const visible = modalTracks.map((track, index) => ({track, index})).filter(({track}) =>
    !query || matchesLibrary(query, track.title, track.artist));
  const isSyncing = !!selected && (!live || live.playlistId !== selected.id || live.status === "loading");
  const syncFailed = !!selected && !!live && live.playlistId === selected.id && live.status === "error";
  return (
    <GlassModal
      isOpen={!!selected}
      onClose={onClose}
      maxWidth="3xl"
      icon={<ListMusic size={16} strokeWidth={1.5} />}
      title={selected?.name || "Playlist"}
      subtitle={
        selected
          ? isSyncing
            ? "Sincronizando con el estado actual de la playlist…"
            : `${modalTracks.length} temas — ~${formatDuration(totalDuration(modalTracks))} — ${selected.source} · ${timeAgo(selected.synced_at)}`
          : undefined
      }
      footer={
        selected && !isSyncing && modalTracks.length > 0 ? (
          <div className="flex w-full flex-col-reverse items-stretch justify-between gap-2.5 sm:flex-row sm:items-center">
            {/* Botones secundarios (favs, link externo) */}
            <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
              <a
                href={selected.url}
                target="_blank"
                rel="noopener noreferrer"
                title={`Abrir playlist en ${selected.source}`}
                className="glass-btn flex h-8 shrink-0 items-center justify-center gap-1.5 px-2.5 text-xs font-medium text-fg-2 hover:text-fg"
              >
                <ExternalLink size={14} strokeWidth={1.5} />
                <span className="hidden md:inline">Abrir en {selected.source}</span>
              </a>
              {/* Botón Favoritos con estado coloreado */}
              <button
                type="button"
                onClick={() => selected && onToggleFav(selected)}
                disabled={favGlobalBusy}
                title={isFav ? "Quitar playlist de favoritos" : "Guardar playlist en favoritos"}
                className={`flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap px-3 text-xs font-medium transition-colors disabled:opacity-50 sm:flex-none ${
                  isFav
                    ? "rounded-lg border border-accent/30 bg-accent-soft text-accent"
                    : "glass-btn text-fg-2 hover:text-accent"
                }`}
              >
                {favProcessingId === selected.id ? (
                  <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
                ) : (
                  <Star size={14} strokeWidth={1.5} className={isFav ? "fill-current" : ""} />
                )}
                <span>{isFav ? "En favoritos" : "Favoritos"}</span>
              </button>
            </div>
            {/* Botones de acción: Añadir cola (principal), Siguiente, Reproducir todo */}
            <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:flex-row sm:items-center">
              {/* Botón 1: Añadir a la cola (ancho completo en móvil como acción primaria) */}
              <button
                type="button"
                onClick={() => onQueuePlaylist(selected)}
                disabled={isAnyPlayBusy || queueingId === selected.id}
                className="flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-accent px-3 text-xs font-medium text-accent-ink transition-colors hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50 sm:h-8 sm:w-auto"
              >
                {queueingId === selected.id ? (
                  <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
                ) : (
                  <Plus size={14} strokeWidth={1.5} />
                )}
                <span>Añadir a la cola</span>
              </button>
              {/* Sub-fila de reproducción en móvil (Siguiente / Reproducir todo) */}
              <div className="flex w-full items-center gap-2 sm:w-auto">
                {/* Botón 2: Siguiente */}
                {onPlayNextPlaylist && (
                  <button
                    type="button"
                    onClick={() => onPlayNextPlaylist(selected)}
                    disabled={isAnyPlayBusy || playNextId === selected.id}
                    className="glass-btn flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap px-3 text-xs font-medium text-fg active:scale-[0.98] disabled:opacity-50 sm:h-8 sm:flex-none"
                  >
                    {playNextId === selected.id ? (
                      <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
                    ) : (
                      <ListPlus size={14} strokeWidth={1.5} />
                    )}
                    <span>Siguiente</span>
                  </button>
                )}
                {/* Botón 3: Reproducir todo */}
                <button
                  type="button"
                  onClick={() => {
                    onPlayPlaylist(selected);
                    onClose();
                  }}
                  disabled={isAnyPlayBusy || playingId === selected.id}
                  className="glass-btn flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap px-3 text-xs font-medium text-fg active:scale-[0.98] disabled:opacity-50 sm:h-8 sm:flex-none"
                >
                  {playingId === selected.id ? (
                    <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
                  ) : (
                    <Play size={14} strokeWidth={1.5} className="fill-current" />
                  )}
                  <span>Reproducir<span className="hidden min-[380px]:inline"> todo</span></span>
                </button>
              </div>
            </div>
          </div>
        ) : undefined
      }
    >
      {selected && (
        <div className="space-y-1">
          {isSyncing ? (
            <div className="space-y-3 py-2">
              <TrackSkeletonRows />
            </div>
          ) : (
            <>
              {live?.truncated && <p className="text-xs text-warning">El proveedor solo devolvió parte de la lista.</p>}
              {modalTracks.length > 0 && <div className="mb-3 flex flex-wrap gap-2">
                <PlaylistRadio name={selected.name} tracks={modalTracks} close={onClose} />
                <input type="search" aria-label="Buscar dentro de la playlist" placeholder="Buscar en la playlist" value={query}
                  onChange={e => search({id: selected.id, value:e.target.value})} className="glass-input min-w-0 flex-1 px-3 text-xs" />
                <Button isDisabled={!visible.length} onPress={() => add(true)}>{query ? "Copiar resultados" : "Copiar a playlist"}</Button>
                {adding && <AddToPlaylist songs={visible.map(t => t.track)} close={() => add(false)} />}
              </div>}
              {!!query && !visible.length && <p className="py-4 text-center text-fg-2">Sin coincidencias</p>}
              {syncFailed && (
                <div className="mb-1 flex items-center gap-2 rounded-lg border border-warning/25 bg-warning/10 px-3 py-2 text-xs text-warning">
                  <AlertCircle size={14} strokeWidth={1.5} />
                  <span>
                    No se pudo actualizar{selected.synced_at ? ` (última versión: ${timeAgo(selected.synced_at)})` : ""}. Mostrando última versión conocida.
                  </span>
                </div>
              )}
              {modalTracks.length === 0 ? (
                <p className="py-6 text-center text-xs text-fg-3">
                  No se encontraron temas. Revisa que la playlist sea pública.
                </p>
              ) : (
                visible.map(({track, index: idx}) => (
                  <PlaylistTrackRow
                    key={track.id + "-" + idx}
                    track={track}
                    index={idx}
                    isFavorite={isFavorite(track.id) || isFavorite(track.url)}
                    isCurrent={currentSong?.id === track.id || currentSong?.url === track.url}
                    isPlaying={isPlaying}
                    isAnyPlayBusy={isAnyPlayBusy}
                    pendingAction={pendingSongActions[track.id] ?? null}
                    onToggleFavorite={toggleFavorite}
                    onPlay={playSong}
                    onPlayNext={playNext}
                    onAddToQueue={addToQueue}
                  />
                ))
              )}
            </>
          )}
        </div>
      )}
    </GlassModal>
  );
}
