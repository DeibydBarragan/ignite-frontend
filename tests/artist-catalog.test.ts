import { describe, expect, it } from "vitest";
import { featuredArtist, filterCatalog, type Release } from "@/features/music/lib/artist-catalog";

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

describe("Búsqueda en el perfil", () => {
  const album: Release = { albumId: "a", title: "Órbita", artists: [artist], year: 2026, kind: "album" };

  it("combina palabras del título, crédito y año sin tildes ni duplicados", () => {
    const extra = [album, { ...album, albumId: "b", year: 2025 }];
    expect(filterCatalog([album], extra, "2026   ORBI luna")).toEqual([album]);
    expect(filterCatalog(undefined, extra, "azul")).toHaveLength(2);
    expect(filterCatalog([album], [], "sol")).toEqual([]);
  });
});
