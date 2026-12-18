import { test, expect } from "./fixtures/auth.fixture";
import { readFileSync } from "node:fs";

function waveformPng() {
  return process.env.TEST_WAVEFORM_PNG
    ? readFileSync(process.env.TEST_WAVEFORM_PNG)
    : Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
}

for (const theme of ["light", "dark"]) {
  test(`la onda de YouTube se recupera y cambia con el zoom (${theme})`, async ({ authedPage: page }) => {
    await page.addInitScript(mode => localStorage.setItem("theme", mode), theme);
    await page.route("**/iframe_api", route => route.abort());
    await page.route("**/youtube/metadata?*", route => route.fulfill({ json: { title: "Clip", artist: "Prueba", duration: 45 } }));
    await page.route("**/youtube/prepare", route => route.fulfill({ json: { duration: 45 } }));
    const intervals: string[] = [];
    await page.route("**/youtube/waveform?*", route => {
      const query = new URL(route.request().url()).searchParams;
      intervals.push(query.get("start") + "-" + query.get("end"));
      return route.fulfill({ contentType: "image/png", body: intervals.length === 1 ? Buffer.from("corrupto") : waveformPng() });
    });
    await page.goto("/#soundboard");
    await page.getByRole("button", { name: "Añadir sonido" }).click();
    await page.getByLabel("Buscar video o pegar enlace").fill("https://youtu.be/jNQXAC9IVRw");
    await page.getByRole("button", { name: /Seleccionar video del enlace/ }).click();
    await page.getByRole("button", { name: "Reintentar", exact: true }).click({ timeout: 12000 });
    const wave = page.getByRole("dialog").locator('[style*="background-image"][style*="blob:"]');
    await expect(wave).toBeVisible();
    await page.getByRole("button", { name: "Mostrar 60 segundos" }).click();
    await expect.poll(() => intervals.at(-1)).toBe("0-45");
    await expect(wave).toBeVisible();
    await page.getByRole("button", { name: "Mostrar 15 segundos" }).click();
    await expect.poll(() => intervals.at(-1)).toBe("0-15");
    await expect(wave).toBeVisible();
    expect(intervals).toEqual(["0-30", "0-30", "0-45", "0-15"]);
    expect(await page.locator("html").evaluate(html => html.classList.contains("dark"))).toBe(theme === "dark");
    await wave.screenshot({ path: test.info().outputPath("onda.png") });
    await page.getByRole("button", { name: "Mostrar 30 segundos" }).click();
    await page.getByRole("button", { name: "Mostrar 15 segundos" }).click();
    await expect.poll(() => intervals.filter(value => value === "0-15").length).toBe(2);
    await expect(wave).toBeVisible();
  });
}

test("un enlace corto usa la duración confirmada sin pedir los 30 segundos por defecto", async ({ authedPage: page }) => {
  await page.route("**/iframe_api", route => route.abort());
  await page.route("**/youtube/metadata?*", route => route.fulfill({ json: { title: "Corto", artist: "Prueba", duration: 6 } }));
  await page.route("**/youtube/prepare", route => route.fulfill({ json: { duration: 6 } }));
  const requests: string[] = [];
  await page.route("**/youtube/waveform?*", route => {
    requests.push(new URL(route.request().url()).searchParams.get("end") ?? "");
    return route.fulfill({ contentType: "image/png", body: waveformPng() });
  });
  await page.goto("/#soundboard");
  await page.getByRole("button", { name: "Añadir sonido" }).click();
  await page.getByLabel("Buscar video o pegar enlace").fill("https://youtu.be/jNQXAC9IVRw");
  await page.getByRole("button", { name: /Seleccionar video del enlace/ }).click();
  await expect(page.getByRole("slider", { name: "Fin del clip" })).toHaveAttribute("aria-valuenow", "6");
  await expect(page.getByRole("dialog").locator('[style*="background-image"][style*="blob:"]')).toBeVisible();
  expect(requests).toEqual(["6"]);
});
