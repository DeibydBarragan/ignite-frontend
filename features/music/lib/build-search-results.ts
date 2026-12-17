import { mergeSearchItems } from "./merge-search-items";
import type { Song } from "@/types/domain";
import type { SearchScope } from "@/types/music";

export interface SearchResults {
  /** Favoritas que coinciden (y resultados de YouTube que ya eran favoritas). */
  favorites: Song[];
  /** Resultados de YouTube que no son favoritas. */
  youtube: Song[];
  /** Lista final, en el orden en que se muestra: primero favoritas, luego YouTube. */
  combined: Song[];
}

function matchesQuery(song: Song, query: string): boolean {
  return (
    song.title.toLowerCase().includes(query) ||
    song.artist.toLowerCase().includes(query) ||
    song.source.toLowerCase().includes(query)
  );
}

export function buildSearchResults(input: {
  query: string;
  scope: SearchScope;
  favorites: Song[];
  youtube: Song[];
  firstPageSize?: number;
}): SearchResults {
  const query = input.query.trim().toLowerCase();
  if (input.scope === "playlists" || input.scope === "artists") return { favorites: [], youtube: [], combined: [] };
  const groups = mergeSearchItems(
    input.scope === "youtube" ? [] : input.favorites,
    input.scope === "favorites" ? [] : input.youtube,
    song => !!query && matchesQuery(song, query),
    url => url,
    input.firstPageSize,
  );
  return { favorites: groups.saved, youtube: groups.publicItems, combined: groups.combined };
}
