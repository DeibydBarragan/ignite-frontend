import type { StoredTab } from "@/lib/tab-store";

export interface TabServiceStatus {
  isOnline: boolean;
  label: string;
  title: string;
}

/** Estado del servicio asociado a la pestaña activa (texto del menú de estado de la barra). */
export function getTabServiceStatus(tab: StoredTab, isBotOnline: boolean): TabServiceStatus {
  if (tab === "music") {
    return {
      isOnline: isBotOnline,
      label: isBotOnline ? "Música online" : "Música offline",
      title: isBotOnline
        ? "El bot de música (Ignite Music) está activo y conectado"
        : "El bot de música (Ignite Music) está detenido",
    };
  }
  if (tab === "voice") {
    return {
      isOnline: isBotOnline,
      label: isBotOnline ? "Voz IA online" : "Voz IA offline",
      title: isBotOnline
        ? "Módulo de comandos de voz con Groq Whisper activo"
        : "El bot de música está detenido",
    };
  }
  if (tab === "tts") {
    return {
      isOnline: true,
      label: "Voz & TTS online",
      title: "El servicio de Voz y TTS está activo",
    };
  }
  return {
    isOnline: true,
    label: "Soundboard online",
    title: "El catálogo de efectos de sonido está conectado",
  };
}
