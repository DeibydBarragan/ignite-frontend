"use client";

import type { usePlaylists } from "@/hooks/use-playlists";
import type { PlaylistSearchResult, UserPlaylist } from "@/types/domain";
import { usePlaylistActions } from "../../hooks/use-playlist-actions";
import { Play, Plus, Star } from "lucide-react";
import { useGuildStore } from "@/features/guild/guild-store";
import { Button } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import { SectionHeading } from "../music-view/section-heading";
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
  const offline = !useGuildStore(s => s.isBotOnline);
  const playing = actions.playingId === item.id;
  const queueing = actions.queueingId === item.id;
  const locked = offline || actions.playingId !== null || queueing;

  return (
    <section className="min-w-0 space-y-3" aria-label="Presenting">
      <SectionHeading title="Presenting" />
      <div className="flex items-center gap-1 rounded-xl bg-raised p-2 sm:gap-2">
        <div className="relative flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <CoverImage src={playlist.cover} alt="" sizes="56px" className="size-12 shrink-0 rounded-lg sm:size-14" />
          <div className="min-w-0">
            <h4 className="truncate text-sm font-semibold" title={playlist.name}>{playlist.name}</h4>
            <button type="button" aria-label="Ver temas" title={playlist.name} onClick={() => playlists.openPlaylist(playlist)}
              className="block w-full cursor-pointer truncate text-left text-xs text-fg-2 after:absolute after:inset-0 hover:text-accent">
              <span className="hidden sm:inline">{item.trackCount != null && `${item.trackCount} temas · `}</span>Ver temas
            </button>
          </div>
        </div>
        <Button size="icon" variant="solid" className="ui-target max-sm:min-w-11" disabled={locked}
          isLoading={queueing} aria-label={`Añadir ${playlist.name} a la cola`} title="Añadir a la cola"
          onPress={() => actions.handleQueuePlaylist(playlist)}>
          {!queueing && <Plus size={16} />}
        </Button>
        <Button size="icon" className="ui-target max-sm:min-w-11" disabled={locked || actions.isPlayerBusy || processing}
          isLoading={playing} aria-label={`Reproducir ${playlist.name}`} title="Reproducir"
          onPress={() => actions.handlePlayPlaylist(playlist)}>
          {!playing && <Play size={16} />}
        </Button>
        <Button size="icon" variant="ghost" className="ui-target max-sm:min-w-11" isLoading={processing}
          aria-label={favorite ? `Quitar playlist ${playlist.name} de favoritos` : `Guardar playlist ${playlist.name} en favoritos`}
          title={favorite ? "Quitar de favoritos" : "Guardar en favoritos"} onPress={confirm}>
          {!processing && <Star size={16} className={favorite ? "fill-current text-accent" : ""} />}
        </Button>
      </div>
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
