"use client";

import { useMemo, useState } from "react";
import { usePlaylistActions } from "../../hooks/use-playlist-actions";
import { LibraryMore } from "../music-view/library-more";
import { useCompleteLibrary } from "@/hooks/use-library-pages";
import type { usePlaylists } from "@/hooks/use-playlists";
import type { UserPlaylist } from "@/types/domain";
import { PlaylistsToolbar } from "./playlists-toolbar";
import { PlaylistCard, PlaylistCardSkeleton } from "./playlist-card";
import { PlaylistDetailModal } from "./playlist-detail-modal";
import { PlaylistFavModal } from "./playlist-fav-modal";
import { PlaylistDeleteModal } from "./playlist-delete-modal";
import { PlaylistRenameModal } from "./playlist-rename-modal";
import { PLAYLIST_GRID } from "@/components/ui/grids";
import { ListMusic } from "lucide-react";

export interface PlaylistsViewProps {
  playlistsState: ReturnType<typeof usePlaylists>;
}

export function PlaylistsView({ playlistsState }: PlaylistsViewProps) {
  const {
    isPlayerBusy, playingId, queueingId, playNextId, importingFavId, playlistToDelete,
    favConfirmPlaylist, setPlaylistToDelete, setFavConfirmPlaylist, isPlaylistFav,
    handlePlayPlaylist, handlePlayNextPlaylist, handleQueuePlaylist, handleFavConfirm,
  } = usePlaylistActions();
  const {
    playlists, page,
    isLoading,
    importUrl,
    setImportUrl,
    importName,
    setImportName,
    isImporting,
    handleImport,
    handleDelete,
    handleRename,
    selected,
    live,
    openPlaylist,
    closeModal,
  } = playlistsState;


  const [search, setSearch] = useState("");
  const [playlistToRename, setPlaylistToRename] = useState<UserPlaylist | null>(null);

  useCompleteLibrary(!!search.trim(), page);
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return playlists;
    return playlists.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.source.toLowerCase().includes(q) ||
        p.tracks.some((t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q))
    );
  }, [playlists, search]);

  return (
    <div className="space-y-4">
      <PlaylistsToolbar
        search={search}
        onSearchChange={setSearch}
        importUrl={importUrl}
        onImportUrlChange={setImportUrl}
        importName={importName}
        onImportNameChange={setImportName}
        isImporting={isImporting}
        onImport={handleImport}
      />

      {isLoading ? (
        <div className={PLAYLIST_GRID} aria-busy="true" aria-label="Cargando playlists">
          {Array.from({ length: 10 }).map((_, i) => (
            <PlaylistCardSkeleton key={i} />
          ))}
        </div>
      ) : page.error && !playlists.length ? null : filtered.length === 0 ? (
        <div className="glass-panel flex flex-col items-center gap-2 p-8 text-center">
          <ListMusic size={16} strokeWidth={1.5} className="text-fg-3" />
          <p className="text-sm font-medium text-fg">
            {search ? "No se encontraron playlists" : "No tienes playlists guardadas"}
          </p>
          <p className="max-w-sm text-xs text-fg-2">
            {search
              ? "Prueba con otro término de búsqueda."
              : "Importa una playlist de Spotify o YouTube con la barra superior para acceder a ella rápidamente."}
          </p>
        </div>
      ) : (
        <div className={PLAYLIST_GRID}>
          {filtered.map((pl) => (
            <PlaylistCard
              key={pl.id}
              playlist={pl}
              isFav={isPlaylistFav(pl)}
              isPlaying={playingId === pl.id}
              isQueueing={queueingId === pl.id}
              isAnyPlayBusy={playingId !== null}
              isPlayerBusy={isPlayerBusy}
              isFavProcessing={importingFavId === pl.id}
              favGlobalBusy={!!importingFavId}
              onOpen={() => openPlaylist(pl)}
              onPlay={() => handlePlayPlaylist(pl)}
              onQueue={() => handleQueuePlaylist(pl)}
              onToggleFav={() => setFavConfirmPlaylist(pl)}
              onRename={() => setPlaylistToRename(pl)}
              onDelete={() => setPlaylistToDelete(pl)}
            />
          ))}
        </div>
      )}

      {!isLoading && <LibraryMore page={page} count={playlists.length} label="playlists" paused={!!selected || !!search.trim()} />}
      <PlaylistDetailModal
        playlist={selected}
        live={live}
        onClose={closeModal}
        isFav={!!selected && isPlaylistFav(selected)}
        favGlobalBusy={!!importingFavId}
        favProcessingId={importingFavId}
        queueingId={queueingId}
        playNextId={playNextId}
        playingId={playingId}
        onToggleFav={setFavConfirmPlaylist}
        onQueuePlaylist={handleQueuePlaylist}
        onPlayNextPlaylist={handlePlayNextPlaylist}
        onPlayPlaylist={handlePlayPlaylist}
      />

      <PlaylistFavModal
        playlist={favConfirmPlaylist}
        isFav={!!favConfirmPlaylist && isPlaylistFav(favConfirmPlaylist)}
        isProcessing={!!importingFavId}
        onClose={() => setFavConfirmPlaylist(null)}
        onConfirm={handleFavConfirm}
      />

      <PlaylistDeleteModal
        playlist={playlistToDelete}
        onClose={() => setPlaylistToDelete(null)}
        onConfirm={handleDelete}
      />
      {playlistToRename && (
        <PlaylistRenameModal
          playlist={playlistToRename}
          onClose={() => setPlaylistToRename(null)}
          onSave={handleRename}
        />
      )}
    </div>
  );
}
