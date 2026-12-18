import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures/auth.fixture";

const cover = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><rect width="160" height="100" fill="#22466b"/><circle cx="80" cy="50" r="29" fill="#5399ae"/></svg>'
);
const artist = { artistId: "UCabcdefghijklmnopqrstuv", name: "Luna", image: cover, subtitle: "12 M de oyentes" };
const guest = { ...artist, name: "Sol", artistId: "UCabcdefghijklmnopqrstu1" };
const release = { albumId: "MPREdemo0001", title: "Órbita", kind: "album", artists: [artist], year: 2025, cover };
const single = { ...release, albumId: "MPREdemo0002", title: "Galaxia", kind: "single_ep" };
const title = "Presentando a Luna";
const presenting = {
  id: "RDCLdemo001", title, name: title, thumbnail: cover, cover, uploader: "YouTube Music", author: "YouTube Music",
  url: "https://www.youtube.com/playlist?list=RDCLdemo001", trackCount: 40, source: "youtube",
};
const song = (n: number) => ({
  id: "video" + String(n).padStart(6, "0"), title: "Azul " + n, artist: "Luna y Sol", artists: [artist, guest],
  duration: 180, source: "youtube", albumArt: cover, url: "https://www.youtube.com/watch?v=video" + String(n).padStart(6, "0"),
});
const songs = Array.from({ length: 12 }, (_, i) => song(i + 1));
const preview = {
  artist, description: "Canciones de Luna y sus colaboraciones.",
  songs: { results: songs.slice(0, 5), canExpand: true },
  albums: { results: [release], canExpand: true },
  singles: { results: [single], canExpand: false },
};
const cursor = "x".repeat(24);

async function setup(page: Page) {
  const plays: { query: string; skip?: boolean }[] = [];
  const profiles: string[] = [];
  await page.route("**/api/music/guilds/*/playlist/resolve?**", route =>
    route.fulfill({ json: { success: true, tracks: [song(15)] } }));
  await page.route("**/api/music/search?**", r => r.fulfill({ json: { results: songs } }));
  await page.route("**/api/music/search/artists**", r =>
    r.fulfill({ json: { query: "Luna", results: [artist, guest], nextCursor: null } }));
  await page.route("**/api/music/artists/**", route => {
    const url = new URL(route.request().url());
    const path = url.pathname.split("/").at(-1);
    if (path === "presenting") return route.fulfill({ json: presenting });
    if (path === "songs") return route.fulfill({ json: url.searchParams.has("cursor")
      ? { results: [song(13)], nextCursor: null } : { results: songs, nextCursor: cursor } });
    if (path === "albums") return route.fulfill({ json: { results: [release], nextCursor: null } });
    profiles.push(url.pathname);
    return route.fulfill({ json: path === guest.artistId ? { artist: guest, presenting: null } : preview });
  });
  await page.route("**/api/music/albums/**", route => {
    const more = new URL(route.request().url()).searchParams.has("cursor");
    const tracks = more ? [song(13)] : songs;
    return route.fulfill({ json: {
      album: release, nextCursor: more ? null : cursor,
      results: tracks.map((track, i) => ({
        disc: 1, position: more ? 13 : i + 1, title: track.title, artists: track.artists, song: i === 1 ? null : track,
      })),
    } });
  });
  await page.route("**/api/music/guilds/*/player", r => r.fulfill({ json: {
    hasQueue: true, isPlaying: true, isPaused: false, currentTime: 0, duration: 180,
    volume: 80, repeatMode: "off", autoplay: false, filter: null, currentSong: song(90), queue: [],
  } }));
  await page.route("**/api/music/guilds/*/play", route => {
    plays.push(route.request().postDataJSON());
    return route.fulfill({ json: { success: true, song: song(1), playlist: { name: release.title, count: 12, omitted: 1 } } });
  });
  return { plays, profiles };
}

test("rechazar un álbum por falta de espacio permite reintentar sin reconectar", async ({ authedPage: page }) => {
  const { plays } = await setup(page);
  await page.route("**/api/music/guilds/*/play", route => route.fulfill({
    status: 409, json: { code: "QUEUE_FULL", detail: "No hay espacio para el álbum completo en la cola." },
  }), { times: 1 });
  await search(page);
  await page.getByRole("button", { name: /Ver perfil de Luna/ }).click();
  await page.getByRole("button", { name: /Abrir Órbita/ }).click();
  const play = page.getByRole("button", { name: "Reproducir todo", exact: true });
  await play.click();
  await expect(page.getByText(/No hay espacio para el álbum/)).toBeVisible();
  await expect(play).toBeEnabled();
  await play.click();
  await expect.poll(() => plays.length).toBe(1);
  await expect(page.getByText(/Se omitió una pista/)).toBeVisible();
});

async function search(page: Page) {
  await page.goto("/#music");
  await page.getByPlaceholder(/Buscar canción, artista/i).fill("Luna");
}

for (const mobile of [false, true]) {
  test.describe(mobile ? "Artistas en móvil" : "Artistas en escritorio", () => {
    test.use({ hasTouch: mobile, viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 } });
    test("busca, abre Presenting y vuelve del álbum sin perder posición", async ({ authedPage: page }, info) => {
      await page.addInitScript(theme => localStorage.setItem("theme", theme), mobile ? "light" : "dark");
      const { plays, profiles } = await setup(page);
      await search(page);
      const opener = page.getByRole("button", { name: /Ver perfil de Luna/ });
      await expect(opener).toBeVisible();
      expect(profiles).toEqual([]);
      await opener.focus();
      const initial = await page.evaluate(() => window.scrollY);
      if (mobile) await opener.tap();
      else await opener.press("Enter");
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
      await expect(page.getByRole("article")).toHaveCount(5);
      await expect(page.getByRole("region", { name: "Sencillos y EP" }).getByText("Ver todos")).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: info.outputPath("perfil.png"), fullPage: true });
      await page.getByRole("button", { name: "Ver temas", exact: true }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expect(page.getByRole("dialog").getByText("Azul 15", { exact: true })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      const album = page.getByRole("button", { name: /Abrir Órbita/ });
      await album.scrollIntoViewIfNeeded();
      const before = await page.evaluate(() => window.scrollY);
      await album.click();
      await expect(page.getByText("No disponible", { exact: true })).toBeVisible();
      expect(plays).toHaveLength(0);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect(page.getByText("Azul 13", { exact: true })).toBeVisible();
      await page.screenshot({ path: info.outputPath("album.png"), fullPage: true });
      const row = page.getByRole("listitem").filter({ hasText: "Azul 13" });
      await row.getByRole("button", { name: "Añadir Azul 13 a la cola" }).click();
      await expect.poll(() => plays.length).toBe(1);
      expect(plays[0].query).toContain("video000013");
      await page.getByRole("button", { name: "Reproducir todo", exact: true }).click();
      await expect.poll(() => plays.length).toBe(2);
      expect(plays[1]).toMatchObject({ query: "https://music.youtube.com/browse/" + release.albumId, skip: true });
      await expect(page.getByText(/Se omitió una pista/)).toBeVisible();
      const back = page.getByRole("button", { name: "Volver", exact: true });
      await back.click();
      await expect(album).toBeFocused();
      expect(Math.abs(await page.evaluate(() => window.scrollY) - before)).toBeLessThan(4);
      await back.click();
      await expect(opener).toBeFocused();
      expect(Math.abs(await page.evaluate(() => window.scrollY) - initial)).toBeLessThan(4);
      await expect(page.getByPlaceholder(/Buscar canción, artista/i)).toHaveValue("Luna");
      expect(profiles).toHaveLength(1);
      expect(plays).toHaveLength(2);
    });
  });
}

test("Artistas distingue homónimos, amplía colecciones y enlaza colaboradores sin reproducir", async ({ authedPage: page }) => {
  const { plays } = await setup(page);
  await page.route("**/api/music/search/artists**", r => r.fulfill({ json: {
    query: "Luna", results: [artist, { ...guest, name: "Luna", subtitle: "Otra artista" }], nextCursor: null,
  } }));
  await search(page);
  await page.getByRole("button", { name: "Ver artistas" }).click();
  await expect(page.getByRole("button", { name: /Ver perfil de Luna/ })).toHaveCount(2);
  await page.getByRole("textbox", { name: "Buscar artistas" }).press("Enter");
  await page.getByRole("button", { name: /Ver perfil de Luna, 12/ }).click();
  await page.getByRole("button", { name: "Ver todas" }).click();
  await expect(page.getByRole("article").first()).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.getByRole("article")).toHaveCount(13);
  await page.getByRole("article").last().getByRole("button", { name: "Sol", exact: true }).click();
  await expect(page.getByText(/Este perfil aún/)).toBeVisible();
  expect(plays).toHaveLength(0);
});

test("un error de Presenting no bloquea el álbum y sin voz no modifica la cola", async ({ authedPage: page }) => {
  const { plays } = await setup(page);
  await page.route("**/presenting", route => route.fulfill({ status: 502, json: { code: "PROVIDER_ERROR" } }));
  await page.route("**/voice-status**", route => route.fulfill({ json: { bot: null, user: null, canControl: false } }));
  await search(page);
  await page.getByRole("button", { name: /Ver perfil de Luna/ }).click();
  await expect(page.getByText(/No se pudo consultar Presenting/)).toBeVisible();
  await page.getByRole("button", { name: "Ver todos", exact: true }).click();
  await page.getByRole("button", { name: /Abrir Órbita/ }).click();
  await page.getByRole("button", { name: "Añadir a la cola", exact: true }).click();
  await expect(page.getByText(/Debes estar en un canal de voz/).first()).toBeVisible();
  expect(plays).toHaveLength(0);
});

test("el nombre sin ID abre Artistas y la segunda página conserva la primera", async ({ authedPage: page }) => {
  const { plays } = await setup(page);
  await page.route("**/api/music/search?**", r => r.fulfill({ json: {
    results: [{ ...song(1), artists: undefined, artist: "Sol" }],
  } }));
  await page.route("**/api/music/search/artists**", r => {
    const url = new URL(r.request().url());
    const more = url.searchParams.has("cursor");
    const results = Array.from({ length: more ? 1 : 12 }, (_, i) => ({
      ...artist, name: "Sol " + (more ? 13 : i + 1), artistId: "UC" + String(more ? 13 : i + 1).padStart(22, "0"),
    }));
    return r.fulfill({ json: { query: "Sol", results, nextCursor: more ? null : cursor } });
  });
  await search(page);
  await page.getByRole("article").getByRole("button", { name: "Sol", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Buscar artistas" })).toHaveValue("Sol");
  const artists = page.getByRole("button", { name: /Ver perfil de Sol/ });
  await expect(artists.first()).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(artists).toHaveCount(13);
  expect(plays).toHaveLength(0);
});

test("un bot anterior conserva la búsqueda sin perfiles ni cursores y no registra los términos", async ({ authedPage: page }) => {
  await page.route("**/api/music/search/artists**", r => r.fulfill({ status: 404, json: { error: "Ruta ausente" } }));
  await page.route("**/api/music/search?**", r => r.fulfill({ json: { results: [song(1)] } }));
  await search(page);
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("radio", { name: "Artistas" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cargar más" })).toHaveCount(0);
  const stats = await page.evaluate(() => sessionStorage.getItem("ignite_v2_discovery_stats"));
  expect(stats).toBeTruthy();
  expect(stats).not.toContain("Luna");
  expect(stats).not.toContain("cursor");
});

test("un resultado vacío muestra el final sin solicitar otra página", async ({ authedPage: page }) => {
  let calls = 0;
  await page.route("**/api/music/search/artists**", r => {
    calls++;
    return r.fulfill({ json: { query: "Luna", results: [], nextCursor: null } });
  });
  await page.goto("/#music");
  await page.getByPlaceholder(/Buscar canción, artista/i).click();
  await page.getByRole("radio", { name: "Artistas" }).click();
  await page.getByRole("textbox", { name: "Buscar artistas" }).fill("Luna");
  await expect(page.getByText(/Sin artistas para/)).toBeVisible();
  expect(calls).toBe(1);
});

test("busca también en páginas posteriores y conserva la consulta al volver", async ({ authedPage: page }) => {
  await setup(page);
  await search(page);
  await page.getByRole("button", { name: /Ver perfil de Luna/ }).click();
  const field = page.getByRole("searchbox", { name: /catálogo de Luna/ });
  await field.fill("azul 13");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("article")).toContainText("Azul 13");
  await field.fill("orbita");
  const album = page.getByRole("button", { name: /Abrir Órbita/ });
  await album.click();
  await page.getByRole("button", { name: "Volver", exact: true }).click();
  await expect(field).toHaveValue("orbita");
  await expect(album).toBeFocused();
  await field.fill("inexistente");
  await expect(page.getByText(/Sin resultados para/)).toBeVisible();
  await field.press("Escape");
  await expect(field).toHaveValue("");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});
