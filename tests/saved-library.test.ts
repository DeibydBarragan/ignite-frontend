import { expect, it } from "vitest";
import { appendTracks, matchesBookmark, matchesLibrary, playlistKey, savedKey, savedSchema, selectRange } from "@/lib/saved-library";
import { MOCK_SONGS } from "../e2e/fixtures/mock-data";

it("identifica la misma playlist sin depender de la página de origen", () => {
  expect(playlistKey("https://music.youtube.com/playlist?list=ABC")).toBe(playlistKey("https://www.youtube.com/watch?v=xyz&list=ABC"));
  expect(playlistKey("https://open.spotify.com/playlist/ABC?si=z")).toBe("sp:ABC");
  expect(playlistKey("https://notyoutube.com/?list=ABC")).not.toBe("yt:ABC");
  expect(playlistKey("ignite:privada")).toBe("ignite:privada");
});

it("busca en títulos y créditos sin exigir tildes ni el orden original", () => {
  const entry = savedSchema.parse({kind:"album", value: {
    albumId:"MPREdemo0001", kind:"album", title:"Órbita", artists:[{name:"Luna", artistId:"UCabcdefghijklmnopqrstuv"}],
  }});
  expect(entry.kind === "album" && matchesBookmark(entry, " luna ORBI ")).toBe(true);
  expect(savedKey(entry)).toBe("album:MPREdemo0001");
  expect(matchesLibrary("sol mar", "Sol de invierno")).toBe(false);
  expect(savedSchema.safeParse({kind:"preferences", value:{order:"roto"}}).success).toBe(false);
});

it("selecciona por rango en los dos sentidos sin borrar selecciones previas", () => {
  const songs = [0,1,2,3].map(i => ({...MOCK_SONGS[0], id:String(i), url:"url-" + i}));
  const only = selectRange(songs, new Set(), "3");
  const range = selectRange(songs, only, "0", "2");
  expect([...range]).toEqual(["3","0","1","2"]);
  expect([...selectRange(songs, range, "1")]).toEqual(["3","0","2"]);
  expect([...selectRange(songs, new Set(), "3", "1")]).toEqual(["1","2","3"]);
  expect(appendTracks([songs[0]], [...songs, songs[2]])).toEqual(songs);
});
