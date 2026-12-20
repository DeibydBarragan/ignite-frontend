import { expect, test } from "./fixtures/auth.fixture";

for (const theme of ["light", "dark"]) {
  test("estadísticas, resumen y privacidad en " + theme, async ({ authedPage: page }) => {
    test.setTimeout(65000);
    if (theme === "dark") await page.setViewportSize({width:390,height:844});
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
    await button("Activar registro privado").click();
    await button("Desactivar y borrar").click();
    expect(changes).toEqual([true]);
    await button("Confirmar borrado").click();
    await expect(button("Activar registro privado")).toBeVisible();
    expect(changes).toEqual([true,false]);
    expect(identities.every(value => value === "Bearer mock-access-token")).toBe(true);
  });
}
