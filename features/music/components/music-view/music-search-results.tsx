"use client";

import { useArtistSupport } from "@/lib/discovery-rollout";
import { useSaved } from "@/context/saved-library-context";
import { useMemo, useRef, useEffect, useState } from "react";
import { igniteApi } from "@/lib/ignite-api";
import { canCorrect, correction } from "../../lib/correct-query";
import type { Song } from "@/types/domain";
import type { SearchScope } from "@/types/music";
import type { usePlaylists } from "@/hooks/use-playlists";
import { useLiveSearch } from "@/hooks/use-live-search";
import { usePlaylistSearch } from "../../hooks/use-playlist-search";
import { buildSearchResults } from "../../lib/build-search-results";
import { buildPlaylistSearchResults } from "../../lib/build-playlist-search-results";
import { SearchResultsSection } from "./search-results-section";
import { CatalogNavigation } from "../artists/catalog-navigation";
import { ArtistResults } from "../artists/artist-results";

interface Props {
  query: string;
  scope: SearchScope;
  favorites: Song[];
  playlistsState: ReturnType<typeof usePlaylists>;
  onScopeChange: (scope: SearchScope) => void;
  onSearchArtist: (name: string) => void;
}

export function MusicSearchResults(props: Props) {
  const { query, scope } = props;
  const [suggestion, suggest] = useState<string>();
  const interacted = useRef(false);
  useEffect(() => {
    if (scope === "favorites" || !canCorrect(query)) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 1200);
    const timer = window.setTimeout(async () => {
      const options = await igniteApi.getSuggestions(query, controller.signal);
      if (!controller.signal.aborted && !interacted.current) suggest(correction(query, options));
    }, 300);
    return () => {
      window.clearTimeout(timeout);
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, scope]);
  const keep = () => { interacted.current = true; };
  return <div className="space-y-3" onPointerDownCapture={keep} onFocusCapture={keep}>
    {suggestion && <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-sm text-fg-2">
      <span>Mostrando resultados para <strong className="text-fg">«{suggestion}»</strong></span>
      <button type="button" className="font-medium text-accent hover:underline" onClick={() => suggest(undefined)}>
        Buscar en su lugar «{query}»
      </button>
    </div>}
    <Results key={suggestion ?? query} {...props} query={suggestion ?? query} original={query} />
  </div>;
}

function Results({ query, scope, favorites, playlistsState, onScopeChange, onSearchArtist, original }: Props & {original: string}) {
  const artistsEnabled = useArtistSupport();
  const songs = useLiveSearch(query, false, scope);
  const lists = usePlaylistSearch(query, false, scope);
  const { bookmarks } = useSaved();
  const playlistMode = scope === "playlists";
  const songsGroup = useMemo(() => buildSearchResults({
    query: original, scope, favorites, youtube: songs.results, firstPageSize: songs.firstPageSize,
  }), [original, scope, favorites, songs.results, songs.firstPageSize]);
  const playlistsGroup = useMemo(() => playlistMode ? buildPlaylistSearchResults({
    query: original, userPlaylists: [...bookmarks.flatMap(b => b.kind === "playlist" && b.value.url.startsWith("ignite:") ? [b.value] : []), ...playlistsState.playlists],
    youtubePlaylists: lists.results, firstPageSize: lists.firstPageSize,
  }) : null, [bookmarks, original, playlistMode, playlistsState.playlists, lists.results, lists.firstPageSize]);

  if (query.length > 100 && scope !== "favorites") {
    return <p role="status" className="px-1 text-sm text-fg-2">Escribe hasta 100 caracteres para buscar en YouTube.</p>;
  }

  return (
    <CatalogNavigation playlists={playlistsState} onSearchArtist={onSearchArtist}>
      {(hidden, onArtist) => (
        <>
          {artistsEnabled && (scope === "all" || scope === "artists") && (
            <ArtistResults query={query} compact={scope === "all"} hidden={hidden}
              onOpen={onArtist} onShowAll={() => onScopeChange("artists")} />
          )}
          {scope !== "artists" && (
            <SearchResultsSection
              query={query}
              scope={scope}
              favoritesCount={playlistsGroup?.userPlaylists.length ?? songsGroup.favorites.length}
              youtubeCount={playlistsGroup?.youtubePlaylists.length ?? songsGroup.youtube.length}
              songs={songsGroup.combined}
              playlists={playlistsGroup?.combined ?? []}
              playlistsState={playlistsState}
              progress={playlistMode ? lists.progress : songs.progress}
              onScopeChange={onScopeChange}
              hidden={hidden}
              onArtist={artistsEnabled ? onArtist : undefined}
            />
          )}
        </>
      )}
    </CatalogNavigation>
  );
}
