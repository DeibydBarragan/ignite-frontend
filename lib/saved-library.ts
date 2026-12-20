import { playlistExtras, songKey } from "./playlist-studio";
import { z } from "zod";
import { layoutSchema } from "./music-home";
import { artistSchema, releaseSchema, songSchema } from "@/lib/schemas/music";
import { orderSchema } from "@/lib/library-pages";
import type { Song, UserPlaylist } from "@/types/domain";

export const preferences = z.object({
  view: z.enum(["grid", "list"]), compact: z.boolean(), order: orderSchema,
  home: layoutSchema.optional().catch(undefined),
  lastPlaylist: z.string().max(2048).optional().catch(undefined),
  theme: z.enum(["light", "dark", "system"]).optional().catch(undefined),
  accent: z.enum(["green","blue","violet","red","orange","yellow","neutral"]).optional().catch(undefined),
  dynamicColor: z.boolean().optional().catch(undefined),
  animations: z.boolean().optional().catch(undefined),
});
export type Preferences = z.infer<typeof preferences>;
const playlist = z.object({
  ...playlistExtras,
  id: z.string(), name: z.string(), cover: z.string(), source: z.enum(["youtube", "spotify"]),
  url: z.string(), tracks: z.array(songSchema), trackCount: z.number().optional(),
  uploader: z.string().optional(), synced_at: z.string().nullable().optional(),
});
export const savedSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("artist"), value: artistSchema }),
  z.object({ kind: z.literal("album"), value: releaseSchema }),
  z.object({ kind: z.literal("playlist"), value: playlist }),
  z.object({ kind: z.literal("preferences"), value: preferences }),
]);
export type Saved = z.infer<typeof savedSchema>;
export type Bookmark = Exclude<Saved, {kind: "preferences"}>;
export const tables = {
  artist: "favorite_artists", album: "favorite_albums", playlist: "favorite_playlists", preferences: "user_preferences",
} as const;

export function playlistKey(url: string) {
  try {
    const link = new URL(url);
    const id = link.searchParams.get("list");
    if (id && /(^|\.)youtube\.com$/.test(link.hostname)) return "yt:" + id;
    const spotify = link.pathname.match(/\/playlist\/([\w-]+)/);
    if (link.hostname === "open.spotify.com" && spotify) return "sp:" + spotify[1];
  } catch { /* Identificador de una lista personal. */ }
  return url;
}

export function savedKey(item: Saved) {
  switch (item.kind) {
    case "artist": return "artist:" + item.value.artistId;
    case "album": return "album:" + item.value.albumId;
    case "playlist": return "playlist:" + playlistKey(item.value.url);
    case "preferences": return "preferences:library";
  }
}

export function playlistBookmark(p: UserPlaylist): Bookmark {
  return { kind: "playlist", value: { ...p, tracks: [], trackCount: p.trackCount ?? p.tracks.length } };
}

export const normalizeText = (input: string) =>
  input.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function matchesLibrary(query: string, ...fields: (string | undefined)[]) {
  const label = normalizeText(fields.join(" "));
  return normalizeText(query).split(/\s+/).every(word => label.includes(word));
}

export function matchesBookmark(item: Bookmark, query: string) {
  if (item.kind === "album") return matchesLibrary(query, item.value.title, ...item.value.artists.map(a => a.name));
  if (item.kind === "artist") return matchesLibrary(query, item.value.name);
  return matchesLibrary(query, item.value.name, item.value.uploader, item.value.source,
    ...item.value.tracks.flatMap(t => [t.title, t.artist]));
}

export function appendTracks(previous: Song[], songs: Song[]) {
  const seen = new Set(previous.map(songKey));
  return [...previous, ...songs.filter(song => {
    const key = songKey(song);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  })];
}

export function selectRange(songs: Song[], selected: Set<string>, id: string, anchor?: string) {
  const start = songs.findIndex(s => s.id === anchor);
  const end = songs.findIndex(s => s.id === id);
  const next = new Set(selected);
  if (start >= 0 && end >= 0) {
    for (const song of songs.slice(Math.min(start, end), Math.max(start, end) + 1)) next.add(song.id);
  } else if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}
