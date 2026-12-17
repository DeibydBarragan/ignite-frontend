import { describe, expect, it } from "vitest";
import { featuredArtist } from "@/features/music/lib/artist-catalog";

const artist = { artistId: "UCabcdefghijklmnopqrstuv", name: "Luna Azul" };
describe("Artista destacado", () => {
  it("normaliza espacios y mayúsculas sin confundir coincidencias parciales", () => {
    expect(featuredArtist("  luna  AZUL ", [artist])).toEqual(artist);
    expect(featuredArtist("Luna", [artist])).toBeUndefined();
  });
  it("deja elegir al usuario cuando hay homónimos", () => {
    expect(featuredArtist("Luna Azul", [artist, { ...artist, artistId: "UCabcdefghijklmnopqrstu1" }])).toBeUndefined();
  });
});
