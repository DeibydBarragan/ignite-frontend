import { expect, test } from "./fixtures/auth.fixture";
import { MOCK_SONGS, MOCK_GUILDS, MOCK_USER } from "./fixtures/mock-data";

const roundId = "7a179d65-a30c-44c6-a12b-72a62c5382da";
for (const theme of ["light","dark"]) {
  test("votación, permisos, auditoría y equilibrio en " + theme, async ({authedPage:page}, info) => {
    test.setTimeout(50000);
    if (theme === "dark") await page.setViewportSize({width:390,height:844});
    await page.addInitScript(t => localStorage.setItem("theme", t), theme);
    let settings = {enabled:false, percent:50, minimum:2, adminSkip:true, requesterSkip:true, adminBalance:false};
    let votes = 0;
    let canUndo = false;
    const actions: unknown[] = [];
    const identities: string[] = [];
    await page.route("**/api/music/guilds/*/player", r => r.fulfill({json:{
      hasQueue:true,isPlaying:true,isPaused:false,currentTime:45,duration:215,volume:80,repeatMode:"off",autoplay:false,
      filter:null,voiceChannel:{id:"vc-1",name:"Canal General"},currentSong:MOCK_SONGS[0],
      queue:[MOCK_SONGS[1],{...MOCK_SONGS[0],id:"3",title:"Tema 3"}],
      social:{enabled:settings.enabled,roundId, votes,required:2,listeners:3,canUndo,adminBalance:settings.adminBalance},
    }}));
    await page.route("**/api/music/guilds/*/admin", r => {
      identities.push(r.request().headers().authorization);
      if (r.request().method() === "PUT") settings = r.request().postDataJSON();
      return r.fulfill({json:{name:MOCK_GUILDS[0].name,settings,events:[
        {userId:MOCK_USER.id,name:"Carlos",at:Date.now(),action:"volume",value:60},
      ]}});
    });
    await page.route("**/api/music/guilds/*/control", r => {
      identities.push(r.request().headers().authorization);
      actions.push(r.request().postDataJSON());
      votes = 1;
      return r.fulfill({json:{success:true,pendingVote:true,message:"Voto recibido"}});
    });
    await page.route("**/api/music/guilds/*/queue/balance", r => {
      const body = r.request().postDataJSON();
      actions.push(body);
      canUndo = !body.undo;
      return r.fulfill({json:{success:true,changed:true}});
    });
    await page.goto("/#music");
    const button = (name: string | RegExp) => page.getByRole("button",{name});
    await expect(page.getByText(MOCK_SONGS[0].title).first()).toBeVisible();
    await button(/Cuenta de @/).click();
    await button("Administración del servidor").click();
    const toggle = page.getByRole("switch",{name:"Votación para saltar"});
    await expect(toggle).not.toBeChecked();
    await toggle.check();
    await page.getByLabel("Porcentaje necesario (%)").fill("101");
    await expect(button("Guardar cambios")).toBeDisabled();
    await expect(page.getByText(/Usa números enteros/)).toBeVisible();
    await page.getByLabel("Porcentaje necesario (%)").fill("60");
    await expect(page.getByText("3 oyentes · 2 votos necesarios")).toBeVisible();
    await expect(toggle).toHaveAccessibleDescription(/Cada oyente/);
    await button("Registro de actividad").click();
    await expect(button("Guardar cambios")).toHaveCount(0);
    await expect(page.getByText(/Tienes cambios sin guardar/)).toBeVisible();
    await button("Ajustes").click();
    await expect(page.getByLabel("Porcentaje necesario (%)")).toHaveValue("60");
    await button("Guardar cambios").click();
    await expect(button("Guardar cambios")).toBeDisabled();
    await expect.poll(() => settings.percent).toBe(60);
    const dialog = page.getByRole("dialog", {name: "Administración del servidor"});
    const notice = dialog.getByText("Reglas del servidor guardadas.");
    await expect(notice).toBeVisible();
    await expect(dialog.getByText(MOCK_GUILDS[0].name)).toBeVisible();
    expect((await notice.boundingBox())!.y).toBeGreaterThan((await toggle.boundingBox())!.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({path:info.outputPath("admin.png")});
    await button("Registro de actividad").click();
    await expect(page.getByText("Cambió el volumen al 60 %")).toBeVisible();
    await page.keyboard.press("Escape");
    await button("Votar para saltar · 0/2").click();
    await expect(button("Votar para saltar · 1/2")).toBeEnabled();
    await button(/Cola/i).click();
    await expect(page.getByText("Votos para saltar · 1/2")).toBeVisible();
    await button("Equilibrar cola").click();
    await expect(page.getByText(/Puedes deshacer durante 2 minutos/)).toBeVisible();
    await page.screenshot({path:info.outputPath("cola.png")});
    await button(/^Deshacer$/).click();
    await expect(button(/^Deshacer$/)).toHaveCount(0);
    expect(actions).toEqual([{action:"skip",value:roundId},{undo:false},{undo:true}]);
    expect(identities.every(value => value === "Bearer mock-access-token")).toBe(true);
  });
}

test("no muestra controles ni auditoría cuando el servidor deniega el acceso", async ({authedPage:page}) => {
  await page.route("**/api/music/guilds/*/admin", r => r.fulfill({status:403,json:{error:"Acceso denegado"}}));
  await page.goto("/#music");
  await page.getByRole("button",{name:/Cuenta de @/}).click();
  await page.getByRole("button",{name:"Administración del servidor"}).click();
  await expect(page.getByText(/Necesitas ser administrador/)).toBeVisible();
  await expect(page.getByText("Registro de actividad")).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Guardar cambios"})).toHaveCount(0);
});

test("al perder permisos oculta los ajustes y el registro al guardar", async ({authedPage:page}) => {
  const settings = {enabled:false,percent:50,minimum:2,adminSkip:true,requesterSkip:true,adminBalance:false};
  await page.route("**/api/music/guilds/*/admin", r => r.request().method() === "GET"
    ? r.fulfill({json:{name:MOCK_GUILDS[0].name,settings,events:[]}})
    : r.fulfill({status:403,json:{error:"Acceso denegado"}}));
  await page.goto("/#music");
  const button = (name:string|RegExp) => page.getByRole("button",{name});
  await button(/Cuenta de @/).click();
  await button("Administración del servidor").click();
  await page.getByRole("switch",{name:"Votación para saltar"}).check();
  await button("Guardar cambios").click();
  await expect(page.getByText(/Ya no tienes permisos/)).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("switch")).toHaveCount(0);
  await expect(button("Registro de actividad")).toHaveCount(0);
  await expect(button("Guardar cambios")).toHaveCount(0);
});
