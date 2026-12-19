import { z } from "zod";
import type { Song } from "@/types/domain";

export const PAGE_SIZE = 48;
export const orderSchema = z.enum(["recent", "old", "az", "za", "artist", "duration", "most", "least"]);
export type LibraryOrder = z.infer<typeof orderSchema>;
export const orders = {
  recent: "Añadidas recientemente", old: "Añadidas primero",
  az: "Nombre A–Z", za: "Nombre Z–A", artist: "Artista",
  duration: "Duración de menor a mayor", most: "Más reproducidas", least: "Menos reproducidas",
};

export function orderBy(order: LibraryOrder) {
  const column = order === "az" || order === "za" ? "title"
    : order === "artist" || order === "duration" ? order : "created_at";
  return { column, ascending: order !== "recent" && order !== "za" };
}

export type Page<T> = { rows: T[]; total: number | null };

export function mergeRows<T extends { id: string }>(items: T[], rows: T[]) {
  const entries = new Map(items.map((item) => [item.id, item]));
  for (const row of rows) if (!entries.has(row.id)) entries.set(row.id, row);
  return Array.from(entries.values());
}

export async function readAll<T>(read: (offset: number) => Promise<Page<T>>, size = PAGE_SIZE) {
  const items: T[] = [];
  for (;;) {
    const { rows, total } = await read(items.length);
    items.push(...rows);
    if (!rows.length || (total === null ? rows.length < size : items.length >= total)) return items;
  }
}

export function rankByPlays(songs: Song[], plays: {song_id: string | null; url: string}[], most: boolean) {
  const ids = new Map(songs.map((song) => [song.url, song.id]));
  const counts = new Map<string, number>();
  for (const play of plays) {
    const id = ids.get(play.url) || play.song_id;
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return songs.map(song => ({ ...song, playCount: counts.get(song.id) ?? 0 }))
    .sort((a, b) => (most ? -1 : 1) * (a.playCount - b.playCount));
}
