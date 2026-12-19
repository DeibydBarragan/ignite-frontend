import { orderBy, PAGE_SIZE, rankByPlays, readAll, type LibraryOrder } from "./library-pages";
import type { Song } from "@/types/domain";
import { supabase } from "@/lib/supabase/client";

export const FALLBACK_ALBUM_ART =
  "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=400&q=80";

type FavoriteRow = {
  song_id: string | null;
  title: string;
  artist: string;
  album_art: string | null;
  url: string;
  duration: number | null;
  source: string | null;
  is_lyric: boolean | null;
};

function rowToSong(item: FavoriteRow): Song {
  return {
    id: item.song_id || item.url,
    title: item.title,
    artist: item.artist,
    albumArt: item.album_art || FALLBACK_ALBUM_ART,
    duration: item.duration || 180,
    source: (item.source as Song["source"]) || "youtube",
    url: item.url,
    category: "hits",
    isLyric: item.is_lyric ?? false,
  };
}

const FAVORITE_COLUMNS = "song_id,title,artist,album_art,url,duration,source,is_lyric";
const LEGACY_FAVORITE_COLUMNS = "song_id,title,artist,album_art,url,duration,source";

// Por defecto false para evitar error 400 en Supabase cuando la columna is_lyric aún no existe en la BD.
let hasIsLyricColumn: boolean | null = false;

function favoritesQuery(uid: string, columns: string, order: LibraryOrder, offset: number, signal: AbortSignal, search = "") {
  const { column, ascending } = orderBy(order);
  let query = supabase.from("user_favorites").select(columns, { count: "exact" }).eq("user_id", uid);
  if (search) {
    const pattern = JSON.stringify(`%${search.replace(/[\\_%*]/g, "\\$&")}%`);
    query = query.or(`title.ilike.${pattern},artist.ilike.${pattern},source.ilike.${pattern}`);
  }
  return query.order(column, { ascending }).order("song_id").order("url")
    .range(offset, offset + PAGE_SIZE - 1).abortSignal(signal);
}

export async function favoritePage(uid: string, order: LibraryOrder, offset: number, signal: AbortSignal, search = "") {
  const columns = hasIsLyricColumn === true ? FAVORITE_COLUMNS : LEGACY_FAVORITE_COLUMNS;
  let result = await favoritesQuery(uid, columns, order, offset, signal, search);
  if (result.error?.code === "42703" && columns === FAVORITE_COLUMNS) {
    hasIsLyricColumn = false;
    result = await favoritesQuery(uid, LEGACY_FAVORITE_COLUMNS, order, offset, signal, search);
  }
  if (result.error) throw result.error;
  return { rows: (result.data as unknown as FavoriteRow[]).map(rowToSong), total: result.count };
}

// Índice ligero para reconocer favoritos que aún no tienen tarjeta visible.
export function favoriteKeys(uid: string, signal: AbortSignal) {
  return readAll<{ id: string; url: string }>(async (offset) => {
    const { data, error, count } = await supabase.from("user_favorites")
      .select("song_id,url", { count: "exact" }).eq("user_id", uid)
      .order("song_id").order("url").range(offset, offset + 499).abortSignal(signal);
    if (error) throw error;
    return { rows: data.map((row: Pick<FavoriteRow, "song_id" | "url">) => ({ id: row.song_id || row.url, url: row.url })), total: count };
  }, 500);
}

// Solo se consulta el historial personal si el usuario elige ordenar por reproducciones.
export async function rankedFavorites(uid: string, order: LibraryOrder, signal: AbortSignal) {
  const [songs, plays] = await Promise.all([
    readAll(offset => favoritePage(uid, "recent", offset, signal)),
    readAll<Pick<FavoriteRow, "song_id" | "url">>(async offset => {
      const { data, error, count } = await supabase.from("song_plays")
        .select("song_id,url", { count: "exact" }).eq("user_id", uid)
        .order("played_at").order("song_id").order("url").range(offset, offset + 499).abortSignal(signal);
      if (error) throw error;
      return { rows: data, total: count };
    }, 500),
  ]);
  return rankByPlays(songs, plays, order === "most");
}

export async function savedHistoryPage(uid: string, guildId: string, offset: number, signal: AbortSignal) {
  let query = supabase.from("song_plays")
    .select("song_id,title,artist,album_art,url,duration,source,played_at", { count: "exact" })
    .eq("user_id", uid);
  if (guildId) query = query.eq("guild_id", guildId);
  const { data, error, count } = await query.order("played_at", { ascending: false })
    .order("song_id").order("url").range(offset, offset + PAGE_SIZE - 1).abortSignal(signal);
  if (error) throw error;
  const rows = (data as (FavoriteRow & { played_at: string })[]).map((item, i) =>
    ({ id: item.played_at + ":" + (offset + i), song: rowToSong(item) }));
  return { rows, total: count };
}

function toRow(uid: string, song: Song, withLyric: boolean) {
  const duration = Math.max(0, Math.round(Number(song.duration) || 0));
  return {
    user_id: uid,
    song_id: song.id,
    title: song.title,
    artist: song.artist,
    album_art: song.albumArt || song.coverUrl || FALLBACK_ALBUM_ART,
    url: song.url,
    duration,
    source: song.source,
    ...(withLyric && hasIsLyricColumn === true ? { is_lyric: song.isLyric ?? false } : {}),
  };
}

export async function insertFavorite(uid: string, song: Song): Promise<void> {
  const tryWithLyric = hasIsLyricColumn === true;
  const { error } = await supabase.from("user_favorites").insert(toRow(uid, song, tryWithLyric));
  if (!error) return;
  if (error.code === "42703") {
    hasIsLyricColumn = false;
    const { error: retryError } = await supabase
      .from("user_favorites")
      .insert(toRow(uid, song, false));
    if (retryError) throw retryError;
    return;
  }
  throw error;
}

export async function insertFavoriteRows(uid: string, songs: Song[]): Promise<void> {
  const tryWithLyric = hasIsLyricColumn === true;
  const { error } = await supabase
    .from("user_favorites")
    .insert(songs.map((s) => toRow(uid, s, tryWithLyric)));
  if (!error) return;
  if (error.code === "42703") {
    hasIsLyricColumn = false;
    const { error: retryError } = await supabase
      .from("user_favorites")
      .insert(songs.map((s) => toRow(uid, s, false)));
    if (retryError) throw retryError;
    return;
  }
  throw error;
}

export async function deleteFavorite(uid: string, song: Song): Promise<void> {
  const { error } = await supabase
    .from("user_favorites")
    .delete()
    .eq("user_id", uid)
    .or(`song_id.eq.${song.id},url.eq.${song.url}`);
  if (error) throw error;
}

export async function deleteFavoritesByKeys(
  uid: string,
  urls: string[],
  ids: string[]
): Promise<void> {
  if (urls.length > 0) {
    const { error } = await supabase
      .from("user_favorites")
      .delete()
      .eq("user_id", uid)
      .in("url", urls);
    if (error) throw error;
  }
  if (ids.length > 0) {
    const { error } = await supabase
      .from("user_favorites")
      .delete()
      .eq("user_id", uid)
      .in("song_id", ids);
    if (error) throw error;
  }
}
