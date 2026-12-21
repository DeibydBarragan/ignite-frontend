import { expect, test } from "./fixtures/auth.fixture";

test.use({ hasTouch: true });

for (const theme of ["light", "dark"]) {
  test("estadísticas, resumen y privacidad en " + theme, async ({ authedPage: page }, info) => {
    test.setTimeout(65000);
    if (theme === "dark") {
      await page.setViewportSize({width:360,height:800});
    }
    await page.emulateMedia({reducedMotion: theme === "dark" ? "reduce" : "no-preference"});
    await page.addInitScript(t => localStorage.setItem("theme", t), theme);
    const changes: boolean[] = [];
    const periods: string[] = [];
    const identities: string[] = [];
    const hours = Array.from({length:24}, (_, i) => i === 13 ? 9 : 0);
    const totals = {plays:9, tracks:1, artists:1, ms:123000, measured:2, legacy:7};
    const item = {name:"Música de prueba", image:"/favicon.ico", plays:9};
    await page.route("**/api/music/guilds/*/stats**", r => {
      const req = r.request();
      identities.push(req.headers().authorization);
      if (req.method() === "PUT") {
        changes.push(req.postDataJSON().enabled);
        return r.fulfill({json:{enabled:changes.at(-1)}});
      }
      const query = new URL(req.url()).searchParams;
      periods.push(query.get("period") || "");
      return r.fulfill({json:{
        totals, previous:{period:"2025",...totals}, source:"history", enabled:changes.at(-1) ?? false,
        truncated:false, tracks:[item], artists:[{...item,name:"Luna",image:null}], genres:[], classified:0,
        users:query.get("scope") === "guild" ? [{...item,name:"Nico",image:null}] : [],
        heat:[hours,...Array(6).fill(Array(24).fill(0))], hours, peak:13,
        timeline:[{date:"2026-01",plays:9,artist:"Luna"}],records:{streak:1,busiest:{date:"2026-01-05",plays:9}},
      }});
    });
    await page.goto("/#music");
    await expect(page.getByRole("heading",{name:/Buen(os|as) /})).toBeVisible();
    await page.getByRole("button",{name:"Estadísticas",exact:true}).click();
    const dialog = page.getByRole("dialog", {name:"Estadísticas"});
    const button = (name: string | RegExp) => dialog.getByRole("button",{name,exact:typeof name === "string"});
    await expect(dialog.getByText("Tiempo medido en 2 de 9 reproducciones.")).toBeVisible();
    await expect(dialog.getByText("Nico")).toHaveCount(0);
    await page.screenshot({path:info.outputPath("estadisticas.png"),animations:"disabled"});
    const activity = dialog.getByRole("region",{name:"Actividad por hora"});
    const slot = (name:string) => activity.getByRole("button",{name,exact:true});
    await slot("Lunes · 13:00 · 9 reproducciones").click();
    await page.keyboard.press("ArrowDown");
    await expect(slot("Martes · 13:00 · 0 reproducciones")).toBeFocused();
    await page.keyboard.press("Home");
    await expect(slot("Martes · 00:00 · 0 reproducciones")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("End");
    await expect(slot("Lunes · 23:00 · 0 reproducciones")).toBeFocused();
    if (theme === "dark") {
      await slot("Seis horas anteriores").tap();
      await slot("Lunes · 13:00 · 9 reproducciones").tap();
    } else await slot("Lunes · 13:00 · 9 reproducciones").click();
    await activity.scrollIntoViewIfNeeded();
    await page.screenshot({path:info.outputPath("mapa.png"),animations:"disabled"});
    await expect(activity.getByRole("status")).toHaveText("Lunes · 13:00 · 9 reproducciones");
    await slot("Lista").click();
    await expect(activity.getByText("13:00 · 9 reproducciones",{exact:true})).toBeVisible();
    await expect(activity.getByText("Sin reproducciones",{exact:true})).toHaveCount(6);
    await slot("Mapa").click();
    await button(/Ver Ignite Wrapped/).click();
    const wrapped = dialog.getByRole("region",{name:"Ignite Wrapped"});
    await expect(wrapped).toBeFocused();
    const slide = wrapped.getByText("El año en música").locator("../..");
    if (theme === "dark") await expect(slide).toHaveCSS("animation-name","none");
    else await expect(slide).toHaveCSS("animation-name","view-enter");
    await page.screenshot({path:info.outputPath("wrapped.png"),animations:"disabled"});
    await page.keyboard.press("ArrowRight");
    await expect(wrapped.getByText("Tiempo registrado")).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(wrapped.getByText("El año en música")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button(/Ver Ignite Wrapped/)).toBeFocused();
    await button(/Ver Ignite Wrapped/).click();
    await button("Siguiente").click();
    await expect(dialog.getByText("Tiempo registrado")).toBeVisible();
    await button("Anterior").click();
    await expect(dialog.getByText("El año en música")).toBeVisible();
    expect(await dialog.evaluate(el => [...el.querySelectorAll("div.overflow-y-auto")].every(x => x.scrollWidth <= x.clientWidth + 2))).toBe(true);
    await button("Cerrar resumen").click();
    await button("Servidor").click();
    await expect(dialog.getByText("Nico")).toBeVisible();
    await button("Este mes").click();
    await expect(button(/Ver Ignite Wrapped/)).toHaveCount(0);
    await expect.poll(() => periods.at(-1)).toMatch(/^\d{4}-\d{2}$/);
    await button("Mi presencia").click();
    await expect(dialog.getByRole("region",{name:"Privacidad de mi presencia"})).toBeVisible();
    expect(changes).toEqual([]);
    await button("Activar registro privado").click();
    const privacy = button(/Registro privado Activo/);
    await expect(privacy).toHaveAttribute("aria-expanded","false");
    await privacy.click();
    await page.screenshot({path:info.outputPath("privacidad.png"),animations:"disabled"});
    await button("Desactivar y borrar").click();
    expect(changes).toEqual([true]);
    await button("Cancelar").click();
    expect(changes).toEqual([true]);
    await button("Desactivar y borrar").click();
    await button("Confirmar borrado").click();
    await expect(button("Activar registro privado")).toBeVisible();
    expect(changes).toEqual([true,false]);
    expect(identities.every(value => value === "Bearer mock-access-token")).toBe(true);
  });
}

test("mantiene los filtros al reintentar y distingue el historial vacío de los datos incompletos", async ({authedPage:page}) => {
  const periods: string[] = [];
  const hours = Array(24).fill(0);
  let offline = true;
  await page.route("**/api/music/guilds/*/stats**", r => {
    const req = r.request();
    expect(req.method()).toBe("GET");
    const params = new URL(req.url()).searchParams;
    const guild = params.get("scope") === "guild";
    periods.push(params.get("scope") + "/" + params.get("period"));
    if (guild && offline) return r.fulfill({status:503,json:{error:"Sin conexión"}});
    if (params.get("scope") === "presence") return r.fulfill({status:403,json:{error:"Sin permiso"}});
    return r.fulfill({json:{
      totals:{plays:guild ? 1 : 0,tracks:0,artists:0,ms:0,measured:0,legacy:0},
      previous:null, source:"history", enabled:false, truncated:false, tracks:[],artists:[],genres:[],
      users:[], classified:0, heat:Array(7).fill(hours), hours, peak:null,
      timeline:[],records:{streak:0,busiest:null},
    }});
  });
  await page.goto("/#music");
  await page.getByRole("button",{name:"Estadísticas",exact:true}).click();
  const dialog = page.getByRole("dialog",{name:"Estadísticas"});
  const button = (name:string) => dialog.getByRole("button",{name,exact:true});
  await expect(dialog.getByText(/Sin reproducciones registradas/)).toBeVisible();
  await dialog.getByTitle("Año",{exact:true}).click();
  await page.getByRole("button",{name:"Todo el historial",exact:true}).click();
  await expect.poll(() => periods.at(-1)).toBe("requests/all");
  await expect(dialog.getByTitle("Mes",{exact:true})).toHaveCount(0);
  await button("Servidor").click();
  await expect(dialog.getByRole("alert")).toContainText("No se pudieron cargar");
  await expect(dialog.getByRole("region",{name:"Métricas del periodo"})).toHaveCount(0);
  offline = false;
  await button("Reintentar").click();
  await expect(dialog.getByText("Récords históricos")).toBeVisible();
  expect(periods.at(-1)).toBe("guild/all");
  await dialog.getByTitle("Año",{exact:true}).click();
  await page.getByRole("button",{name:"2023",exact:true}).click();
  await button("Ver Ignite Wrapped 2023").click();
  await button("Finalizar").click();
  await expect(button("Ver Ignite Wrapped 2023")).toBeFocused();
  await dialog.getByTitle("Mes",{exact:true}).click();
  await page.getByRole("button",{name:"febrero",exact:true}).click();
  await expect.poll(() => periods.at(-1)).toBe("guild/2023-02");
  await expect(dialog.getByText(/Hora punta/)).toHaveCount(0);
  await button("Mi presencia").click();
  await expect(dialog.getByRole("alert")).toContainText("Verifica tu sesión");
  await expect(button("Activar registro privado")).toHaveCount(0);
  await button("Mis solicitudes").click();
  await expect(dialog.getByText(/Sin reproducciones registradas/)).toBeVisible();
  expect(periods.at(-1)).toBe("requests/2023-02");
});
