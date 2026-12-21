import { test, expect } from "./fixtures/auth.fixture";

if (process.platform === "win32") test.use({ channel: "msedge" });

for (const theme of ["light", "dark"]) {
  test("favoritos, sonidos personales y pronunciación en " + theme, async ({ authedPage: page }) => {
    test.setTimeout(100000);
    if (theme === "dark") await page.setViewportSize({ width: 390, height: 850 });
    await page.addInitScript(mode => localStorage.setItem("theme", mode), theme);
    let plays = 0;
    let spoken = "";
    let preferences = { enter: null, exit: null, volume: 60 };
    await page.route("**/api/sound/sounds/play", route => {
      plays++;
      return route.fulfill({ json: { success: true } });
    });
    await page.route("**/api/sound/guilds/*/cues", route => {
      if (route.request().method() === "PUT") preferences = route.request().postDataJSON().personal;
      return route.fulfill({ json: { personal: preferences, canManage: true,
        policy: { enabled: false, seconds: 3, cooldown: 60 } } });
    });
    await page.route("**/api/sound/tts/speak", route => {
      spoken = route.request().postDataJSON().text;
      return route.fulfill({ json: { success: true } });
    });
    await page.goto("/#soundboard");
    await page.getByRole("button", { name: /Añadir a favoritos · Bruh Sound Effect/ }).click();
    await page.getByRole("radio", { name: /Favoritos/ }).click();
    await expect(page.getByText("Airhorn Victory")).toHaveCount(0);
    expect(plays).toBe(0);
    await page.getByText("Bruh Sound Effect", { exact: true }).click();
    await expect.poll(() => plays).toBe(1);
    await page.getByRole("radio", { name: /Recientes/ }).click();
    await expect(page.getByText("Bruh Sound Effect", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Entrada y salida" }).click();
    await page.getByTitle("Al entrar", { exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByTitle("Al entrar", { exact: true })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.getByText(/Airhorn Victory/).last().click();
    await page.getByRole("button", { name: "Guardar mis sonidos" }).click();
    await expect.poll(() => preferences.enter).toBe("sound-2");
    await expect(page.getByRole("dialog").getByText("Sonidos personales guardados.")).toBeVisible();
    await page.getByText("Reglas del servidor").click();
    await expect(page.getByLabel("Permitir sonidos personales")).not.toBeChecked();
    await page.screenshot({ path: "test-results/cues-" + theme + ".png" });
    await page.keyboard.press("Escape");
    await expect(page.getByText("Sonidos personales guardados.")).toHaveCount(0);
    await page.goto("/#tts");
    await page.getByText("Diccionario de pronunciación", { exact: false }).first().click();
    await page.getByPlaceholder("Ignite", { exact: true }).fill("Ignite");
    await page.getByPlaceholder("Ignáit", { exact: true }).fill("Ignáit");
    await page.getByRole("button", { name: "Añadir", exact: true }).click();
    await page.getByPlaceholder("Escribe el mensaje que dirá el bot en Discord...").fill("¡Hola Ignite!");
    await page.screenshot({ path: "test-results/dictionary-" + theme + ".png" });
    await page.getByRole("button", { name: /Emitir en Discord/i }).click();
    await expect.poll(() => spoken).toBe("¡Hola Ignáit!");
  });
}

test("el editor previsualiza el efecto seleccionado y permite restaurar el original", async ({ authedPage: page }) => {
  const effects: string[] = [];
  let uploaded = false;
  await page.route("**/api/sound/sounds/upload", route => {
    uploaded = route.request().postDataBuffer()?.includes("clip-robot") ?? false;
    return route.fulfill({ json: { success: true, sound: { id: "snd-42", name: "Clip de prueba" } } });
  });
  await page.route("**/api/music/soundboard/clips/youtube/**", route => {
    if (route.request().url().endsWith("/preview")) {
      const effect = route.request().postDataJSON().effect;
      effects.push(effect);
      return route.fulfill({ contentType: "audio/mpeg", headers: { "X-Ignite-Clip-Effect": effect }, body: "clip-" + effect });
    }
    return route.fulfill({ json: { title: "Clip de prueba", artist: "Ignite", duration: 90 } });
  });
  await page.route("**/*.youtube.com/**", route => route.abort());
  await page.goto("/#soundboard");
  await page.getByRole("button", { name: "Añadir sonido" }).click();
  await page.getByLabel("Buscar video o pegar enlace").fill("https://youtu.be/abcdefghijk");
  await page.getByText("Seleccionar video del enlace").click();
  await page.getByTitle("Efecto del clip").click();
  await page.getByText("Robot", { exact: true }).last().click();
  await page.getByRole("button", { name: "Reproducir fragmento" }).click();
  await expect.poll(() => effects).toEqual(["robot"]);
  await page.getByLabel("Restaurar original").click();
  await expect(page.getByTitle("Efecto del clip")).toContainText("Original");
  await page.getByTitle("Efecto del clip").click();
  await page.getByText("Robot", { exact: true }).last().click();
  await page.getByRole("button", { name: "Guardar sonido" }).click();
  await expect.poll(() => uploaded).toBe(true);
  expect(effects).toEqual(["robot", "robot"]);
});
