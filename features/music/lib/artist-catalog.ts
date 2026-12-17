import type { z } from "zod";
import type { albumPageSchema, artistProfileSchema, artistSchema } from "@/lib/schemas/music";
import type { Song } from "@/types/domain";

export type Artist = z.infer<typeof artistSchema>;
export type Profile = z.infer<typeof artistProfileSchema>;
export type Release = z.infer<typeof albumPageSchema>["album"];
export type AlbumTrack = z.infer<typeof albumPageSchema>["results"][number];
export type Credit = Pick<Artist, "name"> & Partial<Artist>;
export type CreditedSong = Song & { artists?: Artist[] };
export type ArtistAction = (artist: Credit) => void;
export type Collection = "songs" | "albums" | "singles";
export type CatalogView =
  | { type: "profile"; artist: Artist }
  | { type: "collection"; artist: Artist; kind: Collection }
  | { type: "album"; release: Release };

const normalize = (name: string) => name.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");

export function featuredArtist(query: string, artists: Artist[]) {
  const normalized = normalize(query);
  const exact = artists.filter(artist => normalize(artist.name) === normalized);
  return exact.length === 1 ? exact[0] : undefined;
}

export const sectionTitle = {
  songs: "Canciones más escuchadas",
  albums: "Álbumes",
  singles: "Sencillos y EP",
};
