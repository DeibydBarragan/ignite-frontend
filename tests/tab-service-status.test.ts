import { describe, expect, it } from "vitest";
import { getTabServiceStatus } from "@/lib/tab-service-status";

describe("getTabServiceStatus", () => {
  it("música sigue el estado del bot", () => {
    expect(getTabServiceStatus("music", true)).toMatchObject({ isOnline: true, label: "Música online" });
    expect(getTabServiceStatus("music", false)).toMatchObject({ isOnline: false, label: "Música offline" });
  });

  it("voz sigue el estado del bot", () => {
    expect(getTabServiceStatus("voice", true)).toMatchObject({ isOnline: true, label: "Voz IA online" });
    expect(getTabServiceStatus("voice", false)).toMatchObject({ isOnline: false, label: "Voz IA offline" });
  });

  it("tts y soundboard siempre figuran online", () => {
    expect(getTabServiceStatus("tts", false)).toMatchObject({ isOnline: true, label: "Voz & TTS online" });
    expect(getTabServiceStatus("soundboard", false)).toMatchObject({ isOnline: true, label: "Soundboard online" });
  });
});
