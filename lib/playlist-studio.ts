import { z } from "zod";
import type { Song } from "@/types/domain";
import type { Bookmark } from "./saved-library";

export const playlistExtras = {
  description: z.string().max(500).optional(),
  revision: z.string().uuid().optional(),
  sync: z.object({
    url: z.string(), baseline: z.array(z.string()), checked: z.string(),
  }).optional(),
  share: z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("link"), token: z.string().uuid() }),
    z.object({ mode: z.literal("server"), token: z.string().uuid(), guild: z.string().regex(/^\d{17,20}$/) }),
  ]).optional(),
};

export type Personal = Extract<Bookmark, {kind: "playlist"}>["value"];

export function videoId(url: string) {
  try {
    const u = new URL(url);
    const id = u.hostname === "youtu.be" ? u.pathname.slice(1)
      : /(^|\.)youtube\.com$/.test(u.hostname) ? u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)/)?.[1] : "";
    return id && /^[\w-]{11}$/.test(id) ? id : "";
  } catch { return ""; }
}

export function songKey(song: Song) {
  const video = videoId(song.url);
  if (video) return "yt:" + video;
  const track = song.url.match(/^https?:\/\/open\.spotify\.com\/(?:intl-\w+\/)?track\/(\w+)/);
  return track ? "sp:" + track[1] : song.url.trim() || song.id;
}

export function uniqueTracks(tracks: Song[]) {
  const seen = new Set<string>();
  return tracks.filter(t => {
    const key = songKey(t);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function moveTrack(tracks: Song[], from: number, to: number) {
  if (!tracks[from] || !tracks[to] || from === to) return tracks;
  const copy = tracks.slice();
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
}

export function personalList(name: string, tracks: Song[], description = ""): Personal {
  const id = crypto.randomUUID();
  return { id, name: name.trim(), description: description.trim(), url: "ignite:" + id,
    source: tracks[0]?.source ?? "youtube", cover: tracks[0]?.albumArt ?? "/favicon.ico",
    tracks, trackCount: tracks.length };
}

export function withTracks(list: Personal, tracks: Song[]): Personal {
  return { ...list, tracks, trackCount: tracks.length, cover: tracks[0]?.albumArt ?? "/favicon.ico" };
}

export function externalPlaylist(raw: string) {
  try {
    const u = new URL(raw.trim());
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port) return "";
    const id = u.searchParams.get("list");
    if (id && /^[\w-]+$/.test(id) && /^(?:(?:www|m|music)\.)?youtube\.com$|^youtu\.be$/.test(u.hostname))
      return "https://www.youtube.com/playlist?list=" + id;
    const sp = u.pathname.match(/^\/(?:intl-\w+\/)?playlist\/([\w-]+)\/?$/);
    if (sp && u.hostname === "open.spotify.com") return "https://open.spotify.com/playlist/" + sp[1];
  } catch { /* Se informa al importar. */ }
  return "";
}

// La referencia es lo visto en el proveedor, nunca la lista después de editarla.
export function syncChanges(list: Personal, remote: Song[], truncated: boolean) {
  const before = new Set(list.sync?.baseline);
  const local = new Set(list.tracks.map(songKey));
  const now = new Set(remote.map(songKey));
  const added = uniqueTracks(remote).filter(t => !before.has(songKey(t)) && !local.has(songKey(t)));
  const removed = truncated ? [] : list.tracks.filter(t => before.has(songKey(t)) && !now.has(songKey(t)));
  const baseline = truncated ? [...new Set([...before, ...now])] : [...now];
  return { added, removed, baseline, truncated };
}

export function applySync(list: Personal, diff: ReturnType<typeof syncChanges>, remove: boolean) {
  if (!list.sync) return list;
  const drop = new Set(remove ? diff.removed.map(songKey) : []);
  const tracks = list.tracks.filter(t => !drop.has(songKey(t))).concat(diff.added);
  return withTracks({ ...list, sync: { ...list.sync, baseline: diff.baseline, checked: new Date().toISOString() } }, tracks);
}
