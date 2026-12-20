import { expect, it } from "vitest";
import { dominantColor } from "@/lib/appearance";
import { preferences } from "@/lib/saved-library";
import manifest from "@/app/manifest";

it("ignora transparencia y bandas negras y conserva tonos monocromáticos", () => {
  expect(dominantColor(new Uint8ClampedArray([0,0,0,255, 255,0,0,0, 20,40,248,255]))).toBe("rgb(20 40 248)");
  expect(dominantColor(new Uint8ClampedArray([255,255,255,255, 0,0,0,255]))).toBe("rgb(128 128 128)");
  expect(dominantColor(new Uint8ClampedArray([50,20,20,0]))).toBeNull();
});

it("acepta preferencias anteriores y descarta valores de apariencia no válidos", () => {
  const value = {view:"grid",order:"recent",compact:false};
  expect(preferences.parse(value)).toEqual(value);
  expect(preferences.parse({...value,theme:"system",accent:"blue"}).theme).toBe("system");
  expect(preferences.parse({...value,accent:"url(x)"}).accent).toBeUndefined();
});

it("el acceso instalado conserva la última pestaña y tiene iconos adaptables", () => {
  const data = manifest();
  expect(data.start_url).toBe("/");
  expect(data.display).toBe("standalone");
  expect(data.icons?.some(icon => icon.purpose === "maskable")).toBe(true);
});
