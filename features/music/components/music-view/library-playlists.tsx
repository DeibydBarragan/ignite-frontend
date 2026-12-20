import type { usePlaylists } from "@/hooks/use-playlists";
import { PersonalDetail } from "../playlists/personal-detail";
import { usePlaylistActions } from "../../hooks/use-playlist-actions";
import { PlaylistDetailModal } from "../playlists/playlist-detail-modal";
import { PlaylistFavModal } from "../playlists/playlist-fav-modal";

export function LibraryPlaylists({ playlists }: {playlists: ReturnType<typeof usePlaylists>}) {
  const { selected, closeModal, live } = playlists;
  const actions = usePlaylistActions();
  if (!selected) return null;
  if (selected.url.startsWith("ignite:")) {
    return <PersonalDetail url={selected.url} close={closeModal} />;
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
