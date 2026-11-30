import { test, expect } from "./fixtures/auth.fixture";

for (const theme of ["light", "dark"] as const) {
  test(`permite renombrar una playlist guardada en tema ${theme}`, async ({ authedPage }) => {
    let name = "Mi lista";
    await authedPage.addInitScript((value) => localStorage.setItem("theme", value), theme);
    await authedPage.route("**/rest/v1/user_playlists**", async (route) => {
      if (route.request().method() === "PATCH") {
        name = (route.request().postDataJSON() as { name: string }).name;
        await route.fulfill({ status: 204 });
        return;
      }
      await route.fulfill({ status: 200, json: [{
        id: "pl-test", user_id: "123456789012345678", name,
        source: "spotify", url: "https://open.spotify.com/playlist/test",
        cover: "", tracks: [], synced_at: null, created_at: "2026-01-01T00:00:00Z",
      }] });
    });

    await authedPage.goto("/#music");
    await authedPage.getByRole("button", { name: /^Playlists/i }).click();
    await expect(authedPage.getByRole("button", { name: "Cambiar nombre de Mi lista" })).toBeVisible();
    await authedPage.getByRole("button", { name: "Cambiar nombre de Mi lista" }).click();
    await authedPage.getByRole("textbox", { name: "Nombre de la playlist" }).fill("  Otra lista  ");
    await authedPage.getByRole("button", { name: "Guardar nombre" }).click();
    await expect(authedPage.getByRole("button", { name: "Cambiar nombre de Otra lista" })).toBeVisible();
    expect(name).toBe("Otra lista");

    await authedPage.reload();
    await authedPage.getByRole("button", { name: /^Playlists/i }).click();
    await expect(authedPage.getByRole("button", { name: "Cambiar nombre de Otra lista" })).toBeVisible();
  });
}
