import { songKey } from "@/lib/playlist-studio";
import { discoveryApi } from "@/lib/music-discovery";
import type { Song } from "@/types/domain";
import { featuredArtist } from "./artist-catalog";

interface Source {
  name: string;
  artistId?: string;
  cursor?: string;
}

export interface RadioFeed {
  songs: Song[];
  sources: Source[];
  excluded?: Song[];
}

export function appendUnique(current: Song[], batch: Song[], seed: Song | null, excluded: Song[] = []) {
  const known = [...current, ...excluded, ...(seed ? [seed] : [])];
  const ids = new Set(known.map(song => song.id));
  const urls = new Set(known.map(songKey));
  return [...current, ...batch.filter(song => {
    if (ids.has(song.id) || urls.has(songKey(song))) return false;
    ids.add(song.id);
    urls.add(songKey(song));
    return true;
  })];
}

export function startRadio(initial: Song[], seed: Song | null, excluded?: Song[]): RadioFeed {
  const names = new Map<string, Source>();
  for (const song of seed ? [seed, ...initial] : initial) {
    const name = song.artist.replace(/(?:\s*-\s*Topic|VEVO)$/i, "").trim();
    if (name.length < 2 || name.length > 100 || /^(youtube|desconocido|unknown|https?:)/i.test(name)) continue;
    names.set(name.toLowerCase(), { name });
  }
  return { songs: appendUnique([], initial, seed, excluded), excluded, sources: [...names.values()] };
}

async function fromArtist(source: Source, signal: AbortSignal) {
  let artistId = source.artistId;
  if (!artistId) {
    const found = await discoveryApi.artists(source.name, { limit: 5, signal });
    if (!found.ok) return { status: found.status ?? 500 };
    artistId = featuredArtist(source.name, found.data.results)?.artistId;
    if (!artistId) return { status: 404 };
  }
  const page = await discoveryApi.songs(artistId, { cursor: source.cursor, limit: 6, signal });
  if (!page.ok) return { status: page.status ?? 500 };
  const cursor = page.data.nextCursor;
  const next = cursor && cursor !== source.cursor ? { name: source.name, artistId, cursor } : undefined;
  return { status: 200, songs: page.data.results, next };
}

// Alternar intérpretes de la tanda original sin modificar la cola ni la canción de referencia.
export async function extendRadio(feed: RadioFeed, seed: Song | null, signal: AbortSignal) {
  const sources = [...feed.sources];
  let songs = feed.songs;
  for (let attempt = 0; attempt < 2 && sources.length && !signal.aborted; attempt++) {
    const batch = sources.splice(0, 2);
    const pages = await Promise.all(batch.map(source => fromArtist(source, signal)));
    const failed = pages.find(page => ![200, 404, 405, 410, 501].includes(page.status));
    if (failed) return { error: failed.status === 429 ? "rate" as const : "failed" as const, feed };
    for (const [i, page] of pages.entries()) {
      if (page.status === 410 && batch[i].cursor) {
        sources.push({ ...batch[i], cursor: undefined });
      } else if (page.next) sources.push(page.next);
    }
    // Mezclar por posición para evitar bloques consecutivos del mismo artista.
    const length = Math.max(...pages.map(page => page.songs?.length ?? 0));
    const mixed = Array.from({ length }, (_, i) =>
      pages.flatMap(page => page.songs?.[i] ? [page.songs[i]] : []));
    songs = appendUnique(songs, mixed.flat(), seed, feed.excluded);
    if (songs.length > feed.songs.length) break;
  }
  return { feed: { songs, sources, excluded: feed.excluded } };
}
