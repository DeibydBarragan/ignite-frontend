import { test, expect } from "./fixtures/auth.fixture";

const artist = { artistId: "UCabcdefghijklmnopqrstuv", name: "Luna" };

for (const compact of [false, true]) {
  test(`siluetas de artistas en ${compact ? "Todo" : "Artistas"} y carga progresiva del perfil`, async ({ authedPage: page }, info) => {
    await page.setViewportSize(compact ? { width: 390, height: 844 } : { width: 1280, height: 800 });
    await page.addInitScript(theme => localStorage.setItem("theme", theme), compact ? "light" : "dark");
    const artists = Promise.withResolvers<void>();
    const profile = Promise.withResolvers<void>();
    const presenting = Promise.withResolvers<void>();
    await page.route("**/api/music/search/artists**", async route => {
      await artists.promise;
      await route.fulfill({ json: { query: "Luna", results: [artist], nextCursor: null } });
    });
    await page.route("**/api/music/artists/**", async route => {
      if (route.request().url().endsWith("/presenting")) {
        await presenting.promise;
        return route.fulfill({ body: "null", contentType: "application/json" });
      }
      await profile.promise;
      await route.fulfill({ json: { artist } });
    });
    await page.goto("/#music");
    await page.getByPlaceholder(/Buscar canción, artista/).click();
    if (!compact) await page.getByRole("radio", { name: "Artistas" }).click();
    await page.getByRole("textbox", { name: compact ? "Reproducir o buscar canción" : "Buscar artistas" }).fill("Luna");
    const loading = (name: string) => page.getByRole("status", { name }).locator(".ignite-shimmer").first();
    await expect(loading("Buscando artistas")).toBeVisible();
    await page.screenshot({ path: info.outputPath("artistas.png") });
    artists.resolve();
    await page.getByRole("button", { name: /Ver perfil de Luna/ }).click();
    await expect(loading("Cargando perfil")).toBeVisible();
    await page.screenshot({ path: info.outputPath("cargando.png") });
    profile.resolve();
    await expect(page.getByRole("searchbox")).toBeVisible();
    await expect(loading("Cargando Presenting")).toBeVisible();
    presenting.resolve();
    await expect(page.getByText(/no tiene música disponible/)).toBeVisible();
  });
}
