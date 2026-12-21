import { expect, test } from "./fixtures/auth.fixture";
import { MOCK_SONGS } from "./fixtures/mock-data";
import type { Page } from "@playwright/test";

async function home(page: Page, online: boolean) {
  let pref: unknown = null;
  await page.route("**/rest/v1/user_preferences**", r => {
    if (r.request().method() === "POST") pref = r.request().postDataJSON();
    return r.fulfill({json: pref ? [pref] : []});
  });
  const songs = Array.from({length: 52}, (_, i) => ({
    id: i.toString(), song_id: "s" + i, title: "Canción " + i, artist: i % 2 ? "Mar" : "Sol - Topic",
    album_art: "/favicon.ico", duration: 180, source: "youtube", url: "https://youtube.com/watch?v=" + i,
    played_at: new Date(1700000000000 - i * 1000).toISOString(),
  }));
  await page.route("**/rest/v1/song_plays**", r => {
    const params = new URL(r.request().url()).searchParams;
    expect(params.get("user_id")).toMatch(/^eq\./);
    const start = Number(params.get("offset"));
    const slice = songs.slice(start, start + Number(params.get("limit")));
    return r.fulfill({json:slice, headers:{"access-control-expose-headers":"Content-Range",
      "content-range":`${start}-${start + slice.length - 1}/52`}});
  });
  await page.route("**/rest/v1/user_favorites**", r => r.fulfill({json:songs.slice(0,2)}));
  await page.route("**/rest/v1/user_playlists**", r => r.fulfill({json:[{
    id:"l1",user_id:"123",source:"youtube",name:"Ruta",url:"https://youtube.com/playlist?list=A",
    cover:"/favicon.ico",tracks:[MOCK_SONGS[0]],created_at:"2026-01-01T00:00:00Z",
  }]}));
  if (!online) await page.route("**/api/music/health", r => r.fulfill({status:503,json:{code:"TUNNEL_DOWN"}}));
  await page.route("**/api/music/guilds/*/top-songs?**", r => {
    expect(new URL(r.request().url()).searchParams.get("timeframe")).toBe("week");
    return r.fulfill({json:{songs:[{...MOCK_SONGS[0],title:"Popular de la semana",playCount:23}]}});
  });
  await page.goto("/#music");
  await expect(page.getByRole("heading",{name:/Buen(os|as) /})).toBeVisible();
}

for (const mobile of [false, true]) {
  test("inicio personalizable " + (mobile ? "móvil y sin bot" : "escritorio con servidor"), async ({authedPage:page}, info) => {
    if (mobile) await page.setViewportSize({width:390,height:844});
    await page.addInitScript(value => localStorage.setItem("theme",value),mobile ? "light" : "dark");
    await home(page,!mobile);
    const recent = page.getByRole("region",{name:"Escuchado recientemente"});
    await expect(recent.getByRole("article")).toHaveCount(6);
    await expect(page.getByText("24 solicitudes")).toHaveCount(2);
    if (!mobile) await expect(page.getByText("Popular de la semana")).toBeVisible();
    else await expect(page.getByText(/Disponible cuando el bot/)).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(mobile ? 390 : 1280);
    await page.screenshot({path:`test-results/home-${mobile ? "mobile" : "desktop"}.png`});
    await recent.getByText("Ver todo").click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("Cargar más").click();
    await expect(dialog.getByRole("article")).toHaveCount(52);
    await page.keyboard.press("Escape");
    await page.getByRole("button",{name:"Personalizar inicio"}).click();
    await expect(dialog.getByText(/Solo cambia tu inicio/)).toBeVisible();
    await expect(dialog.getByRole("button",{name:"Guardar",exact:true})).toBeDisabled();
    await dialog.getByRole("checkbox",{name:"Popular en tu servidor"}).uncheck();
    await dialog.getByRole("button",{name:"Subir Tus favoritos"}).click();
    await expect(dialog.getByText(/4 de 6/)).toBeVisible();
    await expect(dialog.getByRole("status")).toContainText("visibilidad y el orden");
    await page.screenshot({path:info.outputPath("personalizar.png"),animations:"disabled"});
    await dialog.getByRole("button",{name:"Guardar", exact:true}).click();
    await expect(page.getByRole("region").first()).toHaveAccessibleName("Tus favoritos");
    await page.reload();
    await expect(page.getByRole("region").first()).toHaveAccessibleName("Tus favoritos");
    await expect(page.getByRole("region",{name:"Popular en tu servidor"})).toHaveCount(0);
    await page.getByRole("button",{name:"Personalizar inicio"}).click();
    await dialog.getByText("Restablecer").click();
    await expect(dialog.getByRole("status")).toContainText("diseño original");
    await dialog.getByRole("button",{name:"Cancelar"}).click();
    await expect(page.getByRole("region").first()).toHaveAccessibleName("Tus favoritos");
    await expect(page.getByRole("region",{name:"Popular en tu servidor"})).toHaveCount(0);
    await page.getByRole("button",{name:"Personalizar inicio"}).click();
    await dialog.getByText("Restablecer").click();
    await dialog.getByRole("button",{name:"Guardar",exact:true}).click();
    await expect(page.getByRole("region").first()).toHaveAccessibleName("Escuchado recientemente");
    await page.getByRole("button",{name:"Abrir playlist Ruta"}).click();
    await expect(dialog.getByText("Ruta").first()).toBeVisible();
  });
}

test("inicio nuevo sin datos, historial con esquema anterior y reintento", async ({authedPage: page}) => {
  let fail = true;
  await page.route("**/rest/v1/song_plays**", r => {
    if (fail) return r.fulfill({status:400,json:{code:"42501"}});
    if (r.request().url().includes("artist_key")) return r.fulfill({status:400,json:{code:"42703"}});
    return r.fulfill({json:[]});
  });
  await page.goto("/#music");
  const retry = page.getByRole("button",{name:"Reintentar carga del historial"});
  await expect(retry).toBeVisible();
  fail = false;
  await retry.click();
  await expect(page.getByText(/Cuando se reproduzca una canción/)).toBeVisible();
  await page.getByRole("button",{name:"Personalizar inicio"}).click();
  const dialog = page.getByRole("dialog");
  for (const checkbox of await dialog.getByRole("checkbox").all()) await checkbox.uncheck();
  await expect(dialog.getByRole("button",{name:"Guardar",exact:true})).toBeDisabled();
  await dialog.getByText("Cancelar").click();
  await page.getByRole("button",{name:"Importar mi primera playlist"}).click();
  await expect(page.getByText("No tienes playlists guardadas")).toBeVisible();
});
