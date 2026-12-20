import { z } from "zod";
import { igniteApi, musicUrl } from "@/lib/ignite-api";
import { httpRequest } from "@/lib/http";
import { songSchema } from "@/lib/schemas/music";
import { uniqueTracks, videoId } from "@/lib/playlist-studio";
import type { Song } from "@/types/domain";

export type Station = { mode: "song" | "playlist"; name: string; tracks: Song[] };

export function sampleSeeds(tracks: Song[]) {
  const songs = uniqueTracks(tracks);
  return songs.length <= 3 ? songs : [songs[0], songs[Math.floor(songs.length / 2)], songs[songs.length - 1]];
}

export async function resolveVideo(seed: Song, signal: AbortSignal) {
  const id = videoId(seed.url);
  if (id) return id;
  const matches = await igniteApi.searchVideos((seed.artist + " " + seed.title).slice(0, 100), 3, signal);
  return matches.map(s => videoId(s.url)).find(Boolean) ?? "";
}

const mixSchema = z.object({ tracks: z.array(songSchema) });
export const getMix = (id: string, signal: AbortSignal) =>
  httpRequest(musicUrl("playlists/mix/" + id), mixSchema, { signal });

export async function tune(tracks: Song[], signal: AbortSignal) {
  const ids = await Promise.all(sampleSeeds(tracks).map(song => resolveVideo(song, signal)));
  if (signal.aborted) return [];
  const batches = await Promise.all([...new Set(ids.filter(Boolean))].map(async id => {
    const response = await getMix(id, signal);
    return response.ok ? response.data.tracks : [];
  }));
  const length = Math.max(0, ...batches.map(batch => batch.length));
  return Array.from({length}, (_, i) => batches.flatMap(batch => batch[i] ? [batch[i]] : [])).flat();
}
