import { mergeSearchItems } from "./merge-search-items";
import type { PlaylistSearchResult, UserPlaylist } from "@/types/domain";

export interface PlaylistSearchResults {
  /** Playlists guardadas del usuario que coinciden con la búsqueda */
  userPlaylists: UserPlaylist[];
  /** Playlists públicas de YouTube */
  youtubePlaylists: UserPlaylist[];
  /** Lista combinada para paginación (primero guardadas, luego YouTube) */
  combined: UserPlaylist[];
}

export function extractPlaylistKey(url: string): string {
  try {
    const parsed = new URL(url);
    const list = parsed.searchParams.get("list");
    if (list) return `list:${list}`;
  } catch {
    // Si no es URL absoluta válida, seguir al fallback
  }
  return url.trim().toLowerCase();
}

function matchesQuery(playlist: UserPlaylist, query: string): boolean {
  if (playlist.name.toLowerCase().includes(query)) return true;
  if (playlist.source.toLowerCase().includes(query)) return true;
  if (playlist.uploader && playlist.uploader.toLowerCase().includes(query)) return true;
  return playlist.tracks.some(
    (t) => t.title.toLowerCase().includes(query) || t.artist.toLowerCase().includes(query)
  );
}

/**
 * Combina las playlists guardadas del usuario con los resultados públicos de YouTube.
 * Si una playlist de YouTube ya está guardada en la colección del usuario,
 * se muestra una sola vez en el grupo de guardadas.
 */
export function buildPlaylistSearchResults(input: {
  query: string;
  userPlaylists: UserPlaylist[];
  youtubePlaylists: PlaylistSearchResult[];
  firstPageSize?: number;
}): PlaylistSearchResults {
  const query = input.query.trim().toLowerCase();

  const firstPageSize = input.firstPageSize ?? input.youtubePlaylists.length;
  const remote: UserPlaylist[] = input.youtubePlaylists.map(yt => ({
    id: yt.id,
    name: yt.name || yt.title,
    url: yt.url,
    cover: yt.cover || yt.thumbnail,
    source: "youtube",
    tracks: [],
    trackCount: yt.trackCount,
    uploader: yt.uploader || yt.author,
    synced_at: null,
  }));

  // Un Presenting que aparezca en otra página no debe saltar al principio.
  const artist = query.replace(/^(this\s+is|presenting|presentamos\s+a|presentando\s+a)\s+/i, "").trim();
  if (artist.length >= 2) {
    const index = remote.slice(0, firstPageSize).findIndex(item =>
      (item.uploader === "YouTube Music" || item.id.startsWith("RDCL")) &&
      /^(presenting|presentamos a|presentando a)\b/i.test(item.name) &&
      item.name.toLowerCase().includes(artist)
    );
    if (index > 0) remote.unshift(...remote.splice(index, 1));
  }
  const groups = mergeSearchItems(
    input.userPlaylists, remote, item => !!query && matchesQuery(item, query),
    extractPlaylistKey, firstPageSize
  );
  return { userPlaylists: groups.saved, youtubePlaylists: groups.publicItems, combined: groups.combined };
}
