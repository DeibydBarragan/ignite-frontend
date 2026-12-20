import { describe, expect, it } from "vitest";
import { pronounce, upsertWord } from "@/lib/pronunciations";

describe("Diccionario personal", () => {
  const words = [{ word: "GG", spoken: "Yiyi" }, { word: "Yiyi", spoken: "Otro" },
    { word: "GG WP", spoken: "Bien jugado" }, { word: "C++", spoken: "Ce más más" }];
  it("aplica primero las expresiones largas, sin cascadas ni errores en signos", () => {
    expect(pronounce("¡gg! GG WP. C++", words)).toBe("¡Yiyi! Bien jugado. Ce más más");
  });
  it("respeta enlaces y palabras completas con tildes y números", () => {
    expect(pronounce("áGG GG1 https://gg.es GG", words)).toBe("áGG GG1 https://gg.es Yiyi");
  });
  it("actualiza un término sin duplicarlo y rechaza valores vacíos", () => {
    expect(upsertWord(words, " gg ", "Hola").data).toHaveLength(4);
    expect(upsertWord(words, "gg", "  ").success).toBe(false);
  });
});
