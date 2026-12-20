import { describe, expect, it, vi } from "vitest";
import { correction } from "@/features/music/lib/correct-query";
import { sampleSeeds } from "@/features/music/lib/station";
import { startRadio, extendRadio } from "@/features/music/lib/radio-feed";
import { discoveryApi } from "@/lib/music-discovery";
import type { Song } from "@/types/domain";

const song = (n: number): Song => ({
  id: String(n), artist: "Luna", title: "Pista " + n, duration: 120, category:"hits", source:"youtube",
  url: "https://www.youtube.com/watch?v=video" + String(n).padStart(6,"0"), albumArt: "",
});

describe("Corrección conservadora", () => {
  it("acepta una inserción, eliminación, sustitución o transposición", () => {
    for (const query of ["bad buny", "bad bunnny", "bad binny", "bad bnuny"]) {
      expect(correction(query, ["bad bunny"])).toBe("Bad Bunny");
    }
  });
  it("evita completar nombres, enlaces, coincidencias exactas y cambios de acento", () => {
    expect(correction("bad bunn", ["bad bunny"])).toBeUndefined();
    expect(correction("bad buny", ["bad bunny","Bad Buny"])).toBeUndefined();
    expect(correction("beyonce", ["Beyoncé"])).toBeUndefined();
    expect(correction("https://song", ["https://sung"])).toBeUndefined();
    expect(correction("bad buny", ["bad bunny live"])).toBeUndefined();
    expect(correction("bad buny", [])).toBeUndefined();
  });
});

describe("Radio de playlist", () => {
  it("selecciona como máximo tres referencias distintas sin alterar la lista", () => {
    const seeds = [1,1,2,3,4,5].map(song);
    expect(sampleSeeds(seeds).map(s => s.id)).toEqual(["1","3","5"]);
    expect(sampleSeeds(seeds.slice(0,2))).toEqual([song(1)]);
    expect(seeds).toHaveLength(6);
  });
  it("excluye todas las referencias incluso en páginas posteriores y con URL abreviada", async () => {
    const seeds = [1,2,3,4].map(song);
    const initial = startRadio([song(2), song(5)], song(1), seeds);
    const artists = vi.spyOn(discoveryApi,"artists").mockResolvedValue({ok:true,data:{
      query:"Luna",results:[{name:"Luna",artistId:"artist"}],nextCursor:null,
    }});
    const songs = vi.spyOn(discoveryApi,"songs").mockResolvedValue({ok:true,data:{
      results:[song(3),{...song(8),url:"https://youtu.be/video000004"},song(5),song(6)],nextCursor:null,
    }});
    try {
      const next = await extendRadio(initial, song(1), new AbortController().signal);
      expect(next.feed.songs).toEqual([song(5),song(6)]);
    } finally { artists.mockRestore(); songs.mockRestore(); }
  });
});
