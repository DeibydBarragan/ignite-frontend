import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures/auth.fixture";

const cover = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><rect width="160" height="100" fill="#22466b"/><circle cx="80" cy="50" r="29" fill="#5399ae"/></svg>'
);
const cursor = (page: number) => String(page).padStart(24, "0");
function batch(page: number, playlist = false, total = 3) {
  const results = Array.from({ length: 12 }, (_, index) => {
    const n = page * 12 + index + 1;
    const title = "Luna " + n;
    return playlist
      ? { id: "PL" + n, title, name: title, author: "Sol", uploader: "Sol", thumbnail: cover, cover,
          url: "https://www.youtube.com/playlist?list=PL" + n, source: "youtube", trackCount: 10 }
      : { id: "id" + n, title, artist: "Sol", albumArt: cover, source: "youtube", duration: 183,
          url: "https://www.youtube.com/watch?v=id" + n };
  });
  return { query: "Luna", results, nextCursor: page + 1 < total ? cursor(page + 1) : null };
}

async function start(page: Page, scope = "Todo") {
  await page.goto("/#music");
  const input = page.getByPlaceholder(/Buscar canción, artista/i);
  await input.click();
  await page.getByRole("radio", { name: scope, exact: true }).click();
  await page.getByRole("textbox", { name: /buscar/i }).fill("Luna");
}

async function bottom(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
}

for (const mobile of [false, true]) {
  for (const scope of ["Todo", "YouTube", "Playlists"]) {
    const theme = mobile ? "light" : "dark";
    test(`${scope} carga 36 elementos al desplazarse en ${mobile ? "móvil" : "escritorio"}`, async ({ authedPage: page }, info) => {
      const requests: string[] = [];
      const playlist = scope === "Playlists";
      await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1280, height: 650 });
      await page.addInitScript(value => localStorage.setItem("theme", value), theme);
      await page.route(/\/api\/music\/search(?:\/playlists)?\?/, route => {
        const url = new URL(route.request().url());
        expect(url.pathname).toBe(playlist ? "/api/music/search/playlists" : "/api/music/search");
        expect(url.searchParams.get("paged")).toBe("1");
        expect(url.searchParams.get("limit")).toBe("12");
        const key = url.searchParams.get("cursor") ?? "";
        requests.push(key);
        return route.fulfill({ json: batch(Number(key), playlist) });
      });
      await start(page, scope);
      const cards = playlist ? page.getByRole("button", { name: "Ver temas", exact: true }) : page.getByRole("article");
      await expect(cards.first()).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(!mobile);
      for (const n of [24, 36]) {
        await bottom(page);
        await expect.poll(() => cards.count()).toBeGreaterThanOrEqual(n);
      }
      await bottom(page);
      await expect(page.getByText("Fin de los resultados")).toBeVisible();
      await expect(cards).toHaveCount(36);
      await expect(page.getByRole("button", { name: "Cargar más" })).toHaveCount(0);
      expect(requests).toEqual(["", cursor(1), cursor(2)]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (scope !== "YouTube") await page.screenshot({ path: info.outputPath("final.png") });
      if (playlist) {
        const opener = cards.nth(29);
        await opener.scrollIntoViewIfNeeded();
        const before = await page.evaluate(() => window.scrollY);
        await opener.click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(opener).toBeFocused();
        expect(Math.abs(await page.evaluate(() => window.scrollY) - before)).toBeLessThan(3);
        await expect(cards).toHaveCount(36);
      }
    });
  }
}

test("reintenta una página y actualiza un cursor caducado sin borrar tarjetas", async ({ authedPage: page }) => {
  const requests: string[] = [];
  await page.route(/\/api\/music\/search(?:\/playlists)?\?/, route => {
    const key = new URL(route.request().url()).searchParams.get("cursor") ?? "";
    requests.push(key);
    if (requests.length === 2) return route.fulfill({ status: 502, json: { code: "PROVIDER_ERROR" } });
    if (requests.length === 3) return route.fulfill({ status: 410, json: { code: "CURSOR_EXPIRED" } });
    return route.fulfill({ json: batch(0, false, requests.length > 3 ? 1 : 3) });
  });
  await start(page);
  await expect(page.getByRole("article").first()).toBeVisible();
  await bottom(page);
  await page.getByRole("button", { name: "Reintentar" }).click();
  const refresh = page.getByRole("button", { name: "Actualizar búsqueda" });
  await expect(refresh).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(12);
  await refresh.click();
  await expect(page.getByText("Fin de los resultados")).toBeVisible();
  expect(requests).toEqual(["", cursor(1), cursor(1), ""]);
});

test("mantiene 300 tarjetas con una sola petición por página", async ({ authedPage: page }, info) => {
  test.setTimeout(90000);
  const session = await page.context().newCDPSession(page);
  const measure = async () => {
    await session.send("HeapProfiler.collectGarbage");
    const { usedSize } = await session.send("Runtime.getHeapUsage");
    return Math.round(usedSize / 1048576);
  };
  let calls = 0;
  await page.setViewportSize({ width: 1100, height: 460 });
  await page.route(/\/api\/music\/search(?:\/playlists)?\?/, route => {
    const key = new URL(route.request().url()).searchParams.get("cursor");
    calls++;
    return route.fulfill({ json: batch(Number(key), false, 25) });
  });
  await start(page);
  const cards = page.getByRole("article");
  await expect(cards.first()).toBeVisible();
  const baseline = await measure();
  for (let n = 24; n <= 300; n += 12) {
    await bottom(page);
    await expect.poll(() => cards.count(), { intervals: [50, 100, 200] }).toBeGreaterThanOrEqual(n);
  }
  await expect(cards).toHaveCount(300);
  expect(calls).toBe(25);
  const heap = await measure();
  const frames = await page.evaluate(async () => {
    const times: number[] = [];
    for (let i = 0; i < 61; i++) {
      times.push(await new Promise<number>(resolve => requestAnimationFrame(resolve)));
      window.scrollBy(0, -50);
    }
    const intervals = times.slice(1).map((time, index) => time - times[index]).sort((a, b) => a - b);
    return { median: Math.round(intervals[29]), p95: Math.round(intervals[56]) };
  });
  await info.attach("rendimiento", { body: JSON.stringify({ baseline, heap, frames }), contentType: "application/json" });
  process.stdout.write(JSON.stringify({ baseline, heap, frames }) + "\n");
});

test("una página corta permite avanzar con el teclado sin bucles automáticos", async ({ authedPage: page }) => {
  let calls = 0;
  await page.route(/\/api\/music\/search(?:\/playlists)?\?/, route => {
    calls++;
    const data = batch(calls - 1, false, 2);
    if (calls === 1) data.results = data.results.slice(0, 1);
    return route.fulfill({ json: data });
  });
  await start(page);
  const more = page.getByRole("button", { name: "Cargar más" });
  await expect(more).toBeVisible();
  await more.focus();
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("article")).toHaveCount(13);
  expect(calls).toBe(2);
});

test("un cambio de consulta y filtro descarta la respuesta anterior", async ({ authedPage: page }) => {
  let release = () => {};
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/api\/music\/search(?:\/playlists)?\?/, async route => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("q") === "Luna") await gate;
    await route.fulfill({ json: { ...batch(0, true, 1), query: "Sol" } });
  });
  const started = page.waitForRequest("**/api/music/search?q=Luna**");
  await start(page);
  await started;
  await page.getByRole("radio", { name: "Playlists" }).click();
  await page.getByRole("textbox", { name: /buscar/i }).fill("Sol");
  await expect(page.getByRole("button", { name: "Ver temas", exact: true })).toHaveCount(12);
  release();
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(page.getByText(/Resultados para/)).toContainText("Sol");
});
