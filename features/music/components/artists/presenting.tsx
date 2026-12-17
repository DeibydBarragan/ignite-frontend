"use client";

import type { usePlaylists } from "@/hooks/use-playlists";
import type { PlaylistSearchResult, UserPlaylist } from "@/types/domain";
import { usePlaylistActions } from "../../hooks/use-playlist-actions";
import { PlaylistCard } from "../playlists/playlist-card";
import { PlaylistDetailModal } from "../playlists/playlist-detail-modal";
import { PlaylistFavModal } from "../playlists/playlist-fav-modal";

interface Props {
  item: PlaylistSearchResult;
  playlists: ReturnType<typeof usePlaylists>;
}

export function Presenting({ item, playlists }: Props) {
  const actions = usePlaylistActions(playlists.handleDelete);
  const playlist: UserPlaylist = {
    id: item.id, name: item.title, url: item.url, cover: item.thumbnail,
    source: "youtube", tracks: [], trackCount: item.trackCount, uploader: item.uploader, synced_at: null,
  };
  const favorite = actions.isPlaylistFav(playlist);
  const confirm = () => actions.setFavConfirmPlaylist(playlist);
  const processing = !!actions.importingFavId;

  return (
    <section className="space-y-3" aria-label="Presenting">
      <h3 className="text-lg font-semibold text-fg">Presenting</h3>
      <PlaylistCard
        playlist={playlist} isFav={favorite} isPlaying={actions.playingId === item.id}
        isQueueing={actions.queueingId === item.id} isAnyPlayBusy={actions.playingId !== null}
        isPlayerBusy={actions.isPlayerBusy} isFavProcessing={processing} favGlobalBusy={processing}
        onOpen={() => playlists.openPlaylist(playlist)}
        onPlay={() => actions.handlePlayPlaylist(playlist)}
        onQueue={() => actions.handleQueuePlaylist(playlist)}
        onToggleFav={confirm}
      />
      {playlists.selected?.id === item.id && (
        <PlaylistDetailModal
          playlist={playlists.selected} live={playlists.live} isFav={favorite}
          favGlobalBusy={processing} favProcessingId={actions.importingFavId}
          queueingId={actions.queueingId} playNextId={actions.playNextId} playingId={actions.playingId}
          onClose={playlists.closeModal} onToggleFav={confirm}
          onQueuePlaylist={actions.handleQueuePlaylist} onPlayNextPlaylist={actions.handlePlayNextPlaylist}
          onPlayPlaylist={actions.handlePlayPlaylist}
        />
      )}
      <PlaylistFavModal playlist={actions.favConfirmPlaylist} isFav={favorite}
        isProcessing={processing} onClose={() => actions.setFavConfirmPlaylist(null)}
        onConfirm={actions.handleFavConfirm} />
    </section>
  );
}
