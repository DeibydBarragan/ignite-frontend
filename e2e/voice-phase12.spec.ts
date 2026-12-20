import { expect, test } from "./fixtures/auth.fixture";

if (process.platform === "win32") test.use({ channel: "msedge" });

for (const theme of ["light", "dark"]) {
  test("Ignite Voice muestra el estado del servidor y ejemplos en " + theme, async ({ authedPage: page }) => {
    test.setTimeout(100000);
    if (theme === "dark") await page.setViewportSize({ width: 390, height: 850 });
    await page.addInitScript(value => localStorage.setItem("theme", value), theme);
    let guildId = "";
    await page.route("**/api/music/guilds/*/voice/recognition", route => {
      guildId = route.request().url().split("/").at(-3) || "";
      return route.fulfill({ json: { state: "waiting" } });
    });
    await page.goto("/#voice");
    const status = page.getByRole("region", { name: "Ignite Voice" }).getByRole("status");
    await expect(status).toHaveText("Esperando palabra de activación", { timeout: 45000 });
    await expect(page.getByRole("heading", { name: "DJ inteligente" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Radio por voz" })).toBeVisible();
    for (const [state, label] of [
      ["listening", "Escuchando"], ["processing", "Procesando solicitud"], ["executing", "Ejecutando comando"],
      ["error", "No se pudo interpretar"], ["offline", "Sin conexión al canal"],
    ]) {
      await page.evaluate(({ guildId, state }) => {
        const data = JSON.stringify({ state });
        window.dispatchEvent(new CustomEvent("ignite:recognition", { detail: { guildId, data } }));
        window.dispatchEvent(new CustomEvent("ignite:recognition", { detail: { guildId: "otro", data: '{"state":"waiting"}' } }));
      }, { guildId, state });
      await expect(status).toContainText(label);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
