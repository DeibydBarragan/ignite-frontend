import { expect, test } from "./fixtures/auth.fixture";
import type { Page } from "@playwright/test";

const artist = { artistId: "UCabcdefghijklmnopqrstuv", name: "Luna" };
const release = { albumId: "MPREdemo0001", title: "Órbita", kind: "album", artists: [artist] };
const url = "https://www.youtube.com/playlist?list=RDCLdemo001";
const cover = "https://i.ytimg.com/vi/video000001/default.jpg";
const presenting = { id: "RDCLdemo001", name: "Presentando", title: "Presentando", thumbnail: cover,
  cover, source: "youtube", trackCount: 2, url, author: "Luna", uploader: "Luna" };

async function setup(page: Page) {
  const data = new Map<string, { item_key: string; payload: unknown }>();
  const songs = Array.from({length: 55}, (_, i) => ({
    song_id: "video" + String(i).padStart(6, "0"), title: "Tema " + (i + 1), artist: "Mar", duration: 222,
    album_art: "/favicon.ico", source: "youtube", url: "https://www.youtube.com/watch?v=video" + String(i).padStart(6, "0"),
  }));
  const deleted: string[] = [];
  await page.route(/\/rest\/v1\/(favorite_\w+|user_preferences)/, async route => {
    const req = route.request();
    const u = new URL(req.url());
    const kind = u.pathname.endsWith("user_preferences") ? "preferences" : u.pathname.split("/").at(-1)?.slice(9,-1);
    if (req.method() === "POST") {
      const row = req.postDataJSON();
      data.set(row.item_key, row);
    } else if (req.method() === "DELETE") data.delete(u.searchParams.get("item_key")!.slice(3));
    await route.fulfill({ json: Array.from(data.values()).filter(row => row.item_key.startsWith(kind + ":")) });
  });
  await page.route("**/rest/v1/user_favorites**", async route => {
    const params = new URL(route.request().url()).searchParams;
    if (route.request().method() === "DELETE") {
      deleted.push(params.get("url")!);
      return route.fulfill({ json: [] });
    }
    const from = Number(params.get("offset"));
    const rows = songs.slice(from, from + Number(params.get("limit")));
    await route.fulfill({ json: rows, headers: { "access-control-expose-headers": "Content-Range",
      "content-range": `${from}-${from + rows.length - 1}/55` } });
  });
  await page.route("**/api/music/search/artists**", r =>
    r.fulfill({ json: { query: "Luna", results: [artist], nextCursor: null } }));
  await page.route("**/api/music/artists/**", r => r.fulfill({json: {
    artist, albums: { results: [release], canExpand: false }, presenting,
  }}));
  await page.route("**/api/music/albums/**", r => r.fulfill({json: {album: release, results: [], nextCursor: null}}));
  await page.goto("/#music");
  return { data, deleted };
}

test("guardar artistas, álbumes y playlists no modifica las canciones", async ({ authedPage: page }) => {
  const {data, deleted} = await setup(page);
  const button = (name: string | RegExp) => page.getByRole("button", { name });
  await page.getByPlaceholder(/Buscar canción, artista/i).fill("Luna");
  await button(/Ver perfil de Luna/).click();
  await button("Guardar artista en favoritos").click();
  await button("Guardar playlist Presentando en favoritos").click();
  await button("Confirmar y guardar").click();
  await button(/Abrir Órbita/).click();
  await button("Guardar álbum en favoritos").click();
  await expect.poll(() => data.size).toBe(3);
  await page.getByPlaceholder(/Buscar canción, artista/i).fill("");
  await button(/Mis favoritos.*55/).click();
  await page.reload();
  const query = page.getByPlaceholder("Buscar en mi biblioteca");
  await query.fill("orbita");
  await button(/Órbita Luna/).click();
  await expect(page.getByRole("heading", {name: "Órbita"})).toBeVisible();
  await button("Volver").click();
  await query.fill("");
  await button("Quitar playlist de favoritos").click();
  await expect.poll(() => data.size).toBe(2);
  await button(/Luna Artista/).click();
  await expect(button("Quitar artista de favoritos")).toBeVisible();
  expect(deleted).toEqual([]);
});

test("selección por rango, playlist personal, búsqueda completa y preferencias", async ({ authedPage: page }) => {
  const {data, deleted} = await setup(page);
  await page.getByRole("button", {name: /Mis favoritos.*55/}).click();
  const cards = page.getByRole("article");
  await cards.first().click({button: "right"});
  await expect(page.getByRole("button", {name: "Copiar enlace"})).toBeVisible();
  await page.keyboard.press("Escape");
  await cards.first().click({modifiers: ["Control"]});
  await page.getByRole("button", {name: "Seleccionar Tema 3", exact: true}).click({modifiers:["Shift"]});
  await expect(page.getByText("3 seleccionadas")).toBeVisible();
  await page.getByRole("button", {name: "Añadir a playlist"}).click();
  await page.getByPlaceholder("Nueva playlist").fill("Viaje");
  await page.getByRole("button", {name: "Crear", exact: true}).click();
  await page.getByRole("button", {name: /Viaje Personal/}).click();
  await expect(page.getByRole("dialog").getByRole("article")).toHaveCount(3);
  await page.keyboard.press("Escape");
  await page.getByRole("button", {name: "Vista de lista"}).click();
  await expect.poll(() => data.has("preferences:library")).toBe(true);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("button", {name: /Mis favoritos.*55/}).click();
  await expect(page.getByRole("button", {name: "Vista de lista"})).toHaveAttribute("aria-pressed", "true");
  await page.getByPlaceholder("Buscar en mi biblioteca").fill("Tema 55");
  await expect(cards).toHaveCount(1);
  await cards.first().click({modifiers:["Control"]});
  await page.getByRole("button", {name: "Quitar", exact: true}).click();
  expect(deleted).toHaveLength(0);
  await page.getByRole("dialog").getByRole("button", {name: "Quitar de favoritos"}).click();
  await expect.poll(() => deleted[0]).toContain("video000054");
});

test("la búsqueda global conserva la colección, el filtro y la selección", async ({ authedPage: page }) => {
  await page.setViewportSize({width: 360, height: 810});
  await setup(page);
  await page.getByRole("button", {name: /Mis favoritos.*55/}).click();
  await page.getByRole("button", {name: "Filtrar biblioteca por Canciones"}).click();
  await page.getByRole("button", {name: "Vista de lista"}).click();
  const row = page.getByRole("article").first();
  await expect(row.getByRole("button", {name: /a continuación/})).toHaveCount(0);
  await expect(row.getByRole("button", {name: /Añadir .* a la cola/})).toBeVisible();
  await row.getByRole("button", {name: /Más opciones/}).click();
  await expect(page.getByRole("dialog").getByText("Reproducir a continuación")).toBeVisible();
  await page.keyboard.press("Escape");
  const filter = page.getByPlaceholder("Buscar en mi biblioteca");
  await filter.fill("Tema 55");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("button", {name: "Seleccionar canciones", exact:true}).click();
  await page.getByRole("button", {name: "Seleccionar Tema 55"}).click();
  await expect(page.getByRole("button", {name: "Vista de lista"})).toHaveCount(0);
  const input = page.getByPlaceholder(/Buscar canción, artista/);
  await input.fill("Una búsqueda en todo Ignite");
  await expect(page.getByText(/Resultados para/).first()).toBeVisible();
  await expect(filter).toBeHidden();
  await expect(page.locator("#music-catalog-top")).toHaveCount(1);
  await expect(page.getByRole("button", {name:"Encolar", exact:true})).toBeVisible();
  await expect(page.getByText(/Buscando en YouTube…/)).toBeHidden();
  await page.screenshot({path:"test-results/search-phase2.png"});
  await input.press("Escape");
  await expect(filter).toHaveValue("Tema 55");
  await expect(page.getByText("1 seleccionada")).toBeVisible();
  await input.click();
  await page.getByRole("button", {name:"Cancelar",exact:true}).click();
  await expect(page.getByRole("button", {name:"Vista de lista"})).toHaveAttribute("aria-pressed","true");
  await filter.fill("zzzzzzzz");
  await page.getByRole("button", {name:"Borrar filtro"}).click();
  await expect(filter).toHaveValue("");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test.describe("Selección táctil", () => {
  test.use({ hasTouch: true, viewport: {width: 390, height: 844} });
  test("mantener pulsado selecciona sin reproducir y la cola conserva el orden", async ({authedPage: page}) => {
    const queued: string[] = [];
    await page.route("**/api/music/guilds/*/play", async route => {
      queued.push(route.request().postDataJSON().query);
      await route.fulfill({json: {success: true}});
    });
    await setup(page);
    await page.getByRole("button", {name: /Mis favoritos.*55/}).tap();
    const first = page.getByRole("article").first();
    await first.dispatchEvent("pointerdown", {pointerType:"touch"});
    await expect(page.getByText("1 seleccionada")).toBeVisible();
    await page.getByRole("button", {name: "Seleccionar Tema 2", exact: true}).tap();
    await expect(page.getByText("2 seleccionadas")).toBeVisible();
    expect(queued).toEqual([]);
    await page.getByRole("button", {name: "Encolar", exact:true}).tap();
    await expect.poll(() => queued).toEqual([expect.stringContaining("video000000"), expect.stringContaining("video000001")]);
  });
});
