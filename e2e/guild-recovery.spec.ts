import { test, expect } from "./fixtures/auth.fixture";
import { MOCK_GUILDS, MOCK_SONGS } from "./fixtures/mock-data";

test("la biblioteca sigue disponible mientras el bot arranca", async ({ authedPage: page }) => {
  let online = false;
  await page.route("**/api/music/guilds", (route) =>
    route.fulfill({ json: { guilds: online ? MOCK_GUILDS : [] } })
  );
  await page.route("**/rest/v1/user_favorites**", (route) =>
    route.fulfill({
      json: Array.from({ length: 12 }, (_, i) => ({
        ...MOCK_SONGS[0],
        song_id: String(i),
        title: `Guardada ${i + 1}`,
        url: `https://www.youtube.com/watch?v=abcdefghij${i}`,
      })),
    })
  );
  await page.goto("/#music");
  const favorites = page.getByRole("button", { name: /Mis favoritos.*12/ });
  await expect(favorites).toBeVisible();
  await page.getByPlaceholder(/Buscar canción/).fill("dr");
  await expect(page.getByText(/Resultados para/).first()).toBeVisible();
  await favorites.click();
  await expect(page.getByText(/^Guardada \d+$/)).toHaveCount(12);
  online = true;
  await page.getByRole("button", { name: /Reintentar conexión/ }).click();
  await expect(page.getByText(MOCK_GUILDS[0].name).first()).toBeVisible();
  await expect(page.getByText(/^Guardada \d+$/)).toHaveCount(12);
});

test("recupera el servidor automáticamente tras un error", async ({ authedPage: page }) => {
  let calls = 0;
  await page.route("**/api/music/guilds", (route) =>
    ++calls === 1 ? route.fulfill({ status: 503 }) : route.fallback()
  );
  await page.goto("/#music");
  await expect(page.getByText(MOCK_GUILDS[0].name).first()).toBeVisible({ timeout: 15000 });
  expect(calls).toBeGreaterThan(1);
});
