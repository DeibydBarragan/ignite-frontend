import { test, expect } from "./fixtures/auth.fixture";

if (process.platform === "win32") test.use({ channel: "msedge" });

for (const theme of ["light", "dark"]) {
  test("favoritos, sonidos personales y pronunciación en " + theme, async ({ authedPage: page }, info) => {
    test.setTimeout(100000);
    if (theme === "dark") await page.setViewportSize({ width: 390, height: 850 });
    await page.addInitScript(mode => localStorage.setItem("theme", mode), theme);
    let plays = 0;
    let previews = 0;
    let policy = { enabled:false, seconds:3, cooldown:60 };
    const writes: string[][] = [];
    await page.route("**/api/sound/sounds/*/preview", route => {
      previews++;
      return route.fulfill({contentType:"audio/wav",body:sample(1)});
    });
    let spoken = "";
    let preferences = { enter: null, exit: null, volume: 60 };
    await page.route("**/api/sound/sounds/play", route => {
      plays++;
      return route.fulfill({ json: { success: true } });
    });
    await page.route("**/api/sound/guilds/*/cues", route => {
      if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        writes.push(Object.keys(body));
        if (body.personal) preferences = body.personal;
        if (body.policy) policy = body.policy;
      }
      return route.fulfill({ json: { personal: preferences, canManage: true,
        policy } });
    });
    await page.route("**/api/sound/tts/speak", route => {
      spoken = route.request().postDataJSON().text;
      return route.fulfill({ json: { success: true } });
    });
    await page.goto("/#soundboard");
    await expect(page.getByRole("button",{name:"Reproducir Bruh Sound Effect"})).toBeVisible();
    await page.screenshot({path:info.outputPath("pad.png"),animations:"disabled"});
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
    await page.getByRole("button", {name:"Escuchar · Al entrar"}).click();
    await expect.poll(() => previews).toBe(1);
    expect(plays).toBe(1);
    await page.getByRole("button", { name: "Guardar mis sonidos" }).click();
    await expect.poll(() => preferences.enter).toBe("sound-2");
    await expect(page.getByRole("dialog").getByText("Sonidos personales guardados.")).toBeVisible();
    await page.getByText("Reglas del servidor").click();
    await expect(page.getByLabel("Permitir sonidos personales")).not.toBeChecked();
    await page.getByRole("slider",{name:"Volumen",exact:true}).press("ArrowRight");
    await page.getByLabel("Permitir sonidos personales").check();
    await page.getByRole("button",{name:"Guardar reglas"}).click();
    await expect(page.getByText("Reglas del servidor actualizadas.")).toBeVisible();
    expect(writes).toEqual([["personal"],["policy"]]);
    expect(preferences.volume).toBe(60);
    expect(policy.enabled).toBe(true);
    await expect(page.getByRole("slider",{name:"Volumen",exact:true})).toHaveValue("61");
    await page.screenshot({ path:info.outputPath("cues.png"),animations:"disabled" });
    await page.keyboard.press("Escape");
    await expect(page.getByText("Sonidos personales guardados.")).toHaveCount(0);
    await page.goto("/#tts");
    await page.getByText("Diccionario de pronunciación", { exact: false }).first().click();
    await page.getByPlaceholder("Ignite", { exact: true }).fill("Ignite");
    await page.getByPlaceholder("Ignáit", { exact: true }).fill("Ignáit");
    await page.getByRole("button", { name: "Añadir", exact: true }).click();
    await page.getByPlaceholder("Escribe el mensaje que dirá el bot en Discord...").fill("¡Hola Ignite!");
    await page.getByRole("button",{name:"Editar Ignite"}).click();
    await page.getByLabel("Pronunciación",{exact:true}).fill("Ignáite");
    await page.getByRole("button",{name:"Guardar",exact:true}).click();
    await expect(page.getByText("Ignáite",{exact:true})).toBeVisible();
    await page.screenshot({ path:info.outputPath("dictionary.png"),animations:"disabled" });
    await page.getByRole("button", { name: /Emitir en Discord/i }).click();
    await expect.poll(() => spoken).toBe("¡Hola Ignáite!");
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

function sample(seconds: number) {
  const size = 8000 * seconds;
  const data = Buffer.alloc(44 + size, 128);
  data.write("RIFF"); data.writeUInt32LE(36 + size, 4); data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(8000, 24); data.writeUInt32LE(8000, 28);
  data.writeUInt16LE(1, 32); data.writeUInt16LE(8, 34);
  data.write("data", 36); data.writeUInt32LE(size, 40);
  for (let i = 0; i < size; i++) data[44+i] = 128 + Math.round(8 * Math.sin(i / 10));
  return data;
}

test("recorta un archivo con zoom, tiempos y teclado en móvil", async ({authedPage:page}, info) => {
  await page.setViewportSize({width:360,height:740});
  await page.goto("/#soundboard");
  await page.getByRole("button",{name:"Añadir sonido"}).click();
  await page.getByText("Subir archivo",{exact:true}).click();
  const file = page.locator('input[type="file"]');
  await file.setInputFiles({name:"vacio.wav",mimeType:"audio/wav",buffer:Buffer.alloc(0)});
  await expect(page.getByText(/El archivo está vacío/)).toBeVisible();
  await file.setInputFiles({name:"recorte.wav",mimeType:"audio/wav",buffer:sample(65)});
  const zoom = page.getByRole("button",{name:"Mostrar 60 segundos"});
  await zoom.click();
  await expect(zoom).toHaveAttribute("aria-pressed","true");
  const end = page.getByLabel("Fin del clip en minutos y segundos");
  await end.fill("0:19,5");
  await end.press("Enter");
  await expect(page.getByLabel("Duración del clip")).toHaveText("0:19.5");
  const start = page.getByRole("slider",{name:"Inicio del clip",exact:true});
  await start.press("ArrowRight");
  await expect(page.getByLabel("Duración del clip")).toHaveText("0:19.4");
  await expect(page.getByRole("button",{name:"Mostrar 15 segundos"})).toBeDisabled();
  await page.screenshot({path:info.outputPath("clip-local.png"),animations:"disabled"});
  const handle = page.getByRole("slider",{name:"Fin del clip",exact:true});
  await handle.press("End");
  await expect(page.getByLabel("Duración del clip")).toHaveText("0:30");
  const bounds = await handle.boundingBox();
  if (!bounds) throw new Error("Falta el extremo final del recorte");
  const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x-36,y,{steps:5});
  await expect(page.getByLabel("Duración del clip")).not.toHaveText("0:30");
  await page.mouse.move(x+76,y,{steps:5});
  await page.mouse.up();
  await expect(page.getByLabel("Duración del clip")).toHaveText("0:30");
  await start.press("End");
  await expect(page.getByLabel("Duración del clip")).toHaveText("0:01");
  await start.press("Home");
  await expect(page.getByLabel("Duración del clip")).toHaveText("0:30");
});

test("la onda de YouTube distingue una carga fallida y una respuesta vacía y permite reintentar", async ({authedPage:page}) => {
  let attempts = 0;
  await page.route("**/*.youtube.com/**", route => route.abort());
  await page.route("**/api/music/soundboard/clips/youtube/**", route => {
    if (!route.request().url().includes("/waveform?"))
      return route.fulfill({json:{title:"Prueba",artist:"Ignite",duration:95}});
    attempts++;
    if (attempts === 1) return route.fulfill({status:503});
    if (attempts === 2) return route.fulfill({status:204});
    return route.fulfill({contentType:"image/png",body:Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64")});
  });
  await page.goto("/#soundboard");
  await page.getByRole("button",{name:"Añadir sonido"}).click();
  await page.getByLabel("Buscar video o pegar enlace").fill("https://youtu.be/abcdefghijk");
  await page.getByText("Seleccionar video del enlace").click();
  const retry = page.getByRole("button",{name:"Reintentar",exact:true});
  await expect(page.getByText(/No se pudo cargar la onda/)).toBeVisible();
  await retry.click();
  await expect(page.getByText(/No hay audio disponible/)).toBeVisible();
  await retry.click();
  await expect(page.locator('[style*="background-image"][style*="blob:"]')).toBeVisible();
  await expect(retry).toHaveCount(0);
  expect(attempts).toBe(3);
});

test("la prueba de voz es local con texto largo y altura de pantalla reducida", async ({authedPage:page}, info) => {
  let sent = 0;
  let preview = "";
  await page.route("**/api/sound/tts/speak", r => { sent++; return r.fulfill({json:{success:true}}); });
  await page.route("**/api/sound/tts/preview", r => {
    preview = r.request().postDataJSON().text;
    return r.fulfill({contentType:"audio/wav",body:sample(1)});
  });
  await page.setViewportSize({width:360,height:760});
  await page.goto("/#tts");
  const input = page.getByRole("textbox",{name:"Mensaje de voz"});
  await input.fill("abcd".repeat(75));
  await page.setViewportSize({width:360,height:414});
  await expect(input).toBeFocused();
  await expect(page.getByText("300 / 300",{exact:true})).toBeVisible();
  await input.scrollIntoViewIfNeeded();
  await expect(input).toBeInViewport();
  await page.getByRole("slider",{name:"Tono",exact:true}).press("ArrowRight");
  await page.getByRole("slider",{name:"Velocidad",exact:true}).press("ArrowLeft");
  const previewButton = page.getByRole("button",{name:"Probar en este dispositivo",exact:true});
  await previewButton.click();
  await expect.poll(() => preview.length).toBe(300);
  await expect(previewButton).toBeEnabled();
  expect(sent).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path:info.outputPath("tts.png"),animations:"disabled"});
});
