import { useSyncExternalStore } from "react";
import { STORAGE_KEYS } from "@/lib/storage-keys";

// Las dos funciones pueden revertirse en compilaciones independientes.
export const pagingEnabled = process.env.NEXT_PUBLIC_MUSIC_PAGING !== "0";
const enabled = process.env.NEXT_PUBLIC_MUSIC_ARTISTS !== "0";
let missing = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useArtistSupport() {
  return useSyncExternalStore(subscribe, () => enabled && !missing, () => enabled);
}

// Un servidor antiguo puede carecer de la ruta. Un 502 o un tiempo de espera
// solo afecta a la solicitud actual y permite volver a intentarla.
export function markUnsupported() {
  if (missing || typeof window === "undefined") return;
  missing = true;
  listeners.forEach(listener => listener());
}

type Stats = { pages: number; errors: number; totalMs: number; maxMs: number };
const blank = (): Stats => ({ pages: 0, errors: 0, totalMs: 0, maxMs: 0 });
const stats = { initial: blank(), next: blank(), catalog: blank() };

// Solo contadores locales en esta pestaña. Nunca guardar URL, texto o cursor.
export function recordDiscovery(kind: keyof typeof stats, ok: boolean, duration: number) {
  if (typeof window === "undefined") return;
  const row = stats[kind];
  if (ok) row.pages++;
  else row.errors++;
  const ms = Math.round(duration);
  row.totalMs += ms;
  row.maxMs = Math.max(ms, row.maxMs);
  try {
    sessionStorage.setItem(STORAGE_KEYS.discoveryStats, JSON.stringify(stats));
  } catch {
    // Con almacenamiento bloqueado la búsqueda sigue disponible.
  }
}
