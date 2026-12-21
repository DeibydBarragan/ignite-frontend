import { test, expect, MOCK_SESSION } from "./fixtures/auth.fixture";

if (process.platform === "win32") test.use({ channel: "msedge" });

test.describe("Fase 5 — 08 Comandos de voz: pestañas y lista-detalle", () => {
  test.beforeEach(async ({ authedPage }) => {
    // Solo la cuenta de desarrollo con el modo activo ve el editor.
    const id = (process.env.NEXT_PUBLIC_DEV_USER_IDS || "472144161357824000").split(",")[0].trim();
    const user = { ...MOCK_SESSION.user, user_metadata: { ...MOCK_SESSION.user.user_metadata, provider_id: id } };
    const cookies = await authedPage.context().cookies();
    const session = cookies.find(cookie => cookie.name.endsWith("-auth-token"));
    if (!session) throw new Error("Falta la sesión simulada");
    const value = "base64-" + Buffer.from(JSON.stringify({ ...MOCK_SESSION, user })).toString("base64url");
    await authedPage.context().addCookies([{ ...session, value }]);
    await authedPage.route("**/auth/v1/user", route => route.fulfill({ json: user }));
    await authedPage.route("**/api/music/user/dev-mode", route =>
      route.fulfill({ json: { success: true, devMode: true, userId: id } }));
    await authedPage.goto("/#voice");
    await expect(authedPage.getByRole("tab", { name: /Comandos de Voz/i })).toBeVisible();
  });

  test("navega entre las sub-pestañas de comandos de voz", async ({ authedPage }) => {
    const tablist = authedPage.getByRole("tablist", { name: /Secciones de comandos de voz/i });
    await expect(tablist).toBeVisible();

    // General es la pestaña inicial: wake words + confirmación hablada
    await expect(authedPage.getByRole("heading", { name: /Activación por Voz/i })).toBeVisible();
    await expect(authedPage.getByRole("heading", { name: /Confirmación Hablada/i })).toBeVisible();

    await authedPage.getByRole("tab", { name: /^Comandos$/ }).click();
    await expect(authedPage.getByRole("listbox", { name: /Comandos de voz/i })).toBeVisible();

    await authedPage.getByRole("tab", { name: /^General$/ }).click();
    await expect(authedPage.getByRole("heading", { name: /Activación por Voz/i })).toBeVisible();
  });

  test("selecciona un comando en la lista y edita su frase y su respuesta en el mismo lugar", async ({ authedPage }) => {
    await authedPage.getByRole("tab", { name: /^Comandos$/ }).click();

    // Elegir el comando "Pausar música" en la lista
    const listbox = authedPage.getByRole("listbox", { name: /Comandos de voz/i });
    await listbox.getByRole("option", { name: /Pausar música/i }).click();

    // El detalle muestra ese comando y su respuesta hablada juntos
    await expect(authedPage.getByText("ID: /pause")).toBeVisible();
    const replyInput = authedPage.locator('input[value="Música pausada"]');
    await expect(replyInput).toBeVisible();

    // Sin cambios, el botón Guardar del formulario no se muestra
    const detail = authedPage.getByRole("tabpanel", { name: /Comandos/i });
    await expect(detail.getByText(/Cambios sin guardar/i)).toHaveCount(0);

    // Añadir una frase personalizada: el botón Guardar aparece dentro del formulario
    const input = authedPage.getByPlaceholder("Añadir frase para /pause...");
    await input.fill("congela la musica");
    await input.press("Enter");
    await expect(authedPage.getByText(/congela la musica/)).toBeVisible();

    await expect(detail.getByText(/Cambios sin guardar/i)).toBeVisible();
    const formSave = detail.getByRole("button", { name: /^Guardar$/ });
    await expect(formSave).toBeEnabled();
    await formSave.click();
  });

  test("busca un comando y filtra la lista", async ({ authedPage }) => {
    await authedPage.getByRole("tab", { name: /^Comandos$/ }).click();

    const search = authedPage.getByPlaceholder("Buscar comando o frase...");
    await search.fill("volumen");

    const listbox = authedPage.getByRole("listbox", { name: /Comandos de voz/i });
    await expect(listbox.getByRole("option", { name: /Ajustar volumen/i })).toBeVisible();
    await expect(listbox.getByRole("option", { name: /Pausar música/i })).toHaveCount(0);
  });
  test("las frases largas y el formulario de voz caben en móvil", async ({authedPage:page}, info) => {
    await page.setViewportSize({width:360,height:740});
    await page.getByRole("tab",{name:"Comandos",exact:true}).click();
    await page.getByRole("option",{name:/Pausar música/}).click();
    const input = page.getByLabel("Nueva frase",{exact:true});
    await input.fill("pausa".repeat(12));
    await page.setViewportSize({width:360,height:414});
    await input.scrollIntoViewIfNeeded();
    await expect(input).toBeInViewport();
    await input.press("Enter");
    await page.getByText(/pausapausapausa/).scrollIntoViewIfNeeded();
    await expect(page.getByText(/pausapausapausa/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({path:info.outputPath("comandos.png"),animations:"disabled"});
  });
});
