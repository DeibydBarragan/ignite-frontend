import type { usePlaylists } from "@/hooks/use-playlists";
import { useSaved } from "@/context/saved-library-context";
import { GlassModal } from "@/components/ui/glass-modal";
import { SongCard } from "../song-card";
import { usePlaylistActions } from "../../hooks/use-playlist-actions";
import { PlaylistDetailModal } from "../playlists/playlist-detail-modal";
import { PlaylistFavModal } from "../playlists/playlist-fav-modal";

export function LibraryPlaylists({ playlists }: {playlists: ReturnType<typeof usePlaylists>}) {
  const { selected, closeModal, live } = playlists;
  const { bookmarks } = useSaved();
  const actions = usePlaylistActions();
  if (!selected) return null;
  if (selected.url.startsWith("ignite:")) {
    const current = bookmarks.find(b => b.kind === "playlist" && b.value.url === selected.url);
    const tracks = current?.kind === "playlist" ? current.value.tracks : selected.tracks;
    return (
      <GlassModal isOpen onClose={closeModal} title={selected.name} subtitle={tracks.length + " canciones"} maxWidth="3xl">
        {tracks.map((song, i) => <SongCard key={song.url} song={song} row={i + 1} />)}
      </GlassModal>
    );
  }
  const favorite = actions.isPlaylistFav(selected);
  return <>
    <PlaylistDetailModal playlist={selected} live={live} onClose={closeModal} isFav={favorite}
      favGlobalBusy={!!actions.importingFavId} favProcessingId={actions.importingFavId}
      queueingId={actions.queueingId} playNextId={actions.playNextId} playingId={actions.playingId}
      onToggleFav={actions.setFavConfirmPlaylist} onQueuePlaylist={actions.handleQueuePlaylist}
      onPlayNextPlaylist={actions.handlePlayNextPlaylist} onPlayPlaylist={actions.handlePlayPlaylist} />
    <PlaylistFavModal playlist={actions.favConfirmPlaylist} isFav={favorite} isProcessing={!!actions.importingFavId}
      onClose={() => actions.setFavConfirmPlaylist(null)} onConfirm={actions.handleFavConfirm} />
  </>;
}
