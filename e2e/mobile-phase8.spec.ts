import { expect, test } from "./fixtures/auth.fixture";
import { MOCK_SONGS } from "./fixtures/mock-data";
import type { Locator, Page } from "@playwright/test";

async function gesture(item: Locator, x: number, y: number) {
  const touch = {pointerId:7, pointerType:"touch", isPrimary:true, clientX:120, clientY:230};
  await item.dispatchEvent("pointerdown", touch);
  const end = {...touch,clientX:120+x,clientY:230+y};
  await item.dispatchEvent("pointermove", end);
  await item.dispatchEvent("pointerup", end);
}

async function player(page: Page, extra = 0) {
  const tail = Array.from({length:extra}, (_, i) => ({
    ...MOCK_SONGS[0], id:String(i + 4), title:"Tema " + (i + 4), albumArt:"/ignite-192.png",
  }));
  await page.route("**/api/music/guilds/*/player", r => r.fulfill({json:{
    hasQueue:true,isPlaying:true,isPaused:false,currentTime:45,duration:215,volume:80,repeatMode:"off",autoplay:false,
    filter:null,voiceChannel:{id:"vc-1",name:"Canal General"},currentSong:{...MOCK_SONGS[0],albumArt:"/ignite-192.png"},
    queue:[MOCK_SONGS[1],{...MOCK_SONGS[0],id:"3",title:"Tema 3"},...tail],
  }}));
}

test.use({ hasTouch:true, viewport:{ width:390,height:844 } });

test("el reproductor reserva su altura y mantiene accesibles los controles de la cola", async ({authedPage:page}, info) => {
  await player(page, 30);
  await page.goto("/#music");
  // El indicador de desarrollo de Next ocupa la esquina de los efectos en móvil.
  await page.addStyleTag({content:"script[data-nextjs-dev-overlay] nextjs-portal { display: none !important }"});
  const dock = page.getByRole("region",{name:"Reproductor",exact:true});
  await expect(dock).toBeVisible();
  for (const width of [1440,1024,768,390,360]) {
    await page.setViewportSize({width,height:844});
    await expect.poll(() => dock.evaluate(el => {
      const main = document.querySelector("main")!;
      return el.scrollWidth <= el.clientWidth + 1 &&
        parseFloat(getComputedStyle(main).paddingBottom) >= innerHeight - el.getBoundingClientRect().top;
    })).toBe(true);
    if (width !== 390) await page.screenshot({path:info.outputPath("player-" + width + ".png")});
  }
  const fx = dock.getByRole("button",{name:"Efectos de audio"});
  await fx.tap();
  await expect(page.getByRole("button",{name:"Sin filtro"})).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(fx).toBeFocused();
  await expect(fx).toHaveAttribute("aria-expanded","false");
  await dock.getByRole("button",{name:/Cola/}).tap();
  const queue = page.getByRole("dialog",{name:"Cola de reproducción"});
  await queue.getByRole("button",{name:"Más opciones de " + MOCK_SONGS[1].title}).tap();
  await expect(page.getByRole("button",{name:"Subir en la cola"})).toBeDisabled();
  await expect(page.getByRole("button",{name:"Bajar en la cola"})).toBeEnabled();
  await page.keyboard.press("Escape");
  const last = queue.getByRole("button",{name:"Más opciones de Tema 33"});
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ratio:0.99});
  await last.tap();
  await expect(page.getByRole("button",{name:"Subir en la cola"})).toBeEnabled();
  await expect(page.getByRole("button",{name:"Bajar en la cola"})).toBeDisabled();
  await expect(page.getByRole("button",{name:"Eliminar de la cola"})).toBeEnabled();
});

test("tema del sistema, color, modo compacto e instalación", async ({authedPage:page}) => {
  await page.emulateMedia({colorScheme:"light"});
  await player(page);
  await page.goto("/#music");
  await expect(page.locator("[data-cover-color]")).toHaveCount(1);
  await page.getByRole("button",{name:/Cuenta de @/}).tap();
  await page.getByRole("button",{name:"Apariencia e instalación"}).tap();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radio",{name:"Sistema"}).tap();
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/);
  await page.emulateMedia({colorScheme:"dark"});
  await expect(html).toHaveClass(/\bdark\b/);
  await dialog.getByRole("button",{name:"Violeta"}).tap();
  await expect(html).toHaveAttribute("data-accent","violet");
  await dialog.getByRole("switch",{name:"Animaciones"}).tap();
  await expect(html).toHaveAttribute("data-motion","off");
  await dialog.getByRole("switch",{name:"Modo compacto"}).tap();
  await expect(html).toHaveAttribute("data-compact","true");
  await dialog.getByRole("switch",{name:"Colores de portada"}).tap();
  await expect(page.locator("[data-cover-color]")).toHaveCount(0);
  await dialog.getByRole("button",{name:"Instalar aplicación"}).tap();
  await expect(dialog.getByText(/En Safari/)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(html).toHaveAttribute("data-accent","violet");
  await expect(html).toHaveAttribute("data-motion","off");
  const nav = page.getByRole("tablist",{name:"Vistas del bot"});
  expect(await nav.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});

test("gestos de canciones y reproductor sin encolar al desplazarse", async ({authedPage:page}) => {
  await player(page);
  const plays: {query:string;skip?:boolean}[] = [];
  await page.route("**/api/music/guilds/*/play", r => {
    plays.push(r.request().postDataJSON());
    return r.fulfill({json:{success:true,song:MOCK_SONGS[0]}});
  });
  await page.route("**/api/music/search?**", r => r.fulfill({json:{results:[MOCK_SONGS[0]]}}));
  await page.goto("/#music");
  await page.getByRole("button",{name:"Contraer reproductor",exact:true}).tap();
  await gesture(page.getByRole("button",{name:/Abrir reproductor:/}), 2,-65);
  await expect(page.getByRole("button",{name:"Contraer reproductor",exact:true})).toBeVisible();
  await page.getByPlaceholder(/Buscar canción, artista/i).fill("cyber");
  const card = page.getByRole("article",{name:/Cyberpunk/}).first();
  await expect(card).toBeVisible();
  await gesture(card, 55,100);
  await gesture(card, -80,3);
  await expect(page.getByRole("dialog",{name:MOCK_SONGS[0].title})).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await card.dispatchEvent("pointerdown",{pointerType:"touch",pointerId:5,isPrimary:true});
  await expect(page.getByRole("dialog",{name:MOCK_SONGS[0].title})).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(plays).toEqual([]);
  await gesture(card,80,0);
  await expect.poll(() => plays.length).toBe(1);
  expect(plays[0].skip).toBeFalsy();
});

test("el asa táctil cambia el orden de la cola una sola vez", async ({authedPage:page}) => {
  await player(page);
  const moves: unknown[] = [];
  await page.route("**/api/music/guilds/*/queue/move", route => {
    moves.push(route.request().postDataJSON());
    return route.fulfill({json:{success:true}});
  });
  await page.goto("/#music");
  await page.getByRole("button",{name:/^Cola 2/}).tap();
  const handle = page.getByTitle("Arrastra para reordenar").first();
  await expect(handle).toBeVisible();
  const box = await handle.boundingBox();
  if (!box) throw new Error("No se encuentra el asa");
  const point = { pointerId:11, pointerType:"touch", isPrimary:true, clientX:box.x+8, clientY:box.y+8, button:0, buttons:1 };
  await handle.dispatchEvent("pointerdown", point);
  await handle.dispatchEvent("pointermove", {...point,clientY:point.clientY+14});
  await expect(handle).toHaveAttribute("aria-pressed","true");
  await handle.dispatchEvent("pointermove", {...point,clientY:point.clientY+63});
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await handle.dispatchEvent("pointerup", {...point,clientY:point.clientY+63,buttons:0});
  await expect.poll(() => moves).toEqual([{from:1,to:2}]);
});

test("registro, caché pública y recuperación sin conexión", async ({page,context}) => {
  await page.goto("/offline.html");
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js?v=test");
    await navigator.serviceWorker.ready;
  });
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const assets = await page.evaluate(async () => {
    const cache = await caches.open("ignite-static-test");
    return (await cache.keys()).map(request => new URL(request.url).pathname);
  });
  expect(assets.sort()).toEqual(["/ignite-180.png","/ignite-192.png","/ignite-512.png","/ignite.svg","/offline.html"]);
  await context.setOffline(true);
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Sin conexión"})).toBeVisible();
  await context.setOffline(false);
});
if (process.env.IGNITE_E2E_BUILD === "1") {
  test("la versión instalada espera confirmación antes de sustituir la caché", async ({authedPage:page}) => {
    await page.goto("/offline.html");
    await page.evaluate(async () => {
      await navigator.serviceWorker.register("/sw.js?v=anterior");
      await navigator.serviceWorker.ready;
      await caches.open("otra-aplicacion");
    });
    await page.goto("/#music");
    const manifestUrl = await page.locator("link[rel=manifest]").getAttribute("href");
    expect(manifestUrl).toBeTruthy();
    const response = await page.request.get(manifestUrl!);
    expect((await response.json()).display).toBe("standalone");
    await page.getByRole("button",{name:/Cuenta de @/}).tap();
    await page.getByRole("button",{name:"Apariencia e instalación"}).tap();
    const update = page.getByRole("button",{name:"Actualizar y recargar"});
    await expect(update).toBeVisible();
    expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toContain("v=anterior");
    await Promise.all([page.waitForEvent("load"),update.tap()]);
    await expect.poll(() => page.evaluate(() => caches.keys())).not.toContain("ignite-static-anterior");
    expect(await page.evaluate(() => caches.keys())).toContain("otra-aplicacion");
    expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).not.toContain("v=anterior");
  });
}
