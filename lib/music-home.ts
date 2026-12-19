import { z } from "zod";
import type { Song, UserPlaylist } from "@/types/domain";

export const sectionIds = ["recent", "favorites", "artists", "popular", "playlists", "radio"] as const;
export type SectionId = typeof sectionIds[number];
export const sectionTitles: Record<SectionId, string> = {
  recent: "Escuchado recientemente", favorites: "Tus favoritos", artists: "Tus artistas frecuentes",
  popular: "Popular en tu servidor", playlists: "Tus playlists", radio: "Radio en vivo",
};
export const layoutSchema = z.array(z.object({ id: z.enum(sectionIds), visible: z.boolean() }))
  .length(sectionIds.length)
  .refine(items => new Set(items.map(s => s.id)).size === sectionIds.length && items.some(s => s.visible));
export type HomeLayout = z.infer<typeof layoutSchema>;
export const defaultLayout = sectionIds.map(id => ({ id, visible: id !== "radio" }));

export function moveSection(items: HomeLayout, from: number, to: number) {
  if (!items[from] || !items[to] || from === to) return items;
  const next = items.slice();
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function greeting(hour: number) {
  return hour < 6 || hour >= 19 ? "Buenas noches" : hour < 12 ? "Buenos días" : "Buenas tardes";
}

export type Play = { id: string; song: Song; artistKey?: string | null };
export function groupHistory(plays: Play[]) {
  const unique = new Map<string, Song>();
  const groups = new Map<string, { key: string; name: string; songs: Song[]; count: number }>();
  for (const { song, artistKey } of plays) {
    const id = song.source + ":" + (song.id || song.url);
    if (!unique.has(id)) unique.set(id, song);
    const name = song.artist.replace(/\s+-\s+Topic$/i, "").trim().replace(/\s+/g, " ");
    if (!name || /^(desconocido|unknown|n\/a)$/i.test(name)) continue;
    const key = artistKey || "name:" + name.normalize("NFC").toLowerCase();
    const entry = groups.get(key) ?? { key, name, songs: [], count: 0 };
    if (!entry.songs.some(s => s.url === song.url)) entry.songs.push(song);
    entry.count++;
    groups.set(key, entry);
  }
  return { recent: [...unique.values()], artists: [...groups.values()].sort((a,b) => b.count - a.count) };
}

export function homeLists(imported: UserPlaylist[], saved: UserPlaylist[], key: (url: string) => string, last?: string) {
  const entries = new Map<string, UserPlaylist>();
  for (const list of [...imported, ...saved]) {
    const id = key(list.url);
    if (!entries.has(id)) entries.set(id, list);
  }
  const latest = last && entries.get(last);
  if (latest) entries.delete(last);
  return latest ? [latest, ...entries.values()] : [...entries.values()];
}
