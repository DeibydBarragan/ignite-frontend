import { afterEach, describe, expect, it, vi } from "vitest";
import { extendRadio, startRadio } from "@/features/music/lib/radio-feed";
import { discoveryApi } from "@/lib/music-discovery";
import type { Song } from "@/types/domain";

const song = (id: string, artist = "Luna"): Song => ({
  id, artist, title: id, duration: 120, category: "hits", source: "youtube",
  url: "https://youtube.com/watch?v=" + id, albumArt: "https://example.com/art.jpg",
});
const signal = new AbortController().signal;

describe("Radio en vivo", () => {
  afterEach(() => vi.restoreAllMocks());

  it("omite el tema de referencia y duplicados por ID o enlace, y limpia los nombres", () => {
    const initial = [song("0"), song("1", "Luna - Topic"), song("1", "LunaVEVO"),
      { ...song("2"), url: song("1").url }, song("3", "YouTube")];
    const feed = startRadio(initial, song("0"));
    expect(feed.songs.map(item => item.id)).toEqual(["1", "3"]);
    expect(feed.sources).toEqual([{ name: "Luna" }]);
    expect(initial).toHaveLength(5);
  });

  it("alterna artistas y sigue el cursor sin repetir búsquedas ni canciones", async () => {
    const seed = song("0");
    const feed = startRadio([song("1", "Sol")], seed);
    const artists = vi.spyOn(discoveryApi, "artists").mockImplementation(async query => ({
      ok: true, data: { query, results: [{ name: query, artistId: query }], nextCursor: null },
    }));
    const songs = vi.spyOn(discoveryApi, "songs").mockImplementation(async (id, options) => ({
      ok: true, data: {
        results: (id === "Sol" ? ["4", "5"] : options?.cursor ? ["3", "6"] : ["2", "3"]).map(n => song(n, id)),
        nextCursor: id === "Luna" ? "next" : null,
      },
    }));
    const first = await extendRadio(feed, seed, signal);
    expect(first.feed.songs.map(item => item.id)).toEqual(["1", "2", "4", "3", "5"]);
    const second = await extendRadio(first.feed, seed, signal);
    expect(artists).toHaveBeenCalledTimes(2);
    expect(songs).toHaveBeenLastCalledWith("Luna", { cursor: "next", limit: 6, signal });
    expect(second.feed.songs.at(-1)?.id).toBe("6");
    expect(second.feed.sources).toEqual([]);
  });

  it("recupera el cursor caducado y limita los intentos si solo hay repetidas", async () => {
    const feed = { songs: [song("1")], sources: [{ name: "Luna", artistId: "id", cursor: "old" }] };
    const songs = vi.spyOn(discoveryApi, "songs")
      .mockResolvedValueOnce({ ok: false, status: 410, error: "expired" })
      .mockResolvedValue({ ok: true, data: { results: [song("1")], nextCursor: "new" } });
    const result = await extendRadio(feed, null, signal);
    expect(result.feed.songs).toEqual(feed.songs);
    expect(result.feed.sources[0].cursor).toBe("new");
    expect(songs).toHaveBeenCalledTimes(2);
  });

  it("conserva la lista y los cursores al recibir un límite de peticiones", async () => {
    const feed = startRadio([song("1")], null);
    vi.spyOn(discoveryApi, "artists").mockResolvedValue({ ok: false, status: 429, error: "rate" });
    expect(await extendRadio(feed, null, signal)).toEqual({ error: "rate", feed });
  });
});
