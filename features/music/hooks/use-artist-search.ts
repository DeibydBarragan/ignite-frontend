import { useEffect, useRef } from "react";
import { discoveryApi } from "@/lib/music-discovery";
import { filterCatalog, type Collection, type CreditedSong, type Profile, type Release } from "../lib/artist-catalog";
import { usePagedSearch } from "./use-paged-search";

export const catalogLoaders = {
  albums: (id: string, options: Parameters<typeof discoveryApi.albums>[2]) => discoveryApi.albums(id, "album", options),
  singles: (id: string, options: Parameters<typeof discoveryApi.albums>[2]) => discoveryApi.albums(id, "single_ep", options),
  songs: discoveryApi.songs,
};

// La consulta se aplica en memoria. Escribir más letras no reinicia la paginación.
function useSection(profile: Profile, kind: Collection, hidden: boolean) {
  const enabled = !!profile[kind]?.canExpand && !hidden;
  const { results, progress } = usePagedSearch<Release | CreditedSong>(
    profile.artist.artistId, enabled, catalogLoaders[kind], true,
  );
  const { pending, hasMore, error, loadMore } = progress;
  const pagesLeft = useRef(2);

  // Limitar la lectura automática de discografías extensas a tres páginas por sección.
  useEffect(() => {
    if (!enabled || pending || error || !hasMore || pagesLeft.current <= 0) return;
    const timer = window.setTimeout(() => {
      pagesLeft.current--;
      loadMore();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [enabled, pending, error, hasMore, loadMore]);

  return { results, progress };
}

export function useArtistSearch(profile: Profile, query: string, hidden: boolean) {
  const songs = useSection(profile, "songs", hidden);
  const albums = useSection(profile, "albums", hidden);
  const singles = useSection(profile, "singles", hidden);
  const pages = [songs.progress, albums.progress, singles.progress];
  const matches = {
    songs: filterCatalog(profile.songs?.results, songs.results.filter(item => "id" in item), query),
    albums: filterCatalog(profile.albums?.results, albums.results.filter(item => "albumId" in item), query),
    singles: filterCatalog(profile.singles?.results, singles.results.filter(item => "albumId" in item), query),
  };
  const failed = pages.filter(page => page.error);
  const remaining = pages.filter(page => page.hasMore);
  return {
    ...matches,
    count: matches.songs.length + matches.albums.length + matches.singles.length,
    pending: pages.some(page => page.pending),
    error: failed[0]?.error,
    more: remaining.length > 0,
    loadMore: () => (failed.length ? failed : remaining).forEach(page => page.loadMore()),
  };
}
