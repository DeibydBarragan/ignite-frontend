import { describe, expect, it } from "vitest";
import { MOCK_SONGS } from "../e2e/fixtures/mock-data";
import { appendTracks, savedSchema } from "@/lib/saved-library";
import { applySync, externalPlaylist, moveTrack, personalList, songKey, syncChanges, uniqueTracks } from "@/lib/playlist-studio";
import { rankMix } from "@/lib/playlist-mix";

const [a,b] = MOCK_SONGS;
const c = { ...a, id: "extra", title: "C", url: "https://youtu.be/12345678901" };
const d = { ...b, id: "other", title: "D", artist: "Mer", url: "https://youtu.be/12345678902" };
const options = { count: 3, variety: 0, official: true, unique: true, sameArtist: false };

describe("Estudio de playlists", () => {
  it("admite listas vacías y conserva los campos de edición tras recargar", () => {
    const value = personalList(" Hola ", [], " Mi lista ");
    value.share = { mode: "link", token: crypto.randomUUID() };
    const row = { kind:"playlist", value };
    expect(savedSchema.parse(row)).toEqual(row);
    expect(value.description).toBe("Mi lista");
    expect(value.name).toBe("Hola");
  });
  it("normaliza enlaces y preserva el orden", () => {
    const alias = { ...c, url:"https://music.youtube.com/watch?v=12345678901&list=otro" };
    expect(appendTracks([a,c], [alias,b,b])).toEqual([a,c,b]);
    expect(uniqueTracks([c,alias,b])).toEqual([c,b]);
    const tracks = [a,b,c];
    expect(moveTrack(tracks, 0, 2)).toEqual([b,c,a]);
    expect(moveTrack(tracks, 1, -1)).toBe(tracks);
    expect(tracks).toEqual([a,b,c]);
  });
  it("solo admite enlaces de playlist de los proveedores soportados", () => {
    expect(externalPlaylist("https://music.youtube.com/watch?v=foo&list=ID")).toBe("https://www.youtube.com/playlist?list=ID");
    expect(externalPlaylist("https://open.spotify.com/intl-es/playlist/23?si=abc")).toBe("https://open.spotify.com/playlist/23");
    expect(externalPlaylist("https://youtube.com.example/playlist?list=abc")).toBe("");
    expect(externalPlaylist("https://youtube.com/watch?v=foo")).toBe("");
  });
  it("una sincronización respeta altas, bajas y orden locales sin duplicados", () => {
    const list = personalList("Lista", [c,a]);
    list.sync = { url:"https://youtube.com/playlist?list=id", baseline:[a,b].map(songKey), checked:"ayer" };
    const diff = syncChanges(list, [b,d,d], false);
    expect(diff.added).toEqual([d]);
    expect(diff.removed).toEqual([a]);
    const merged = applySync(list, diff, false);
    expect(merged.tracks).toEqual([c,a,d]);
    expect(syncChanges(merged,[b,d],false).added).toEqual([]);
    expect(applySync(list,diff,true).tracks).toEqual([c,d]);
    expect(list.tracks).toEqual([c,a]);
    const partial = syncChanges(list,[d],true);
    expect(partial.removed).toEqual([]);
    expect(partial.baseline).toContain(songKey(b));
  });
  it("genera desde la semilla, excluye directos y distingue versiones y artistas", () => {
    const alternative = { ...d, artist:b.artist, title:b.title + " (Official Audio)" };
    expect(rankMix(a,[a,c,b,alternative],options)).toEqual([a,alternative]);
    expect(rankMix(a,[c,b,alternative],{...options, unique:false})).toEqual([a,alternative,b]);
    expect(rankMix(a,[c,b,{...d,isLive:true}],{...options,sameArtist:true})).toEqual([a,c,b]);
    expect(rankMix(a,[c,b],{...options,sameArtist:true,variety:100})).toEqual([a,b,c]);
    expect(rankMix(a,[b,alternative],{...options,official:false})).toEqual([a,b]);
  });
});
