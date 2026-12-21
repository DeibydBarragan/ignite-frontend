"use client";

import { BookmarkButton } from "../bookmark-button";

import { TrackSkeletonRows } from "../music-view/track-skeleton-rows";
import { useRef, useState } from "react";
import { Play, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import { useToast } from "@/components/ui/toast";
import { useFavorites } from "@/context/favorites-context";
import { useQueueActions } from "@/hooks/use-queue-actions";
import { useUrlImport } from "@/hooks/use-url-import";
import { discoveryApi } from "@/lib/music-discovery";
import { usePagedSearch } from "../../hooks/use-paged-search";
import { usePlayerStore } from "../../stores/player-store";
import { useQueueStore } from "../../stores/queue-store";
import type { AlbumTrack, ArtistAction, Release } from "../../lib/artist-catalog";
import { PlaylistTrackRow } from "../playlists/playlist-track-row";
import { SearchFooter } from "../music-view/search-footer";
import { ArtistCredits } from "./artist-credits";

interface Props {
  release: Release;
  onArtist: ArtistAction;
  hidden: boolean;
}

function AlbumActions({ album, disabled }: { album: Release; disabled: boolean }) {
  const submit = useUrlImport();
  const { toast } = useToast();
  const lock = useRef(false);
  const [pending, setPending] = useState<"play" | "queue">();
  const run = async (mode: "play" | "queue") => {
    if (disabled || lock.current) return;
    lock.current = true;
    setPending(mode);
    try {
      // El bot obtiene todas las páginas y comprueba la capacidad bajo el bloqueo de la cola.
      const result = await submit(`https://music.youtube.com/browse/${album.albumId}`, { skip: mode === "play" });
      const omitted = result.omitted ?? 0;
      const note = omitted === 1 ? " Se omitió una pista no disponible."
        : omitted > 1 ? ` Se omitieron ${omitted} pistas no disponibles.` : "";
      toast(result.message + note, result.success ? "success" : "error");
    } finally {
      lock.current = false;
      setPending(undefined);
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Button className="ui-target" variant="solid" disabled={disabled || !!pending} isLoading={pending === "play"} onClick={() => run("play")}>
        <Play size={14} className="fill-current" /> Reproducir todo
      </Button>
      <Button className="ui-target" disabled={disabled || !!pending} isLoading={pending === "queue"} onClick={() => run("queue")}>
        <Plus size={16} /> Añadir a la cola
      </Button>
    </div>
  );
}

export function AlbumView({ release, onArtist, hidden }: Props) {
  const { results, album = release, progress } = usePagedSearch<AlbumTrack, Release>(
    release.albumId, true, discoveryApi.album, true,
  );
  const { isFavorite, toggleFavorite } = useFavorites();
  const { playSong, playNext, addToQueue } = useQueueActions();
  const busy = usePlayerStore(s => s.isPlayerBusy);
  const currentId = usePlayerStore(s => s.currentSong?.id);
  const playing = usePlayerStore(s => s.isPlaying);
  const actions = useQueueStore(s => s.pendingSongActions);
  const hasTracks = results.some(row => row.song);
  const multiple = results.some(row => row.disc > 1);

  return (
    <section className="space-y-5">
      <header className="flex flex-col items-start gap-3 sm:gap-5 sm:flex-row sm:items-end">
        <CoverImage src={album.cover} alt={album.title} className="size-32 shrink-0 rounded-xl sm:size-48" />
        <div className="min-w-0 space-y-3">
          <p className="text-sm text-fg-2">
            {[album.kind === "album" ? "Álbum" : "Sencillo o EP", album.year,
              !progress.hasMore && results.length ? `${results.length} ${results.length === 1 ? "pista" : "pistas"}` : undefined,
            ].filter(Boolean).join(" · ")}
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-fg [overflow-wrap:anywhere] sm:text-5xl">{album.title}</h2>
          <p className="text-sm font-medium text-fg-2"><ArtistCredits artists={album.artists} onArtist={onArtist} /></p>
          <div className="flex flex-wrap items-center gap-2">
            <AlbumActions album={album} disabled={busy || (!hasTracks && !progress.hasMore)} />
            <BookmarkButton item={{ kind: "album", value: album }} />
          </div>
        </div>
      </header>
      {progress.initial && <div role="status" aria-label="Cargando pistas"><TrackSkeletonRows /></div>}
      {!progress.pending && !progress.error && !results.length && !progress.hasMore &&
        <p className="text-sm text-fg-2">No hay pistas disponibles.</p>}
      <ol className="divide-y divide-line">
        {results.map(({ disc, position, title, song, artists }, index) => (
          <li key={`${disc}:${position}`}>
            {multiple && disc !== results[index - 1]?.disc && (
              <h3 className="pt-4 pb-2 text-sm font-semibold text-fg">Disco {disc}</h3>
            )}
            {song ? (
              <PlaylistTrackRow
                track={song} album={album} index={position - 1} onArtist={onArtist}
                isFavorite={isFavorite(song.id) || isFavorite(song.url)}
                isCurrent={currentId === song.id} isPlaying={playing}
                isAnyPlayBusy={busy} pendingAction={actions[song.id] ?? null}
                onToggleFavorite={toggleFavorite} onPlay={playSong} onPlayNext={playNext} onAddToQueue={addToQueue}
              />
            ) : (
              <div className="flex min-h-14 items-center gap-3 px-2.5 text-xs text-fg-3">
                <span className="w-6 shrink-0 text-center font-mono">{position}</span>
                <div className="min-w-0 flex-1"><p className="truncate">{title}</p>
                  <ArtistCredits artists={artists} onArtist={onArtist} />
                </div>
                <span>No disponible</span>
              </div>
            )}
          </li>
        ))}
      </ol>
      <SearchFooter progress={progress} count={results.length} paused={hidden} />
    </section>
  );
}
