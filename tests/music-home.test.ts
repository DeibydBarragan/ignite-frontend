import { expect, it } from "vitest";
import { defaultLayout, greeting, groupHistory, homeLists, layoutSchema, moveSection } from "@/lib/music-home";
import { preferences, playlistKey } from "@/lib/saved-library";
import { MOCK_SONGS } from "../e2e/fixtures/mock-data";

it("ordena secciones, evita duplicados y conserva las otras preferencias ante un inicio inválido", () => {
  const layout = moveSection(defaultLayout, 3, 0);
  expect(layout[0].id).toBe("popular");
  expect(defaultLayout[0].id).toBe("recent");
  expect(moveSection(layout, 1, -1)).toBe(layout);
  expect(layoutSchema.safeParse([...layout.slice(1), layout[1]]).success).toBe(false);
  expect(layoutSchema.safeParse(layout.map(row => ({...row, visible:false}))).success).toBe(false);
  expect(preferences.parse({order:"old",view:"list",compact:true,home:[]}).home).toBeUndefined();
  expect([5,6,12,19].map(greeting)).toEqual(["Buenas noches","Buenos días","Buenas tardes","Buenas noches"]);
});

it("conserva el orden reciente y cuenta solicitudes por artista sin atribuir minutos", () => {
  const row = (id: string, artist: string, artistKey?: string) => ({
    id, artistKey, song: {...MOCK_SONGS[0], artist, id, url:"https://youtube.com/watch?v=" + id},
  });
  const grouped = groupHistory([row("a","Mar - Topic"),row("b","mar"),row("a","Mar"),
    row("c","Mar","youtube:1"),row("d","Mar","youtube:2"),row("e","Desconocido")]);
  expect(grouped.recent.map(s => s.id)).toEqual(["a","b","c","d","e"]);
  expect(grouped.artists.map(a => a.count)).toEqual([3,1,1]);
  expect(grouped.artists[0].songs.map(s => s.id)).toEqual(["a","b"]);
  expect(groupHistory([])).toEqual({artists:[],recent:[]});
});

it("evita duplicados de playlists y prioriza la última abierta si todavía existe", () => {
  const list = {id:"a", name:"Uno", cover:"", source:"youtube" as const, tracks:[], url:"https://youtube.com/playlist?list=A"};
  const manual = {...list,id:"b",url:"ignite:b"};
  const saved = {...list,url:"https://music.youtube.com/playlist?list=A"};
  expect(homeLists([list],[saved,manual],playlistKey,"ignite:b")).toEqual([manual,list]);
  expect(homeLists([list],[],playlistKey,"ignite:b")).toEqual([list]);
});
