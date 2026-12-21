import { test, expect } from "./fixtures/auth.fixture";
import { MOCK_SONGS } from "./fixtures/mock-data";
import type { Page } from "@playwright/test";

const songs = Array.from({ length: 1000 }, (_, i) => ({
  song_id: String(i), artist: "Ignite", title: "Tema " + String(i + 1).padStart(4, "0"),
  duration: 200, source: "youtube", album_art: "/favicon.ico",
  url: "https://www.youtube.com/watch?v=" + String(i).padStart(11, "0"),
}));

async function library(page: Page) {
  await page.route("**/rest/v1/user_favorites**", async route => {
    const params = new URL(route.request().url()).searchParams;
    const from = Number(params.get("offset"));
    const limit = Number(params.get("limit"));
    const source = params.get("order")?.startsWith("title.desc") ? [...songs].reverse() : songs;
    const data = source.slice(from, from + limit);
    await route.fulfill({
      json: data, headers: { "access-control-expose-headers": "Content-Range",
        "content-range": `${from}-${from + data.length - 1}/1000` },
    });
  });
}

for (const theme of ["light", "dark"]) {
  test("biblioteca paginada con 1.000 canciones en tema " + theme, async ({ authedPage: page }) => {
    await page.addInitScript(t => localStorage.setItem("theme", t), theme);
    await library(page);
    await page.goto("/#music");
    await page.getByRole("button", { name: /Mis favoritos.*1000/ }).click();
    const cards = page.getByRole("article");
    await expect(cards).toHaveCount(48);
    await page.getByRole("button", { name: "Vista de lista" }).click();
    await page.getByRole("button", { name: "Modo compacto" }).click();
    await expect(page.getByRole("button", { name: "Modo compacto" })).toHaveAttribute("aria-pressed", "true");
    await page.mouse.wheel(0, 9000);
    await expect(cards).toHaveCount(96);
    await page.getByTitle("Ordenar favoritos").click();
    await page.getByText("Nombre Z–A", { exact: true }).click();
    await expect(cards.first()).toHaveAttribute("aria-label", /Tema 1000/);
    await page.reload();
    await expect(page.getByRole("button", { name: "Modo compacto" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Vista de lista" })).toHaveAttribute("aria-pressed", "true");
    await expect(cards.first()).toHaveAttribute("aria-label", /Tema 1000/);
    await page.screenshot({ path: `test-results/library-${theme}.png` });
    const nav = page.getByRole("group", {name: "Secciones de música"});
    const buttons = nav.getByRole("button");
    await expect(buttons).toHaveCount(5);
    await expect(nav.getByRole("button", {pressed: true})).toHaveAccessibleName("Mis favoritos 1000");
    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const compact = await page.getByRole("button", { name: "Modo compacto" }).boundingBox();
      expect(compact?.width).toBeGreaterThanOrEqual(44);
      expect(compact?.height).toBeGreaterThanOrEqual(44);
      expect(await buttons.evaluateAll(items => items.every(button => {
        const rect = button.getBoundingClientRect();
        return rect.left >= 0 && rect.right <= innerWidth && rect.height >= 44 &&
          button.scrollWidth <= button.clientWidth;
      }))).toBe(true);
    }
    await buttons.first().focus();
    await page.keyboard.press("ArrowLeft");
    await expect(buttons.last()).toBeFocused();
    await page.keyboard.press("Home");
    await expect(buttons.first()).toBeFocused();
    await page.keyboard.press("End");
    await expect(buttons.last()).toBeFocused();
    await buttons.last().blur();
    await expect(page.getByTitle("Ordenar favoritos")).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.screenshot({ path: `test-results/library-mobile-${theme}.png` });
    await page.getByRole("button", { name: "Vista de cuadrícula" }).click();
    await expect(cards.first()).toHaveAttribute("aria-label", /Tema 1000/);
  });
}

test("bot apagado, playlist guardada y cambio de túnel sin perder la búsqueda", async ({ authedPage: page }) => {
  let online = false;
  let resolves = 0;
  await page.route("**/rest/v1/song_plays**", route => route.fulfill({ json: [{ ...songs[99], played_at: "2026-01-02" }] }));
  await library(page);
  await page.route("**/api/music/health", route => online ? route.fallback() :
    route.fulfill({ status: 503, json: { code: "TUNNEL_DOWN" } }));
  await page.route("**/api/music/**/playlist/resolve**", route => { resolves++; return route.abort(); });
  await page.route("**/rest/v1/user_playlists**", route => route.fulfill({ json: [{
    id: "pl-test", user_id: "123456789012345678", name: "Guardada", source: "youtube",
    url: "https://youtube.com/playlist?list=test", tracks: [MOCK_SONGS[0]],
    synced_at: "2026-01-01T00:00:00Z", created_at: "2026-01-01T00:00:00Z",
  }] }));
  await page.goto("/#music");
  await expect(page.getByText("El túnel de música no responde.")).toBeVisible();
  await page.getByRole("button", { name: /^Top canciones/ }).click();
  await expect(page.getByText("Tema 0100", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Mis favoritos/ }).click();
  await expect(page.getByRole("button", { name: "Reproducir todos mis favoritos" })).toBeDisabled();
  await page.getByRole("button", { name: /^Playlists/ }).click();
  await page.getByText("Guardada", { exact: true }).first().click();
  await expect(page.getByText(/Mostrando última versión/)).toBeVisible();
  expect(resolves).toBe(0);
  await page.keyboard.press("Escape");
  const input = page.getByRole("textbox", { name: "Buscar playlists" });
  await input.fill("dr");
  online = true;
  await page.getByRole("button", { name: /Reintentar conexión/ }).click();
  await expect(page.getByText("Servidor Principal Test").first()).toBeVisible();
  await expect(input).toHaveValue("dr");
});

test("las playlists también continúan después de las primeras 50", async ({ authedPage: page }) => {
  const rows = Array.from({ length: 68 }, (_, i) => ({
    id: "pl-" + i, name: "Lista " + i, source: "youtube",
    url: "https://youtube.com/playlist?list=" + i, tracks: [],
  }));
  await page.route("**/rest/v1/user_playlists**", route => {
    const params = new URL(route.request().url()).searchParams;
    const from = Number(params.get("offset"));
    return route.fulfill({ json: rows.slice(from, from + Number(params.get("limit"))) });
  });
  await page.goto("/#music");
  await page.getByRole("button", { name: /^Playlists/ }).click();
  await expect(page.getByText("Lista 47", { exact: true })).toBeVisible();
  await page.getByText("Lista 47", { exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByText("Lista 67", { exact: true })).toBeVisible();
  await expect(page.getByText("Lista 0", { exact: true })).toHaveCount(1);
});

test("recorre todas las páginas, permite reintentar y ordena por historial", async ({ authedPage: page }) => {
  test.setTimeout(100000);
  let fail = true;
  await library(page);
  await page.route("**/rest/v1/user_favorites**", route => {
    const params = new URL(route.request().url()).searchParams;
    if (params.get("offset") === "48" && fail) {
      fail = false;
      return route.fulfill({ status: 400, json: { message: "Fallo de prueba" } });
    }
    return route.fallback();
  });
  await page.route("**/rest/v1/song_plays**", route => route.fulfill({ json: [songs[500], songs[500], songs[0]] }));
  await page.goto("/#music");
  await page.getByRole("button", { name: /Mis favoritos.*1000/ }).click();
  await page.getByRole("button", { name: "Vista de lista" }).click();
  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(48);
  await page.mouse.wheel(0, 9000);
  await page.getByRole("button", { name: "Reintentar", exact: true }).click();
  for (let loaded = 96; loaded < 1000; loaded += 48) {
    await expect(cards).toHaveCount(loaded);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  }
  await expect(cards).toHaveCount(1000, { timeout: 15000 });
  await expect(cards.last()).toHaveAttribute("aria-label", /Tema 1000/);
  await page.getByTitle("Ordenar favoritos").click();
  await page.getByText("Más reproducidas", { exact: true }).click();
  await expect(cards.first()).toHaveAttribute("aria-label", /Tema 0501/);
});
