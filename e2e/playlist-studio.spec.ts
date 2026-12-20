import { expect, test } from "./fixtures/auth.fixture";
import { MOCK_SONGS } from "./fixtures/mock-data";
import type { Page } from "@playwright/test";
import type { Personal } from "../lib/playlist-studio";

type Row = { item_key: string; payload: {kind:"playlist"; value:Personal} };
async function setup(page: Page) {
  const rows = new Map<string, Row>();
  await page.route("**/rest/v1/favorite_playlists**", async route => {
    const req = route.request();
    const filter = new URL(req.url()).searchParams;
    if (req.method() === "POST") {
      const row = req.postDataJSON() as Row;
      rows.set(row.item_key, row);
    }
    if (["PATCH","DELETE"].includes(req.method())) {
      const key = filter.get("item_key")?.slice(3) ?? "";
      const row = rows.get(key);
      if (!row || filter.get("payload->value->>revision") !== "eq." + row.payload.value.revision)
        return route.fulfill({json:[]});
      if (req.method() === "DELETE") rows.delete(key);
      else rows.set(key,{...row, ...req.postDataJSON()});
      return route.fulfill({json:[{item_key:key}]});
    }
    return route.fulfill({json:[...rows.values()]});
  });
  await page.goto("/#music");
  await page.getByRole("button",{name:/^Playlists/}).click();
  return () => Array.from(rows.values(), row => row.payload.value);
}
for (const theme of ["light","dark"]) {
  test("edición privada, búsqueda y revocación en " + theme, async ({authedPage: page}) => {
    test.setTimeout(70000);
    if (theme === "dark") await page.setViewportSize({width:390,height:820});
    await page.addInitScript(t => localStorage.setItem("theme",t),theme);
    const lists = await setup(page);
    const dialog = page.getByRole("dialog").last();
    const button = (name:string) => dialog.getByRole("button",{name,exact:true});
    await page.getByRole("button",{name:"Nueva playlist"}).click();
    await dialog.getByLabel("Nombre",{exact:true}).fill("Prueba");
    await dialog.getByLabel("Descripción").fill("En ruta");
    await button("Crear playlist").click();
    await expect(dialog.getByText("En ruta")).toBeVisible();
    await button("Añadir canciones").click();
    await dialog.getByRole("searchbox").fill("viaje");
    await button("Buscar en YouTube").click();
    await dialog.getByRole("checkbox").first().check();
    await dialog.getByRole("checkbox").last().check();
    await button("Añadir selección (2)").click();
    await expect(dialog.getByRole("article")).toHaveCount(2);
    await dialog.getByRole("searchbox").fill("chillhop");
    await expect(dialog.getByRole("article")).toHaveCount(1);
    await dialog.getByRole("searchbox").clear();
    await button("Editar").click();
    if (theme === "light") {
      const rows = dialog.getByRole("listitem");
      await rows.first().dragTo(rows.last());
    } else await button("Bajar " + MOCK_SONGS[0].title).click();
    await dialog.getByLabel("Nombre",{exact:true}).fill("Carretera");
    await button("Guardar cambios").click();
    await expect(dialog.getByRole("article").first()).toContainText(MOCK_SONGS[1].title);
    await button("Compartir").click();
    await dialog.getByLabel(/Cualquier usuario/).check();
    await button("Crear enlace").click();
    const link = await dialog.getByLabel("Enlace compartido").inputValue();
    expect(link).toContain("#playlist=" + lists()[0].share?.token);
    await dialog.getByLabel(/Miembros del servidor/).check();
    await button("Reemplazar enlace").click();
    await expect(dialog.getByLabel("Enlace compartido")).not.toHaveValue(link);
    expect(lists()[0].share?.mode).toBe("server");
    await button("Revocar enlace").click();
    await expect(dialog.getByLabel("Enlace compartido")).toHaveCount(0);
    expect(lists()[0].share).toBeUndefined();
    await page.reload();
    await expect(page.getByText('Mis playlists',{ exact:true })).toBeVisible();
    await page.getByRole("button",{name:/Carretera/}).first().click();
    await expect(dialog.getByRole("article").first()).toContainText(MOCK_SONGS[1].title);
    await button("Editar").click();
    await button("Quitar " + MOCK_SONGS[1].title).click();
    await button("Guardar cambios").click();
    await expect(dialog.getByRole("article")).toHaveCount(1);
    await button("Eliminar playlist").click();
    await button("Eliminar playlist").click();
    await expect.poll(() => lists().length).toBe(0);
  });
}

test("consulta la original solo bajo demanda, conserva bajas y genera desde una canción", async ({authedPage: page}) => {
  let reads = 0;
  await page.route("**/api/music/**/playlist/resolve**", route => route.fulfill({json:{
    tracks:[MOCK_SONGS[reads++ ? 1 : 0]], name:"Original", kind:"playlist", truncated:false,
  }}));
  await page.route("**/api/music/playlists/mix/**", route => route.fulfill({json:{ tracks:MOCK_SONGS }}));
  const lists = await setup(page);
  await expect(page.getByText("Servidor Principal Test").first()).toBeVisible();
  await page.getByPlaceholder("Enlace de Spotify o YouTube").fill("https://youtube.com/playlist?list=Demo");
  await page.getByLabel("Sincronizada",{exact:true}).check();
  await page.getByRole("button",{name:"Importar",exact:true}).click();
  await page.getByRole("button",{name:/Original/}).first().click();
  expect(reads).toBe(1);
  await page.getByRole("button",{name:"Sincronizar",exact:true}).click();
  await expect(page.getByLabel(/Quitar también/)).not.toBeChecked();
  await page.getByRole("button",{name:"Aplicar cambios"}).click();
  await expect(page.getByRole("dialog").getByRole("article")).toHaveCount(2);
  expect(lists()[0].tracks.map(t => t.id)).toEqual(MOCK_SONGS.map(s => s.id));
  await page.getByRole("button",{name:"Más opciones de " + MOCK_SONGS[0].title}).click();
  await page.getByRole("button",{name:"Crear playlist desde esta canción"}).click();
  await page.getByRole("button",{name:"Generar playlist"}).click();
  await expect(page.getByText(/Resultado parcial/)).toBeVisible();
  await page.getByRole("button",{name:"Guardar playlist",exact:true}).click();
  await expect.poll(() => lists().length).toBe(2);
  expect(lists()[1].sync).toBeUndefined();
});

test("una copia independiente no consulta el origen y una edición obsoleta no pisa otra sesión", async ({authedPage: page}) => {
  let reads = 0;
  await page.route("**/api/music/**/playlist/resolve**", route => {
    reads++;
    return route.fulfill({json:{tracks:[...MOCK_SONGS,MOCK_SONGS[0]], name:"Copia", kind:"playlist"}});
  });
  const lists = await setup(page);
  await expect(page.getByText("Servidor Principal Test").first()).toBeVisible();
  await page.getByPlaceholder("Enlace de Spotify o YouTube").fill("https://open.spotify.com/playlist/abc");
  await page.getByRole("button",{name:"Importar",exact:true}).click();
  await page.getByRole("button",{name:/Copia 2 canciones/}).first().click();
  expect(lists()[0].sync).toBeUndefined();
  await page.getByRole("button",{name:"Editar",exact:true}).click();
  await page.getByLabel("Descripción",{exact:true}).fill("Mi edición");
  lists()[0].revision = "10000000-0000-4000-8000-000000000222";
  lists()[0].description = "Otra sesión";
  await page.getByRole("button",{name:"Guardar cambios"}).click();
  await expect(page.getByText(/cambió en otra sesión/).first()).toBeVisible();
  expect(lists()[0].description).toBe("Otra sesión");
  expect(reads).toBe(1);
});

test("el enlace abre solo lectura, permite guardar una copia y vuelve a comprobar el acceso", async ({authedPage: page}) => {
  const lists = await setup(page);
  const token = "10000000-0000-4000-8000-000000000111";
  let revoked = false;
  await page.route("**/api/music/playlists/shared", route => {
    expect(route.request().postDataJSON()).toEqual({token});
    expect(route.request().headers().authorization).toBe("Bearer mock-access-token");
    return revoked ? route.fulfill({status:404,json:{}}) :
      route.fulfill({json:{name:"Concierto",description:"En vivo",tracks:MOCK_SONGS}});
  });
  await page.goto("/#playlist=" + token);
  await expect(page.getByText(/Solo lectura/)).toBeVisible();
  await expect(page.getByRole("button",{name:"Editar",exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Guardar una copia"}).click();
  await expect.poll(() => lists().length).toBe(1);
  expect(lists()[0].share).toBeUndefined();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  revoked = true;
  await page.goto("/#playlist=" + token);
  await expect(page.getByText(/ya no está disponible/)).toBeVisible();
});
