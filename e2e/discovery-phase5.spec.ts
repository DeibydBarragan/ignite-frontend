import { expect, test } from "./fixtures/auth.fixture";
import { MOCK_SONGS } from "./fixtures/mock-data";

const song = (i: number) => ({
  ...MOCK_SONGS[0], id: "song" + i, title: "Pista " + i, artist: "Luna",
  url: "https://www.youtube.com/watch?v=video" + String(i).padStart(6, "0"),
});
const artist = { name: "Luna", artistId: "UCabcdefghijklmnopqrstuv" };
const guest = { name: "Sol", artistId: "UCabcdefghijklmnopqrstu1" };
const album = { title: "Órbita", albumId: "MPREdemo0001", year: 2025, artists: [artist], kind: "album" };
const single = { ...album, title: "Marea", albumId: "MPREdemo0002", kind: "single_ep" };

for (const theme of ["light", "dark"]) {
  test("radio desde el menú, guardado y radio de playlist en " + theme, async ({authedPage: page}, info) => {
    test.setTimeout(60000);
    if (theme === "dark") await page.setViewportSize({width: 390, height: 830});
    await page.addInitScript(t => localStorage.setItem("theme", t), theme);
    const writes: {payload: {value: {tracks: unknown[]}}}[] = [];
    const calls: string[] = [];
    const plays: {query: string; skip?: boolean}[] = [];
    await page.route("**/api/music/guilds/*/play", route => {
      plays.push(route.request().postDataJSON());
      return route.fulfill({json:{success:true,song:song(plays.length + 1)}});
    });
    await page.route("**/rest/v1/favorite_playlists**", async route => {
      if (route.request().method() === "POST") writes.push(route.request().postDataJSON());
      await route.fulfill({json: writes});
    });
    await page.route("**/api/music/search?**", r => r.fulfill({json: {results: [song(1)]}}));
    await page.route("**/api/music/search/artists**", r => r.fulfill({json: {query:"Luna", results:[], nextCursor:null}}));
    await page.route("**/api/music/playlists/mix/*", r => {
      const id = r.request().url().split("/").at(-1)!;
      calls.push(id);
      const tracks = id.endsWith("1") ? [1,2,2,3,4,5] : [2,5,6,7,7];
      return r.fulfill({json: { tracks: tracks.map(song) }});
    });
    await page.goto("/#music");
    await page.getByPlaceholder(/Buscar canción, artista/i).fill("luna");
    const button = (name: string) => page.getByRole("button", {name, exact: true});
    await button("Más opciones de Pista 1").click();
    await button("Radio de canción").click();
    await expect(page.getByRole("article")).toHaveCount(4);
    await button("Guardar como playlist").click();
    await page.getByLabel("Nombre de la nueva playlist").fill("Noche");
    await button("Crear").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(writes[0].payload.value.tracks).toHaveLength(4);
    await button("Desde playlist").click();
    await page.getByRole("dialog").getByRole("button", { name: /Noche/ }).click();
    await expect(page.getByRole("article")).toHaveCount(2);
    await expect(page.getByRole("region", {name:"Emisora actual"}).getByText("Noche")).toBeVisible();
    await expect(button("Guardar como playlist")).toBeEnabled();
    await page.screenshot({path:info.outputPath("radio.png")});
    expect(calls.sort()).toEqual(["video000001","video000002","video000004","video000005"]);
    await expect(page.getByRole("article").first()).toContainText("Pista 6");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await button("En vivo").click();
    await expect(button("En vivo")).toHaveAttribute("aria-pressed","true");
    await button("Desde canción").click();
    await page.getByLabel("Buscar canción base").fill("luna");
    await page.getByRole("dialog").getByRole("button",{name:/Pista 1/}).click();
    await expect(page.getByRole("article")).toHaveCount(4);
    expect(plays).toEqual([]);
    await button("Reproducir radio").click();
    await expect.poll(() => plays.length).toBe(4);
    expect(plays.map(p => p.query)).toEqual([2,3,4,5].map(i => song(i).url));
    expect(plays.filter(p => p.skip)).toEqual([plays[0]]);
  });
}

test("artistas relacionados, lanzamientos del mismo año y discografía bajo demanda", async ({authedPage: page}) => {
  let requests = 0;
  await page.route("**/api/music/search/artists**", r => r.fulfill({json: {query:"Luna", results:[artist], nextCursor:null}}));
  await page.route("**/api/music/artists/**", r => {
    const path = new URL(r.request().url()).pathname;
    if (path.endsWith("/albums")) {
      requests++;
      return r.fulfill({json: {results:[album,{...album,title:"Faro",albumId:"MPREdemo0003",year:2022}], nextCursor:null}});
    }
    return r.fulfill({json: path.endsWith(guest.artistId) ? {artist:guest, presenting:null} : {
      artist, presenting:null, related:[guest], albums:{results:[album],canExpand:true}, singles:{results:[single],canExpand:false},
      songs:{results:[{...song(1),artists:[artist,guest]}, song(2)],canExpand:false},
    }});
  });
  await page.goto("/#music");
  await page.getByPlaceholder(/Buscar canción, artista/i).fill("Luna");
  await page.getByRole("button", { name: /Ver perfil de Luna/ }).click();
  await expect(page.getByRole("heading",{name:"Lanzamientos de 2025"})).toBeVisible();
  await expect(page.getByRole("button",{name:/Ver lanzamiento /})).toHaveCount(2);
  await page.getByRole("button",{name:/Colaboraciones/}).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  expect(requests).toBe(0);
  await page.getByRole("button",{name:"Discografía completa"}).click();
  await expect(page.getByRole("button",{name:/Abrir Faro/})).toBeVisible();
  await expect(page.getByRole("button",{name:/Abrir Órbita/})).toHaveCount(1);
  await page.getByRole("button",{name:"Ver perfil de Sol"}).click();
  await expect(page.getByRole("heading",{name:"Sol",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Volver",exact:true}).click();
  await expect(page.getByRole("button",{name:/Abrir Faro/})).toBeVisible();
});

test("dictado editable, corrección reversible y ninguna reproducción implícita", async ({authedPage: page}) => {
  await page.addInitScript(() => {
    class MockMic {
      onresult?: (e: unknown) => void;
      start() { this.onresult?.({results:[{isFinal:true,0:{transcript:"bad"}}]}); }
      abort() {}
    }
    Object.defineProperty(window,"SpeechRecognition",{value: MockMic});
  });
  const searches: string[] = [];
  let plays = 0;
  await page.route("**/api/music/guilds/*/play", r => { plays++; return r.fulfill({json:{success:true}}); });
  await page.route("**/api/music/search/suggest?**", r => r.fulfill({json:{suggestions:["bad bunny"]}}));
  await page.route("**/api/music/search?**", r => {
    searches.push(new URL(r.request().url()).searchParams.get("q")!);
    return r.fulfill({json:{results:[song(1)]}});
  });
  await page.goto("/#music");
  await page.getByRole("button",{name:"Buscar por voz"}).click();
  const input = page.getByLabel("Texto de la búsqueda");
  await expect(input).toHaveValue("bad");
  await input.fill("bad buny");
  expect(searches).toEqual([]);
  await input.press("Enter");
  await expect(page.getByText(/Mostrando resultados para/)).toBeVisible();
  await expect.poll(() => searches.at(-1)).toBe("Bad Bunny");
  await page.getByRole("button",{name:/Buscar en su lugar/}).click();
  await expect.poll(() => searches.at(-1)).toBe("bad buny");
  expect(plays).toBe(0);
});

test("el navegador sin dictado mantiene la entrada por texto", async ({authedPage: page}) => {
  await page.addInitScript(() => {
    for (const key of ["SpeechRecognition","webkitSpeechRecognition"]) Object.defineProperty(window,key,{value:undefined});
  });
  await page.goto("/#music");
  await page.getByRole("button",{name:"Buscar por voz"}).click();
  await expect(page.getByText(/no admite el reconocimiento/)).toBeVisible();
  await page.getByLabel("Texto de la búsqueda").fill("Luna");
  await page.getByRole("dialog").getByRole("button",{name:"Buscar",exact:true}).click();
  await expect(page.getByPlaceholder(/Buscar canción, artista/i)).toHaveValue("Luna");
});
